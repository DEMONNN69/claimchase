from django.conf import settings
from django.core.files.storage import FileSystemStorage

company_logo_storage = FileSystemStorage(
    location=settings.MEDIA_ROOT,
    base_url=settings.MEDIA_URL,
)
