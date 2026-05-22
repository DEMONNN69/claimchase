from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("consumer_disputes", "0002_expertprofile_disputeassignment_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="entity",
            name="logo",
            field=models.ImageField(
                blank=True,
                null=True,
                upload_to="consumer_disputes/logos/",
            ),
        ),
        migrations.AlterField(
            model_name="disputedocument",
            name="file",
            field=models.FileField(
                help_text="File upload to R2",
                max_length=500,
                upload_to="consumer_disputes/documents/",
            ),
        ),
    ]
