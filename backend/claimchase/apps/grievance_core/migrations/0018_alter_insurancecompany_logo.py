from django.db import migrations, models
import claimchase.apps.grievance_core.storages


class Migration(migrations.Migration):

    dependencies = [
        ('grievance_core', '0017_insurancecompany_logo_alter_aiconfig_draft_model_and_more'),
    ]

    operations = [
        migrations.AlterField(
            model_name='insurancecompany',
            name='logo',
            field=models.ImageField(
                blank=True,
                help_text='Company logo',
                null=True,
                max_length=500,
                storage=claimchase.apps.grievance_core.storages.company_logo_storage,
                upload_to='company_logos/',
            ),
        ),
    ]
