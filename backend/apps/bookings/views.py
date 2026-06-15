import uuid
from decimal import Decimal

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.conf import settings

from .models import Booking
from .serializers import BookingSerializer, CreateBookingSerializer
from apps.interviewers.models import InterviewerProfile
from apps.subscriptions.models import Subscription


FREE_SESSION_LIMIT = 5  # change this anytime


# -----------------------------
# FREE SESSION LOGIC
# -----------------------------
def _get_free_sessions_used(user):
    return Booking.objects.filter(
        candidate=user,
        status__in=['pending', 'confirmed', 'completed'],
    ).count()


def _check_access(user):
    """
    Returns (allowed: bool, is_free: bool, sessions_used: int, error_msg: str)
    """
    used = _get_free_sessions_used(user)

    if used < FREE_SESSION_LIMIT:
        return True, True, used, None

    try:
        sub = user.subscription
        if sub.is_active:
            return True, False, used, None
        return False, False, used, 'subscription_required'
    except Subscription.DoesNotExist:
        return False, False, used, 'subscription_required'


def _generate_stream_call_id():
    return f'call_{uuid.uuid4().hex}'


# -----------------------------
# SESSION STATUS
# -----------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def session_status(request):
    if request.user.role != 'candidate':
        return Response({'role': 'interviewer'})

    used = _get_free_sessions_used(request.user)
    remaining = max(0, FREE_SESSION_LIMIT - used)

    is_subscribed = False
    try:
        is_subscribed = request.user.subscription.is_active
    except Subscription.DoesNotExist:
        pass

    return Response({
        'free_limit':     FREE_SESSION_LIMIT,
        'sessions_used':  used,
        'free_remaining': remaining,
        'is_subscribed':  is_subscribed,
        'needs_upgrade':  remaining == 0 and not is_subscribed,
    })


# -----------------------------
# BOOKINGS (LIST + CREATE)
# -----------------------------
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def bookings(request):

    # ---------------- GET ----------------
    if request.method == 'GET':
        user = request.user

        if user.role == 'candidate':
            qs = Booking.objects.filter(candidate=user).select_related(
                'interviewer__user', 'candidate')
        else:
            try:
                profile = user.interviewer_profile
                qs = Booking.objects.filter(interviewer=profile).select_related(
                    'interviewer__user', 'candidate')
            except InterviewerProfile.DoesNotExist:
                qs = Booking.objects.none()

        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return Response(BookingSerializer(qs, many=True).data)

    # ---------------- POST (CREATE) ----------------
    if request.user.role != 'candidate':
        return Response({'detail': 'Only candidates can book sessions.'}, status=403)

    allowed, is_free, used, error = _check_access(request.user)

    if not allowed:
        return Response({
            'detail':         'subscription_required',
            'sessions_used':  used,
            'free_limit':     FREE_SESSION_LIMIT,
            'message':        f'You have used all {FREE_SESSION_LIMIT} free sessions. Please subscribe to continue.',
        }, status=402)

    serializer = CreateBookingSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)

    interviewer = get_object_or_404(
        InterviewerProfile,
        pk=serializer.validated_data.pop('interviewer_id')
    )

    # ✅ FIXED PRICE CALCULATION (NO FLOAT ERROR)
    duration = serializer.validated_data['duration']
    duration_decimal = Decimal(str(duration))
    amount = interviewer.hourly_rate * (duration_decimal / Decimal('60'))

    booking = Booking.objects.create(
        candidate=request.user,
        interviewer=interviewer,
        stream_call_id=_generate_stream_call_id(),
        amount=amount,
        **serializer.validated_data,
    )

    return Response({
        **BookingSerializer(booking).data,
        'is_free_session': is_free,
        'free_remaining':  max(0, FREE_SESSION_LIMIT - used - 1),
    }, status=201)


# -----------------------------
# BOOKING DETAIL
# -----------------------------
@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def booking_detail(request, pk):

    booking = get_object_or_404(Booking, pk=pk)

    is_candidate = booking.candidate == request.user
    is_interviewer = (
        hasattr(request.user, 'interviewer_profile') and
        booking.interviewer == request.user.interviewer_profile
    )

    if not (is_candidate or is_interviewer):
        return Response({'detail': 'Not found.'}, status=404)

    # -------- GET --------
    if request.method == 'GET':
        return Response(BookingSerializer(booking).data)

    # -------- PATCH --------
    if request.method == 'PATCH':
        new_status = request.data.get('status')

        allowed_map = {
            'candidate':   ['cancelled'],
            'interviewer': ['confirmed', 'cancelled', 'completed', 'no_show'],
        }

        if new_status and new_status not in allowed_map.get(request.user.role, []):
            return Response({'detail': f'Cannot set status to {new_status}.'}, status=403)

        booking.status = new_status or booking.status
        booking.save(update_fields=['status', 'updated_at'])

        return Response(BookingSerializer(booking).data)

    # -------- DELETE --------
    if booking.status in ['completed', 'cancelled']:
        return Response({'detail': 'Cannot delete a completed or cancelled booking.'}, status=400)

    booking.status = 'cancelled'
    booking.save(update_fields=['status'])

    return Response(status=204)


# -----------------------------
# STREAM TOKEN
# -----------------------------
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_stream_token(request, pk):

    booking = get_object_or_404(Booking, pk=pk)

    is_candidate = booking.candidate == request.user
    is_interviewer = (
        hasattr(request.user, 'interviewer_profile') and
        booking.interviewer == request.user.interviewer_profile
    )

    if not (is_candidate or is_interviewer):
        return Response({'detail': 'Not found.'}, status=404)

    if booking.status not in ['confirmed', 'pending']:
        return Response({'detail': 'Booking is not active.'}, status=400)

    try:
        from stream_chat import StreamChat

        client = StreamChat(
            api_key=settings.STREAM_API_KEY,
            api_secret=settings.STREAM_API_SECRET,
        )

        user_id = str(request.user.id)
        token = client.create_token(user_id)

        return Response({
            'token':      token,
            'call_id':    booking.stream_call_id,
            'api_key':    settings.STREAM_API_KEY,
            'user_id':    user_id,
            'user_name':  request.user.get_full_name() or request.user.email,
            'user_image': request.user.avatar.url if request.user.avatar else '',
        })

    except Exception as e:
        return Response({'detail': str(e)}, status=500)