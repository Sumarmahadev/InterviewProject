# TODO: Day 2+
from rest_framework import serializers
from .models import Feedback


class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Feedback
        fields = [
            'id', 'booking', 'rating', 'comment', 'ai_summary',
            'strengths', 'improvements', 'questions_asked',
            'recording_url', 'created_at',
        ]
        read_only_fields = ['id', 'ai_summary', 'created_at']


class CreateFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Feedback
        fields = ['rating', 'comment', 'questions_asked']
