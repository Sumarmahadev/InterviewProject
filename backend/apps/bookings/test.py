import uuid
from decimal import Decimal

from django.conf import settings
from django.shortcuts import get_object_or_404
from django.db import transaction

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Booking
from .serializers import BookingSerializer, CreateBookingSerializer
from apps.interviewers.models import InterviewerProfile
from apps.subscriptions.models import Subscription


def _generate_stream_call_id():
    return f'call_{uuid.uuid4().hex}'


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def bookings(request):
    if request.method == 'GET':
        user = request.user

        if user.role == 'candidate':
            qs = Booking.objects.filter(candidate=user).select_related(
                'interviewer__user', 'candidate'
            )
        else:
            try:
                profile = user.interviewer_profile
                qs = Booking.objects.filter(interviewer=profile).select_related(
                    'interviewer__user', 'candidate'
                )
            except InterviewerProfile.DoesNotExist:
                qs = Booking.objects.none()

        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return Response(BookingSerializer(qs, many=True).data)

    # POST
    if request.user.role != 'candidate':
        return Response(
            {'detail': 'Only candidates can book sessions.'},
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        sub = request.user.subscription
        if not sub.is_active:
            return Response(
                {'detail': 'Active subscription required.'},
                status=status.HTTP_402_PAYMENT_REQUIRED
            )
    except Subscription.DoesNotExist:
        return Response(
            {'detail': 'Active subscription required.'},
            status=status.HTTP_402_PAYMENT_REQUIRED
        )

    serializer = CreateBookingSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    interviewer = get_object_or_404(
        InterviewerProfile,
        pk=serializer.validated_data.pop('interviewer_id')
    )

    stream_call_id = _generate_stream_call_id()

    duration = serializer.validated_data['duration']

    with transaction.atomic():
        booking = Booking.objects.create(
            candidate=request.user,
            interviewer=interviewer,
            stream_call_id=stream_call_id,
            amount=interviewer.hourly_rate * Decimal(duration) / Decimal(60),
            **serializer.validated_data,
        )

    return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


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
        return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(BookingSerializer(booking).data)

    if request.method == 'PATCH':
        new_status = request.data.get('status')

        allowed = {
            'candidate': ['cancelled'],
            'interviewer': ['confirmed', 'cancelled', 'completed', 'no_show'],
        }

        if new_status and new_status not in allowed.get(request.user.role, []):
            return Response(
                {'detail': f'Cannot set status to {new_status}.'},
                status=status.HTTP_403_FORBIDDEN
            )

        booking.status = new_status or booking.status
        booking.save(update_fields=['status', 'updated_at'])

        return Response(BookingSerializer(booking).data)

    # DELETE (soft delete)
    if booking.status in ['completed', 'cancelled']:
        return Response(
            {'detail': 'Cannot delete a completed or cancelled booking.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    booking.status = 'cancelled'
    booking.save(update_fields=['status'])

    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_stream_token(request, pk):
    """Generate Stream token for both Video and Chat SDKs."""
    booking = get_object_or_404(Booking, pk=pk)

    is_candidate = booking.candidate == request.user
    is_interviewer = (
        hasattr(request.user, 'interviewer_profile') and
        booking.interviewer == request.user.interviewer_profile
    )

    if not (is_candidate or is_interviewer):
        return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

    if booking.status not in ['confirmed', 'pending']:
        return Response(
            {'detail': 'Booking is not active.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        from stream_chat import StreamChat

        chat_client = StreamChat(
            api_key=settings.STREAM_API_KEY,
            api_secret=settings.STREAM_API_SECRET,
        )

        user_id = str(request.user.id)
        token = chat_client.create_token(user_id)

        return Response({
            'token': token,
            'call_id': booking.stream_call_id,
            'api_key': settings.STREAM_API_KEY,
            'user_id': user_id,
            'user_name': request.user.get_full_name() or request.user.email,
            'user_image': request.user.avatar.url if request.user.avatar else '',
        })

    except Exception as e:
        return Response({'detail': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)