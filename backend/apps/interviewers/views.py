from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.conf import settings
from django.utils import timezone
from django.db import transaction

from datetime import datetime, timedelta, date

from .models import InterviewerProfile, Availability
from .serializers import (
    InterviewerProfileSerializer,
    InterviewerProfileCreateSerializer,
    AvailabilitySerializer,
)


# -----------------------------
# FILTER HELPERS
# -----------------------------
def _filter_by_expertise(qs, expertise):
    if not expertise:
        return qs
    return qs.filter(expertise__icontains=expertise)


# -----------------------------
# LIST INTERVIEWERS
# -----------------------------
@api_view(['GET'])
@permission_classes([AllowAny])
def list_interviewers(request):
    qs = InterviewerProfile.objects.filter(is_available=True).select_related('user')

    min_rate = request.query_params.get('min_rate')
    max_rate = request.query_params.get('max_rate')
    expertise = request.query_params.get('expertise')

    if min_rate:
        qs = qs.filter(hourly_rate__gte=min_rate)

    if max_rate:
        qs = qs.filter(hourly_rate__lte=max_rate)

    qs = _filter_by_expertise(qs, expertise)

    return Response(InterviewerProfileSerializer(qs, many=True).data)


# -----------------------------
# GET SINGLE INTERVIEWER
# -----------------------------
@api_view(['GET'])
@permission_classes([AllowAny])
def get_interviewer(request, pk):
    profile = get_object_or_404(
        InterviewerProfile.objects.select_related('user'),
        pk=pk
    )
    return Response(InterviewerProfileSerializer(profile).data)


# -----------------------------
# SLOT GENERATION (NEXT 14 DAYS)
# -----------------------------
@api_view(['GET'])
@permission_classes([AllowAny])
def get_interviewer_slots(request, pk):
    profile = get_object_or_404(InterviewerProfile, pk=pk)

    availability = Availability.objects.filter(
        interviewer=profile,
        is_active=True
    )

    if not availability.exists():
        return Response([])

    avail_map = {}
    for slot in availability:
        avail_map.setdefault(slot.day_of_week, []).append(
            (slot.start_time, slot.end_time)
        )

    slots = []
    today = date.today()

    for delta in range(14):
        day = today + timedelta(days=delta)
        weekday = day.weekday()

        if weekday not in avail_map:
            continue

        for start_time, end_time in avail_map[weekday]:

            start_dt = timezone.make_aware(
                datetime.combine(day, start_time)
            )
            end_dt = timezone.make_aware(
                datetime.combine(day, end_time)
            )

            current = start_dt

            # 30-minute slots
            while current + timedelta(minutes=30) <= end_dt:
                slots.append({
                    "date": day.isoformat(),
                    "time": current.strftime("%H:%M"),
                    "datetime": current.isoformat(),
                    "day_label": day.strftime("%A, %b %d"),
                })

                current += timedelta(minutes=30)

    return Response(slots)


# -----------------------------
# MY PROFILE (INTERVIEWER ONLY)
# -----------------------------
@api_view(['GET', 'POST', 'PATCH'])
@permission_classes([IsAuthenticated])
def my_profile(request):

    if request.user.role != 'interviewer':
        return Response({'detail': 'Only interviewers allowed.'}, status=403)

    # GET PROFILE
    if request.method == 'GET':
        profile = getattr(request.user, 'interviewer_profile', None)
        if not profile:
            return Response({'detail': 'Profile not created yet.'}, status=404)

        return Response(InterviewerProfileSerializer(profile).data)

    # CREATE PROFILE
    if request.method == 'POST':
        if hasattr(request.user, 'interviewer_profile'):
            return Response({'detail': 'Profile already exists.'}, status=400)

        serializer = InterviewerProfileCreateSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            profile = serializer.save(user=request.user)

            request.user.is_onboarded = True
            request.user.save(update_fields=['is_onboarded'])

            return Response(
                InterviewerProfileSerializer(profile).data,
                status=201
            )

        return Response(serializer.errors, status=400)

    # UPDATE PROFILE
    profile = getattr(request.user, 'interviewer_profile', None)
    if not profile:
        return Response({'detail': 'Profile not found.'}, status=404)

    serializer = InterviewerProfileSerializer(
        profile,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():
        serializer.save()
        return Response(InterviewerProfileSerializer(profile).data)

    return Response(serializer.errors, status=400)


# -----------------------------
# MANAGE AVAILABILITY
# -----------------------------
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def manage_availability(request):

    if request.user.role != 'interviewer':
        return Response({'detail': 'Only interviewers allowed.'}, status=403)

    profile = get_object_or_404(InterviewerProfile, user=request.user)

    # GET ALL SLOTS
    if request.method == 'GET':
        slots = Availability.objects.filter(interviewer=profile)
        return Response(AvailabilitySerializer(slots, many=True).data)

    # CREATE SLOT
    serializer = AvailabilitySerializer(data=request.data)

    if serializer.is_valid():
        with transaction.atomic():

            exists = Availability.objects.filter(
                interviewer=profile,
                day_of_week=serializer.validated_data['day_of_week'],
                start_time=serializer.validated_data['start_time'],
                end_time=serializer.validated_data['end_time'],
            ).exists()

            if exists:
                return Response(
                    {'detail': 'Slot already exists.'},
                    status=400
                )

            serializer.save(interviewer=profile)

        return Response(serializer.data, status=201)

    return Response(serializer.errors, status=400)


# -----------------------------
# DELETE AVAILABILITY SLOT
# -----------------------------
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_availability(request, slot_id):

    if request.user.role != 'interviewer':
        return Response({'detail': 'Only interviewers allowed.'}, status=403)

    profile = get_object_or_404(InterviewerProfile, user=request.user)

    slot = get_object_or_404(
        Availability,
        pk=slot_id,
        interviewer=profile
    )

    slot.delete()
    return Response(status=204)