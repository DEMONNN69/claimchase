"""
One-time management command to migrate existing Cloudinary files to Cloudflare R2.

Usage:
    python manage.py migrate_files_to_r2
    python manage.py migrate_files_to_r2 --dry-run
    python manage.py migrate_files_to_r2 --app grievance_core
    python manage.py migrate_files_to_r2 --app consumer_disputes
"""
import requests
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Migrate existing Cloudinary files to Cloudflare R2'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Print what would be migrated without actually doing it',
        )
        parser.add_argument(
            '--app',
            choices=['grievance_core', 'consumer_disputes', 'all'],
            default='all',
            help='Which app to migrate (default: all)',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        app = options['app']

        if dry_run:
            self.stdout.write(self.style.WARNING('DRY RUN — no files will be moved\n'))

        if app in ('grievance_core', 'all'):
            self.stdout.write('\n=== grievance_core Documents ===')
            from claimchase.apps.grievance_core.models import Document
            self._migrate_queryset(
                Document.objects.exclude(file='').filter(file__isnull=False),
                upload_prefix='claimchase/documents/',
                dry_run=dry_run,
            )

        if app in ('consumer_disputes', 'all'):
            self.stdout.write('\n=== consumer_disputes DisputeDocuments ===')
            from claimchase.apps.consumer_disputes.models import DisputeDocument
            self._migrate_queryset(
                DisputeDocument.objects.exclude(file='').filter(file__isnull=False),
                upload_prefix='consumer_disputes/documents/',
                dry_run=dry_run,
            )

        self.stdout.write(self.style.SUCCESS('\nDone.'))

    def _migrate_queryset(self, qs, upload_prefix, dry_run):
        total = qs.count()
        self.stdout.write(f'Found {total} records to check')

        ok = skipped = failed = 0

        for doc in qs.iterator():
            try:
                current_name = doc.file.name or ''

                # Skip records already pointing at R2 (name won't be a full Cloudinary URL)
                if 'cloudinary.com' not in current_name and not current_name.startswith('http'):
                    self.stdout.write(f'  SKIP (already on R2): pk={doc.pk} name={current_name}')
                    skipped += 1
                    continue

                # Resolve the Cloudinary URL
                try:
                    old_url = doc.file.url
                except Exception:
                    old_url = current_name  # already a plain URL string

                if 'cloudinary.com' not in old_url:
                    self.stdout.write(f'  SKIP (not Cloudinary): pk={doc.pk}')
                    skipped += 1
                    continue

                file_name = getattr(doc, 'file_name', None) or old_url.split('/')[-1]
                new_key = f"{upload_prefix}{file_name}"

                self.stdout.write(f'  pk={doc.pk}  {old_url[:80]}...')
                self.stdout.write(f'          → {new_key}')

                if dry_run:
                    ok += 1
                    continue

                response = requests.get(old_url, timeout=60)
                response.raise_for_status()

                doc.file.save(new_key, ContentFile(response.content), save=True)
                self.stdout.write(self.style.SUCCESS(f'  OK'))
                ok += 1

            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  FAIL pk={doc.pk}: {e}'))
                failed += 1

        self.stdout.write(f'\n  Results: ok={ok}  skipped={skipped}  failed={failed}')
