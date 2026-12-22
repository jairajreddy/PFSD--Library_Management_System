from django.conf import settings
from django.db import models
from django.utils import timezone


class Borrowing(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='borrowings',
    )
    book = models.ForeignKey(
        'books.Book', on_delete=models.PROTECT, related_name='borrowings',
    )
    borrowed_on = models.DateField(default=timezone.localdate)
    due_on = models.DateField()
    returned_on = models.DateField(null=True, blank=True)
    final_fine = models.PositiveIntegerField(default=0, help_text='Final fine in rupees.')

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'book'],
                condition=models.Q(returned_on__isnull=True),
                name='one_active_borrowing_per_user_and_book',
            ),
            models.CheckConstraint(
                condition=models.Q(due_on__gte=models.F('borrowed_on')),
                name='borrowing_due_on_after_or_on_borrowed_on',
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(returned_on__isnull=True)
                    | models.Q(returned_on__gte=models.F('borrowed_on'))
                ),
                name='borrowing_returned_on_after_or_on_borrowed_on',
            ),
        ]

    @property
    def status(self):
        if self.returned_on is not None:
            return 'returned'
        if self.due_on < timezone.localdate():
            return 'overdue'
        return 'borrowed'
