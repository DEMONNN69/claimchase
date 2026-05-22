# Replaced: was CloudinaryField migration, reverted to FileField
# cloudinary dependency removed

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("grievance_core", "0004_emailtracking_gmail_message_id_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="document",
            name="file",
            field=models.FileField(
                help_text="Uploaded document file",
                max_length=500,
                upload_to="claimchase/documents/",
            ),
        ),
    ]
