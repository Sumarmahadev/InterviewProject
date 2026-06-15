# TODO: Day 2+
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Booking
from apps.interviewers.serializers import InterviewerProfileSerializer

User = get_user_model()


class BookingCandidateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ('id', 'first_name', 'last_name', 'email', 'avatar')


class BookingSerializer(serializers.ModelSerializer):
    candidate   = BookingCandidateSerializer(read_only=True)
    interviewer = InterviewerProfileSerializer(read_only=True)

    class Meta:
        model  = Booking
        fields = [
            'id', 'candidate', 'interviewer', 'scheduled_at', 'duration',
            'status', 'topic', 'notes', 'stream_call_id',
            'amount', 'is_paid', 'created_at',
        ]
        read_only_fields = ['id', 'stream_call_id', 'amount', 'is_paid', 'created_at']


class CreateBookingSerializer(serializers.ModelSerializer):
    interviewer_id = serializers.UUIDField(write_only=True)

    class Meta:
        model  = Booking
        fields = ['interviewer_id', 'scheduled_at', 'duration', 'topic', 'notes']

    def validate_duration(self, value):
        if value not in [30, 60, 90]:
            raise serializers.ValidationError('Duration must be 30, 60, or 90 minutes.')
        return value
