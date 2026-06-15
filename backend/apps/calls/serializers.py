from rest_framework import serializers
from .models import CallSession, ChatMessage, DirectMessage


class CallSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = CallSession
        fields = ['id', 'booking', 'stream_call_id', 'status',
                  'started_at', 'ended_at', 'recording_url', 'created_at']
        read_only_fields = fields


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    is_own      = serializers.SerializerMethodField()

    class Meta:
        model  = ChatMessage
        fields = ['id', 'text', 'sender_name', 'is_own', 'created_at']
        read_only_fields = fields

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.email

    def get_is_own(self, obj):
        request = self.context.get('request')
        return request and obj.sender == request.user


class DirectMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    is_own      = serializers.SerializerMethodField()

    class Meta:
        model  = DirectMessage
        fields = ['id', 'text', 'sender_name', 'is_own', 'is_read', 'created_at']
        read_only_fields = fields

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.email

    def get_is_own(self, obj):
        request = self.context.get('request')
        return request and obj.sender == request.user