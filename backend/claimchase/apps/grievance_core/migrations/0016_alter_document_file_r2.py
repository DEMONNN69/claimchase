import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("grievance_core", "0015_alter_aiconfig_draft_model_alter_aiconfig_id_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="document",
            name="file",
            field=models.FileField(
                help_text="File upload to R2",
                max_length=500,
                upload_to="claimchase/documents/",
            ),
        ),
    ]
