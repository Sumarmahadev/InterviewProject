from django.db import models
from django.conf import settings
import uuid


class CallSession(models.Model):
    STATUS_CHOICES = [
        ('waiting', 'Waiting'),
        ('active',  'Active'),
        ('ended',   'Ended'),
    ]
    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking        = models.OneToOneField('bookings.Booking', on_delete=models.CASCADE, related_name='call_session')
    stream_call_id = models.CharField(max_length=255, unique=True)
    status         = models.CharField(max_length=20, choices=STATUS_CHOICES, default='waiting')
    started_at     = models.DateTimeField(null=True, blank=True)
    ended_at       = models.DateTimeField(null=True, blank=True)
    recording_url  = models.URLField(blank=True)
    created_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'call_sessions'


class ChatMessage(models.Model):
    id         = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking    = models.ForeignKey('bookings.Booking', on_delete=models.CASCADE, related_name='chat_messages')
    sender     = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    text       = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'chat_messages'
        ordering = ['created_at']


class DirectMessage(models.Model):
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sender       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='dm_sent')
    recipient    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='dm_received')
    text         = models.TextField()
    is_read      = models.BooleanField(default=False)
    created_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'direct_messages'
        ordering = ['created_at']

    def __str__(self):
        return f'{self.sender} → {self.recipient}: {self.text[:40]}'
    