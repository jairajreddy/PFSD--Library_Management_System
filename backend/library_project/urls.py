from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from rest_framework.decorators import api_view, authentication_classes, permission_classes, renderer_classes
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.routers import SimpleRouter

from accounts import api as accounts
from books.api import BookViewSet, PublicCatalog
from borrowings import api as borrowings


@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
@renderer_classes([JSONRenderer])
def health(request):
    return Response({'status': 'ok'})


router = SimpleRouter()
router.register('books', BookViewSet, basename='book')

urlpatterns = [
    path('api/health/', health, name='health'),
    path('api/catalog/', PublicCatalog.as_view()),
    path('api/auth/csrf/', accounts.csrf_token),
    path('api/auth/register/', accounts.register),
    path('api/auth/login/', accounts.member_login),
    path('api/auth/admin-login/', accounts.admin_login),
    path('api/auth/logout/', accounts.sign_out),
    path('api/auth/me/', accounts.me),
    path('api/users/', accounts.members),
    path('api/borrowings/', borrowings.all_borrowings),
    path('api/borrowings/my/', borrowings.my_borrowings),
    path('api/borrowings/borrow/', borrowings.borrow),
    path('api/borrowings/<int:pk>/return/', borrowings.return_book),
    path('api/', include(router.urls)),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
