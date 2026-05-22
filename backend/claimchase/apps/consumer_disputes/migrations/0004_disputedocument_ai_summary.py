from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('consumer_disputes', '0003_alter_fields_r2'),
    ]

    operations = [
        migrations.AddField(
            model_name='disputedocument',
            name='ai_summary',
            field=models.TextField(blank=True, default=''),
        ),
    ]
