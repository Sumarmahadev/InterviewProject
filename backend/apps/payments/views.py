from decimal import Decimal
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Sum, Count, Avg
from django.utils import timezone
from datetime import timedelta

from .models import WithdrawalRequest
from .serializers import WithdrawalRequestSerializer
from apps.bookings.models import Booking


def _get_interviewer_earnings(user):
    """Calculate earnings summary for an interviewer."""
    try:
        profile = user.interviewer_profile
    except Exception:
        return None

    qs = Booking.objects.filter(interviewer=profile, status='completed')

    total     = qs.aggregate(t=Sum('amount'))['t'] or Decimal('0')
    withdrawn = WithdrawalRequest.objects.filter(
        interviewer=user, status__in=['approved', 'paid']
    ).aggregate(w=Sum('amount'))['w'] or Decimal('0')

    # This month
    now        = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    this_month = qs.filter(scheduled_at__gte=month_start).aggregate(
        t=Sum('amount'))['t'] or Decimal('0')

    return {
        'total_earned':    float(total),
        'withdrawn':       float(withdrawn),
        'available':       float(total - withdrawn),
        'this_month':      float(this_month),
        'total_sessions':  qs.count(),
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def earnings_summary(request):
    if request.user.role != 'interviewer':
        return Response({'detail': 'Only interviewers can view earnings.'}, status=403)
    data = _get_interviewer_earnings(request.user)
    if data is None:
        return Response({'detail': 'Interviewer profile not found.'}, status=404)
    return Response(data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def withdrawal_requests(request):
    if request.user.role != 'interviewer':
        return Response({'detail': 'Only interviewers can manage withdrawals.'}, status=403)

    if request.method == 'GET':
        qs = WithdrawalRequest.objects.filter(interviewer=request.user)
        return Response(WithdrawalRequestSerializer(qs, many=True).data)

    # POST — create withdrawal request
    earnings = _get_interviewer_earnings(request.user)
    amount   = Decimal(str(request.data.get('amount', 0)))

    if amount <= 0:
        return Response({'detail': 'Amount must be greater than 0.'}, status=400)
    if amount > Decimal(str(earnings['available'])):
        return Response({'detail': 'Insufficient available balance.'}, status=400)

    wr = WithdrawalRequest.objects.create(
        interviewer=request.user,
        amount=amount,
        bank_details=request.data.get('bank_details', {}),
        notes=request.data.get('notes', ''),
    )
    return Response(WithdrawalRequestSerializer(wr).data, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def interviewer_dashboard_stats(request):
    """Full dashboard stats for interviewer."""
    if request.user.role != 'interviewer':
        return Response({'detail': 'Interviewers only.'}, status=403)

    try:
        profile = request.user.interviewer_profile
    except Exception:
        return Response({'detail': 'Profile not found.'}, status=404)

    now         = timezone.now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    week_start  = now - timedelta(days=now.weekday())

    all_bookings = Booking.objects.filter(interviewer=profile)
    completed    = all_bookings.filter(status='completed')

    # Upcoming (next 7 days)
    upcoming = all_bookings.filter(
        status__in=['pending', 'confirmed'],
        scheduled_at__gte=now,
        scheduled_at__lte=now + timedelta(days=7),
    ).select_related('candidate').order_by('scheduled_at')[:5]

    # Recent completed
    recent = completed.select_related('candidate', 'feedback').order_by('-scheduled_at')[:5]

    from apps.bookings.serializers import BookingSerializer

    return Response({
        'stats': {
            'total_sessions':    completed.count(),
            'this_month':        completed.filter(scheduled_at__gte=month_start).count(),
            'this_week':         completed.filter(scheduled_at__gte=week_start).count(),
            'pending_bookings':  all_bookings.filter(status='pending').count(),
            'avg_rating':        float(profile.rating),
            **(_get_interviewer_earnings(request.user) or {}),
        },
        'upcoming': BookingSerializer(upcoming, many=True).data,
        'recent':   BookingSerializer(recent,   many=True).data,
    })

