# TODO: Day 2+
import stripe
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .models import Subscription
from .serializers import SubscriptionSerializer

stripe.api_key = settings.STRIPE_SECRET_KEY


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_subscription(request):
    sub, _ = Subscription.objects.get_or_create(user=request.user)
    return Response(SubscriptionSerializer(sub).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_checkout_session(request):
    try:
        sub, _ = Subscription.objects.get_or_create(user=request.user)
        if not sub.stripe_customer_id:
            customer = stripe.Customer.create(
                email=request.user.email,
                name=request.user.get_full_name(),
                metadata={'user_id': str(request.user.id)},
            )
            sub.stripe_customer_id = customer.id
            sub.save(update_fields=['stripe_customer_id'])

        session = stripe.checkout.Session.create(
            customer=sub.stripe_customer_id,
            payment_method_types=['card'],
            mode='subscription',
            line_items=[{'price': settings.STRIPE_PRICE_ID, 'quantity': 1}],
            success_url=f'{settings.FRONTEND_URL}/dashboard?subscribed=true',
            cancel_url=f'{settings.FRONTEND_URL}/pricing',
            metadata={'user_id': str(request.user.id)},
        )
        return Response({'url': session.url})
    except Exception as e:
        return Response({'detail': str(e)}, status=500)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cancel_subscription(request):
    try:
        sub = Subscription.objects.get(user=request.user)
        if sub.stripe_subscription_id:
            stripe.Subscription.modify(
                sub.stripe_subscription_id, cancel_at_period_end=True)
        sub.status = 'cancelled'
        sub.save(update_fields=['status'])
        return Response({'detail': 'Subscription cancelled.'})
    except Subscription.DoesNotExist:
        return Response({'detail': 'No subscription found.'}, status=404)
    except Exception as e:
        return Response({'detail': str(e)}, status=500)


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def stripe_webhook(request):
    payload    = request.body
    sig_header = request.META.get('HTTP_STRIPE_SIGNATURE', '')
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        return Response(status=400)

    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        user_id = session['metadata'].get('user_id')
        if user_id:
            Subscription.objects.filter(user_id=user_id).update(
                stripe_subscription_id=session.get('subscription',''),
                status='active',
            )

    elif event['type'] in (
        'customer.subscription.updated',
        'customer.subscription.deleted',
    ):
        s = event['data']['object']
        Subscription.objects.filter(
            stripe_subscription_id=s['id']
        ).update(
            status=s['status'],
            current_period_start=timezone.datetime.fromtimestamp(
                s['current_period_start'], tz=timezone.utc),
            current_period_end=timezone.datetime.fromtimestamp(
                s['current_period_end'], tz=timezone.utc),
        )

    return Response({'received': True})