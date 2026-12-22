from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect
from rest_framework import permissions, serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response


User = get_user_model()


class MemberOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and not request.user.is_staff and not request.user.is_superuser


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role']

    def get_role(self, user):
        return 'admin' if user.is_staff or user.is_superuser else 'member'


class RegistrationSerializer(serializers.ModelSerializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)

    class Meta:
        model = User
        fields = ['username', 'email', 'password']

    def validate(self, data):
        try:
            validate_password(data['password'], User(username=data['username'], email=data['email']))
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages}) from error
        return data


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(trim_whitespace=False, max_length=128)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def csrf_token(request):
    return Response({'csrfToken': get_token(request)})


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@csrf_protect
def register(request):
    serializer = RegistrationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        with transaction.atomic():
            user = User.objects.create_user(**serializer.validated_data)
    except IntegrityError as error:
        raise serializers.ValidationError({'username': 'This username is already in use.'}) from error
    login(request, user)
    return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


def login_for_role(request, administrator):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = authenticate(request, **serializer.validated_data)
    if user is None or (user.is_staff or user.is_superuser) != administrator:
        return Response({'detail': 'Invalid credentials for this login page.'}, status=status.HTTP_401_UNAUTHORIZED)
    login(request, user)
    return Response(UserSerializer(user).data)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@csrf_protect
def member_login(request):
    return login_for_role(request, administrator=False)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
@csrf_protect
def admin_login(request):
    return login_for_role(request, administrator=True)


@api_view(['POST'])
def sign_out(request):
    logout(request)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
def me(request):
    return Response(UserSerializer(request.user).data)


@api_view(['GET'])
@permission_classes([permissions.IsAdminUser])
def members(request):
    queryset = User.objects.filter(is_staff=False, is_superuser=False).order_by('username')
    return Response(UserSerializer(queryset, many=True).data)
