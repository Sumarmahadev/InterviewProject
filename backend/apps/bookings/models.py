from django.db import models
from django.conf import settings
import uuid


class Booking(models.Model):
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
        ('no_show',   'No Show'),
    ]

    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    candidate    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings_as_candidate')
    interviewer  = models.ForeignKey('interviewers.InterviewerProfile', on_delete=models.CASCADE, related_name='bookings')
    scheduled_at = models.DateTimeField()
    duration     = models.PositiveIntegerField(default=60)   # minutes
    status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    topic        = models.CharField(max_length=200, blank=True)
    notes        = models.TextField(blank=True)
    stream_call_id = models.CharField(max_length=255, blank=True)
    amount       = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    is_paid      = models.BooleanField(default=False)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'bookings'
        ordering = ['-scheduled_at']

    def __str__(self):
        return f'{self.candidate.get_full_name()} with {self.interviewer.user.get_full_name()} — {self.scheduled_at}'
