from uuid import uuid4

from django.core.validators import URLValidator
from django.db import transaction
from rest_framework import generics, permissions, serializers, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.filters import SearchFilter
from rest_framework.response import Response

from .models import Book


class CatalogBookSerializer(serializers.ModelSerializer):
    cover = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = ['id', 'title', 'author', 'category', 'description', 'available_copies', 'cover']

    def get_cover(self, book):
        return book.cover_image.url if book.cover_image else book.cover_url


class PublicCatalog(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CatalogBookSerializer
    queryset = Book.objects.filter(is_active=True).order_by('title', 'id')


class BookSerializer(CatalogBookSerializer):
    cover_url = serializers.CharField(required=False, allow_blank=True, max_length=2048, validators=[URLValidator(schemes=['http', 'https'])])
    cover_image = serializers.ImageField(required=False, allow_null=True, write_only=True)
    clear_cover = serializers.BooleanField(required=False, write_only=True)

    class Meta(CatalogBookSerializer.Meta):
        fields = CatalogBookSerializer.Meta.fields + ['isbn', 'total_copies', 'is_active', 'cover_url', 'cover_image', 'clear_cover']
        read_only_fields = ['available_copies']

    def validate_cover_image(self, image):
        if not image:
            return image
        extensions = {'JPEG': 'jpg', 'PNG': 'png', 'WEBP': 'webp', 'GIF': 'gif'}
        if image.size > 5 * 1024 * 1024 or image.image.format not in extensions:
            raise ValidationError('Choose a JPEG, PNG, WebP, or GIF image up to 5 MB.')
        image.name = f'{uuid4().hex}.{extensions[image.image.format]}'
        return image

    def validate(self, data):
        # Multipart forms treat an omitted checkbox as false. Keep the book's
        # existing status unless the caller explicitly sends a status change.
        if 'is_active' not in self.initial_data:
            data.pop('is_active', None)
        clear_cover = data.pop('clear_cover', False)
        if data.get('cover_image') and data.get('cover_url'):
            raise ValidationError({'cover_image': 'Choose either a photo upload or a cover URL.'})
        if data.get('cover_image') or clear_cover:
            data['cover_url'] = ''
        if data.get('cover_url') or clear_cover:
            data['cover_image'] = None
        return data

    def create(self, validated_data):
        return Book.objects.create(available_copies=validated_data['total_copies'], **validated_data)

    def update(self, instance, validated_data):
        checked_out = instance.total_copies - instance.available_copies
        total = validated_data.get('total_copies', instance.total_copies)
        if total < checked_out:
            raise ValidationError({'total_copies': f'Keep at least {checked_out} copies for active borrowings.'})
        validated_data['available_copies'] = total - checked_out
        previous = instance.cover_image
        book = super().update(instance, validated_data)
        if previous and previous.name != book.cover_image.name:
            transaction.on_commit(lambda: previous.storage.delete(previous.name), robust=True)
        return book


class BookViewSet(viewsets.ModelViewSet):
    serializer_class = BookSerializer
    filter_backends = [SearchFilter]
    search_fields = ['title', 'author']

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

    def get_queryset(self):
        queryset = Book.objects.order_by('title', 'id')
        if not self.request.user.is_staff:
            queryset = queryset.filter(is_active=True, available_copies__gt=0)
        return queryset

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        book = self.get_object()
        if book.borrowings.filter(returned_on__isnull=True).exists():
            return Response({'detail': 'Confirm all active returns before deleting this book.'}, status=status.HTTP_409_CONFLICT)
        if book.borrowings.exists():
            book.is_active = False
            book.save(update_fields=['is_active'])
            return Response(self.get_serializer(book).data)
        previous = book.cover_image
        book.delete()
        if previous:
            transaction.on_commit(lambda: previous.storage.delete(previous.name), robust=True)
        return Response(status=status.HTTP_204_NO_CONTENT)

