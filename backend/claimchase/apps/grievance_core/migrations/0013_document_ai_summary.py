from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('grievance_core', '0012_change_email_fields_to_charfield'),
    ]

    operations = [
        migrations.AddField(
            model_name='document',
            name='ai_summary',
            field=models.TextField(blank=True, default='', help_text='AI-generated summary of the document content'),
        ),
    ]
