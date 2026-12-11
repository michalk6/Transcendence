from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.utils import get_md5_hash_password
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from typing import TYPE_CHECKING


if TYPE_CHECKING:
    from apps.users.models import User
else:
    User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    repeat_password = serializers.CharField(
        style={'input_type': 'password'}, write_only=True, required=True
    )

    class Meta:
        model = User
        fields = ["username", "email", "password", "repeat_password"]
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def validate(self, attrs):
        if attrs["password"] != attrs["repeat_password"]:
            raise serializers.ValidationError({"password": "password field didn't match"})
        return attrs

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_email(self, value):
        email = value.strip().lower()

        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return email

    def create(self, validated_data) -> User:
        try:
            with transaction.atomic():
                return User.objects.create_user(
                    username=validated_data["username"],
                    email=validated_data["email"],
                    password=validated_data["password"],
                )
        except IntegrityError as err:
            constraint = getattr(
                getattr(err.__cause__, "diag", None), "constraint_name", None
            )
            if constraint == "users_user_username_key":
                raise serializers.ValidationError(
                    {"username": ["A user with that username already exists."]},
                    code="unique",
                ) from err

            if constraint == "users_user_email_key":
                raise serializers.ValidationError(
                    {"email": ["A user with that email already exists."]},
                    code="unique",
                ) from err

            raise


class CookieTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = self.token_class(attrs["refresh"])
        user = User.objects.get(
            **{api_settings.USER_ID_FIELD: refresh[api_settings.USER_ID_CLAIM]}
        )
        if refresh.get(api_settings.REVOKE_TOKEN_CLAIM) != get_md5_hash_password(user.password):
            raise User.DoesNotExist
        return super().validate(attrs)
