from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("portfolio", "0002_alter_feedpost_image_url"),
    ]

    operations = [
        migrations.CreateModel(
            name="LatestProject",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(default="Latest project", max_length=160)),
                ("description", models.TextField(blank=True, help_text="URLs beginning with http:// or https:// are linked on the page.")),
                ("image_url_1", models.URLField(blank=True, max_length=500)),
                ("image_url_2", models.URLField(blank=True, max_length=500)),
                ("image_url_3", models.URLField(blank=True, max_length=500)),
                ("image_url_4", models.URLField(blank=True, max_length=500)),
                ("image_url_5", models.URLField(blank=True, max_length=500)),
                ("image_url_6", models.URLField(blank=True, max_length=500)),
                ("image_url_7", models.URLField(blank=True, max_length=500)),
                ("image_url_8", models.URLField(blank=True, max_length=500)),
                ("image_url_9", models.URLField(blank=True, max_length=500)),
                ("image_url_10", models.URLField(blank=True, max_length=500)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "verbose_name": "Latest project",
                "verbose_name_plural": "Latest project",
            },
        ),
    ]
