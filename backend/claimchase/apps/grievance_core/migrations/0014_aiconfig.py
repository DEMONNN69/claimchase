from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('grievance_core', '0013_document_ai_summary'),
    ]

    operations = [
        migrations.CreateModel(
            name='AIConfig',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('summary_model', models.CharField(
                    choices=[
                        ('google/gemini-2.0-flash-001', 'Google · Gemini 2.0 Flash'),
                        ('google/gemini-2.0-flash-lite-001', 'Google · Gemini 2.0 Flash Lite'),
                        ('google/gemini-flash-1.5', 'Google · Gemini 1.5 Flash'),
                        ('google/gemini-pro-1.5', 'Google · Gemini 1.5 Pro'),
                        ('openai/gpt-4o-mini', 'OpenAI · GPT-4o Mini'),
                        ('openai/gpt-4o', 'OpenAI · GPT-4o'),
                        ('openai/gpt-4-turbo', 'OpenAI · GPT-4 Turbo'),
                        ('openai/o1-mini', 'OpenAI · o1 Mini'),
                        ('anthropic/claude-3-5-haiku', 'Anthropic · Claude 3.5 Haiku'),
                        ('anthropic/claude-3-5-sonnet', 'Anthropic · Claude 3.5 Sonnet'),
                        ('anthropic/claude-3-7-sonnet', 'Anthropic · Claude 3.7 Sonnet'),
                        ('anthropic/claude-3-opus', 'Anthropic · Claude 3 Opus'),
                        ('meta-llama/llama-3.1-8b-instruct', 'Meta · Llama 3.1 8B'),
                        ('meta-llama/llama-3.1-70b-instruct', 'Meta · Llama 3.1 70B'),
                        ('meta-llama/llama-3.3-70b-instruct', 'Meta · Llama 3.3 70B'),
                    ],
                    default='google/gemini-2.0-flash-001',
                    help_text="Model used for document summarization (runs automatically on every upload)",
                    max_length=100,
                )),
                ('draft_model', models.CharField(
                    choices=[
                        ('google/gemini-2.0-flash-001', 'Google · Gemini 2.0 Flash'),
                        ('google/gemini-2.0-flash-lite-001', 'Google · Gemini 2.0 Flash Lite'),
                        ('google/gemini-flash-1.5', 'Google · Gemini 1.5 Flash'),
                        ('google/gemini-pro-1.5', 'Google · Gemini 1.5 Pro'),
                        ('openai/gpt-4o-mini', 'OpenAI · GPT-4o Mini'),
                        ('openai/gpt-4o', 'OpenAI · GPT-4o'),
                        ('openai/gpt-4-turbo', 'OpenAI · GPT-4 Turbo'),
                        ('openai/o1-mini', 'OpenAI · o1 Mini'),
                        ('anthropic/claude-3-5-haiku', 'Anthropic · Claude 3.5 Haiku'),
                        ('anthropic/claude-3-5-sonnet', 'Anthropic · Claude 3.5 Sonnet'),
                        ('anthropic/claude-3-7-sonnet', 'Anthropic · Claude 3.7 Sonnet'),
                        ('anthropic/claude-3-opus', 'Anthropic · Claude 3 Opus'),
                        ('meta-llama/llama-3.1-8b-instruct', 'Meta · Llama 3.1 8B'),
                        ('meta-llama/llama-3.1-70b-instruct', 'Meta · Llama 3.1 70B'),
                        ('meta-llama/llama-3.3-70b-instruct', 'Meta · Llama 3.3 70B'),
                    ],
                    default='google/gemini-2.0-flash-001',
                    help_text="Model used when user clicks 'Generate with AI' in the Drafter",
                    max_length=100,
                )),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'AI Configuration',
                'verbose_name_plural': 'AI Configuration',
                'db_table': 'grievance_core_ai_config',
            },
        ),
    ]
