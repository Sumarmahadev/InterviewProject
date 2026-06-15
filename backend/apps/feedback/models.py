# TODO: Day 2+

from django.db import models
import uuid


class Feedback(models.Model):
    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking     = models.OneToOneField('bookings.Booking', on_delete=models.CASCADE, related_name='feedback')
    rating      = models.PositiveSmallIntegerField(default=5)        # 1-5
    comment     = models.TextField(blank=True)
    ai_summary  = models.TextField(blank=True)
    strengths   = models.JSONField(default=list)
    improvements = models.JSONField(default=list)
    questions_asked = models.JSONField(default=list)
    recording_url = models.URLField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'feedback'

    def __str__(self):
        return f'Feedback for booking {self.booking_id} — {self.rating}★'
