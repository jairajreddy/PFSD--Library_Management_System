from django.db import models


class Book(models.Model):
    title = models.CharField(max_length=255)
    author = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    isbn = models.CharField(max_length=17, unique=True)
    description = models.TextField(blank=True)
    total_copies = models.PositiveIntegerField()
    available_copies = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)
    cover_url = models.URLField(max_length=2048, blank=True)
    cover_image = models.ImageField(upload_to='covers/', blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(available_copies__lte=models.F('total_copies')),
                name='book_available_copies_within_total',
            ),
        ]

    def __str__(self):
        return self.title
