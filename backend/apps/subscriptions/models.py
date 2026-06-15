# TODO: Day 2+
from django.db import models
from django.conf import settings
import uuid


class Subscription(models.Model):
    STATUS_CHOICES = [
        ('active',    'Active'),
        ('inactive',  'Inactive'),
        ('cancelled', 'Cancelled'),
        ('past_due',  'Past Due'),
    ]

    id                     = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user                   = models.OneToOneField(settings.AUTH_USER_MODEL,on_delete=models.CASCADE, related_name='subscription')
    stripe_customer_id     = models.CharField(max_length=255, blank=True)
    stripe_subscription_id = models.CharField(max_length=255, blank=True)
    stripe_price_id        = models.CharField(max_length=255, blank=True)
    status                 = models.CharField(max_length=20,choices=STATUS_CHOICES, default='inactive')
    current_period_start   = models.DateTimeField(null=True, blank=True)
    current_period_end     = models.DateTimeField(null=True, blank=True)
    created_at             = models.DateTimeField(auto_now_add=True)
    updated_at             = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'subscriptions'

    @property
    def is_active(self):
        return self.status == 'active'