from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('books', '0001_initial')]

    operations = [
        migrations.AddField(model_name='book', name='cover_url', field=models.URLField(blank=True, max_length=2048)),
        migrations.AddField(model_name='book', name='cover_image', field=models.ImageField(blank=True, upload_to='covers/')),
    ]
