from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = 'email'


class RegisterSerializer(serializers.ModelSerializer):
    password  = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model  = User
        fields = ('email', 'username', 'password', 'password2', 'first_name', 'last_name')

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({"password": "Passwords don't match."})
        return data

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ('id', 'email', 'username', 'first_name', 'last_name',
                  'role', 'avatar', 'is_onboarded', 'created_at')
        read_only_fields = ('id', 'created_at')


class UpdateRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ('role',)

    def validate_role(self, value):
        if value not in ['candidate', 'interviewer']:
            raise serializers.ValidationError("Role must be 'candidate' or 'interviewer'.")
        return value