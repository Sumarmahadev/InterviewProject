from rest_framework import serializers
from apps.users.serializers import UserSerializer
from .models import InterviewerProfile, Availability


class AvailabilitySerializer(serializers.ModelSerializer):
    # ✅ Human-readable day (Monday, Tuesday...)
    day_of_week_display = serializers.CharField(
        source='get_day_of_week_display',
        read_only=True
    )

    class Meta:
        model = Availability
        fields = [
            'id',
            'day_of_week',            # 0–6 (for frontend logic)
            'day_of_week_display',    # Monday, Tuesday (for UI)
            'start_time',
            'end_time',
            'is_active'
        ]

    def validate(self, data):
        start = data.get('start_time')
        end = data.get('end_time')

        # ❌ prevent invalid time range
        if start and end and start >= end:
            raise serializers.ValidationError(
                "Start time must be before end time."
            )

        return data
class InterviewerProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    availability = AvailabilitySerializer(many=True, read_only=True)

    class Meta:
        model = InterviewerProfile
        fields = [
            'id', 'user', 'bio', 'expertise', 'experience',
            'company', 'position', 'hourly_rate', 'rating',
            'total_sessions', 'is_available', 'linkedin_url',
            'github_url', 'languages', 'availability', 'created_at',
        ]
        read_only_fields = ['id', 'rating', 'total_sessions', 'created_at']
class InterviewerProfileCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewerProfile
        fields = [
            'bio', 'expertise', 'experience', 'company',
            'position', 'hourly_rate', 'linkedin_url',
            'github_url', 'languages',
        ]

    def validate_expertise(self, value):
        allowed = dict(InterviewerProfile.EXPERTISE_CHOICES).keys()

        for item in value:
            if item not in allowed:
                raise serializers.ValidationError(
                    f"Invalid expertise: {item}"
                )

        return value