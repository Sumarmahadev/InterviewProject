# TODO: Day 2+
from rest_framework import serializers
from .models import Subscription


class SubscriptionSerializer(serializers.ModelSerializer):
    is_active = serializers.ReadOnlyField()

    class Meta:
        model  = Subscription
        fields = [
            'id', 'status', 'is_active',
            'current_period_start', 'current_period_end',
            'stripe_subscription_id', 'created_at',
        ]
        read_only_fields = fields
