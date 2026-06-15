# TODO: Day 2+
from django.db import models
from django.conf import settings
import uuid


class Payment(models.Model):
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('succeeded', 'Succeeded'),
        ('failed',    'Failed'),
        ('refunded',  'Refunded'),
    ]

    id                      = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    booking                 = models.OneToOneField('bookings.Booking', on_delete=models.CASCADE, related_name='payment')
    payer                   = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payments_made')
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True)
    amount                  = models.DecimalField(max_digits=8, decimal_places=2)
    currency                = models.CharField(max_length=3, default='usd')
    status                  = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at              = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payments'

    def __str__(self):
        return f'{self.payer.email} — ${self.amount} — {self.status}'


class WithdrawalRequest(models.Model):
    STATUS_CHOICES = [
        ('pending',   'Pending'),
        ('approved',  'Approved'),
        ('rejected',  'Rejected'),
        ('paid',      'Paid'),
    ]

    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    interviewer  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='withdrawals')
    amount       = models.DecimalField(max_digits=8, decimal_places=2)
    status       = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    bank_details = models.JSONField(default=dict)
    notes        = models.TextField(blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'withdrawal_requests'
        ordering = ['-created_at']
