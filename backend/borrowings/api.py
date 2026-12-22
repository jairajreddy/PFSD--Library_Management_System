from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.api import MemberOnly
from books.models import Book
from .models import Borrowing


def fine_for(due_on, date):
    return max(0, (date - due_on).days) * settings.LIBRARY_FINE_PER_DAY


class BorrowingSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source='book.title')
    member = serializers.CharField(source='user.username')
    status = serializers.CharField()
    fine = serializers.SerializerMethodField()

    class Meta:
        model = Borrowing
        fields = ['id', 'book', 'title', 'member', 'borrowed_on', 'due_on', 'returned_on', 'status', 'fine']

    def get_fine(self, borrowing):
        if borrowing.returned_on:
            return borrowing.final_fine
        return fine_for(borrowing.due_on, timezone.localdate())


class BorrowSerializer(serializers.Serializer):
    book = serializers.IntegerField(min_value=1)


def loan_list(queryset):
    loans = queryset.select_related('book', 'user').order_by('-borrowed_on', '-id')
    return Response(BorrowingSerializer(loans, many=True).data)


@api_view(['GET'])
@permission_classes([MemberOnly])
def my_borrowings(request):
    return loan_list(Borrowing.objects.filter(user=request.user))


@api_view(['GET'])
@permission_classes([permissions.IsAdminUser])
def all_borrowings(request):
    return loan_list(Borrowing.objects.all())


@api_view(['POST'])
@permission_classes([MemberOnly])
@transaction.atomic
def borrow(request):
    serializer = BorrowSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    book = get_object_or_404(Book, pk=serializer.validated_data['book'], is_active=True)
    if Borrowing.objects.filter(book=book, user=request.user, returned_on__isnull=True).exists():
        return Response({'detail': 'You already have an active borrowing for this book.'}, status=status.HTTP_409_CONFLICT)
    if book.available_copies == 0:
        return Response({'detail': 'No copies are available.'}, status=status.HTTP_409_CONFLICT)
    today = timezone.localdate()
    loan = Borrowing.objects.create(user=request.user, book=book, borrowed_on=today, due_on=today + timedelta(days=settings.LIBRARY_LOAN_DAYS))
    book.available_copies -= 1
    book.save(update_fields=['available_copies'])
    return Response(BorrowingSerializer(loan).data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.IsAdminUser])
@transaction.atomic
def return_book(request, pk):
    loan = get_object_or_404(Borrowing.objects.select_related('book', 'user'), pk=pk)
    if loan.returned_on:
        return Response({'detail': 'This borrowing has already been returned.'}, status=status.HTTP_409_CONFLICT)
    loan.returned_on = timezone.localdate()
    loan.final_fine = fine_for(loan.due_on, loan.returned_on)
    loan.save(update_fields=['returned_on', 'final_fine'])
    loan.book.available_copies += 1
    loan.book.save(update_fields=['available_copies'])
    return Response(BorrowingSerializer(loan).data)
