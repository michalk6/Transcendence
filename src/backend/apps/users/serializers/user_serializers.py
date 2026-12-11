from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import get_user_model


User = get_user_model()


class PrivateUserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
        ]

    def validate_email(self, value):
        email = value.strip().lower()
        others = User.objects.exclude(pk=self.instance.pk)

        if others.filter(email=email).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return email


class PublicUserSerializer(serializers.ModelSerializer):
    friendship_status = serializers.CharField(
        default=None,
        allow_null=True,
    )
    mutual_friends = serializers.IntegerField(
        default=None,
        allow_null=True,
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "friendship_status",
            "mutual_friends",
        ]


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(
        style={'input_type': 'password'}, write_only=True, required=True,
    )
    new_password = serializers.CharField(
        style={'input_type': 'password'}, write_only=True, required=True,
    )
    repeat_password = serializers.CharField(
        style={'input_type': 'password'}, write_only=True, required=True,
    )

    def validate(self, attrs):
        user: User = self.context["request"].user
        if not user.check_password(attrs["current_password"]):
            raise serializers.ValidationError(
                {
                    "current_password": [
                        "Current password is incorrect.",
                    ],
                },
            )

        if attrs["new_password"] != attrs["repeat_password"]:
            raise serializers.ValidationError(
                {"password": "password field didn't match"}
            )

        return attrs

    def validate_new_password(self, value):
        validate_password(value)
        return value

    def save(self, **kwargs):
        user: User = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save()
        return user
