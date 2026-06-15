from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.db.models import Q

from .models import CallSession, ChatMessage, DirectMessage
from .serializers import CallSessionSerializer, ChatMessageSerializer
from apps.bookings.models import Booking

User = get_user_model()


def _check_booking_access(booking, user):
    is_candidate   = booking.candidate == user
    is_interviewer = (
        hasattr(user, 'interviewer_profile') and
        booking.interviewer == user.interviewer_profile
    )
    return is_candidate or is_interviewer


# ─── Call session ─────────────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def call_session(request, booking_id):
    booking = get_object_or_404(Booking, pk=booking_id)
    if not _check_booking_access(booking, request.user):
        return Response({'detail': 'Not found.'}, status=404)
    session, _ = CallSession.objects.get_or_create(
        booking=booking,
        defaults={'stream_call_id': booking.stream_call_id},
    )
    return Response(CallSessionSerializer(session).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_call_status(request, booking_id):
    booking = get_object_or_404(Booking, pk=booking_id)
    session = get_object_or_404(CallSession, booking=booking)
    new_status = request.data.get('status')
    if new_status == 'active' and not session.started_at:
        session.started_at = timezone.now()
    elif new_status == 'ended' and not session.ended_at:
        session.ended_at = timezone.now()
        booking.status = 'completed'
        booking.save(update_fields=['status'])
    session.status = new_status
    session.save()
    return Response(CallSessionSerializer(session).data)


# ─── Call chat ────────────────────────────────────────────────────────────────
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def chat_messages(request, booking_id):
    booking = get_object_or_404(Booking, pk=booking_id)
    if not _check_booking_access(booking, request.user):
        return Response({'detail': 'Not found.'}, status=404)
    if request.method == 'GET':
        qs = ChatMessage.objects.filter(booking=booking)
        return Response(ChatMessageSerializer(qs, many=True, context={'request': request}).data)
    text = request.data.get('text', '').strip()
    if not text:
        return Response({'detail': 'Message cannot be empty.'}, status=400)
    msg = ChatMessage.objects.create(booking=booking, sender=request.user, text=text)
    return Response(ChatMessageSerializer(msg, context={'request': request}).data, status=201)


# ─── Direct Messages fallback ─────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def inbox(request):
    me = request.user
    partners = User.objects.filter(
        Q(dm_sent__recipient=me) | Q(dm_received__sender=me)
    ).distinct().exclude(id=me.id)
    convos = []
    for partner in partners:
        msgs = DirectMessage.objects.filter(
            Q(sender=me, recipient=partner) | Q(sender=partner, recipient=me)
        ).order_by('-created_at')
        last   = msgs.first()
        unread = msgs.filter(recipient=me, is_read=False).count()
        convos.append({
            'user': {
                'id': str(partner.id), 'first_name': partner.first_name,
                'last_name': partner.last_name, 'email': partner.email,
                'role': partner.role,
            },
            'last_message': {
                'text': last.text if last else '',
                'created_at': last.created_at.isoformat() if last else None,
                'is_own': last.sender == me if last else False,
            },
            'unread_count': unread,
        })
    convos.sort(key=lambda c: c['last_message']['created_at'] or '', reverse=True)
    return Response(convos)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def conversation(request, user_id):
    me      = request.user
    partner = get_object_or_404(User, pk=user_id)
    if request.method == 'GET':
        DirectMessage.objects.filter(sender=partner, recipient=me, is_read=False).update(is_read=True)
        msgs = DirectMessage.objects.filter(
            Q(sender=me, recipient=partner) | Q(sender=partner, recipient=me)
        ).order_by('created_at')
        return Response([{
            'id': str(m.id), 'text': m.text,
            'is_own': m.sender == me,
            'sender_name': m.sender.get_full_name() or m.sender.email,
            'created_at': m.created_at.isoformat(), 'is_read': m.is_read,
        } for m in msgs])
    text = request.data.get('text', '').strip()
    if not text:
        return Response({'detail': 'Empty.'}, status=400)
    msg = DirectMessage.objects.create(sender=me, recipient=partner, text=text)
    return Response({
        'id': str(msg.id), 'text': msg.text, 'is_own': True,
        'sender_name': me.get_full_name() or me.email,
        'created_at': msg.created_at.isoformat(), 'is_read': False,
    }, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_count(request):
    count = DirectMessage.objects.filter(recipient=request.user, is_read=False).count()
    return Response({'unread': count})


# ─── Stream Chat ──────────────────────────────────────────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def stream_chat_token(request):
    """Return Stream Chat token — registers user name so it shows correctly."""
    try:
        from stream_chat import StreamChat
        client  = StreamChat(api_key=settings.STREAM_API_KEY, api_secret=settings.STREAM_API_SECRET)
        user_id = str(request.user.id)
        name    = request.user.get_full_name() or request.user.email

        # Register/update user in Stream so their name shows in messages
        client.update_user({'id': user_id, 'name': name, 'role': 'user'})

        token = client.create_token(user_id)

        return Response({
            'token':   token,
            'api_key': settings.STREAM_API_KEY,
            'user_id': user_id,
            'name':    name,
            'email':   request.user.email,
        })
    except Exception as e:
        return Response({'detail': f'Stream error: {str(e)}'}, status=500)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_channel(request, user_id):
    """Create/get a private channel between current user and user_id."""
    try:
        from stream_chat import StreamChat
        partner = get_object_or_404(User, pk=user_id)
        client  = StreamChat(api_key=settings.STREAM_API_KEY, api_secret=settings.STREAM_API_SECRET)

        me_id      = str(request.user.id)
        partner_id = str(partner.id)
        me_name    = request.user.get_full_name() or request.user.email
        p_name     = partner.get_full_name() or partner.email

        # Register both users with their real names
        client.update_user({'id': me_id,      'name': me_name, 'role': 'user'})
        client.update_user({'id': partner_id, 'name': p_name,  'role': 'user'})

        # Deterministic channel id — sorted so A↔B == B↔A
        ids        = sorted([me_id, partner_id])
        channel_id = f"dm-{ids[0][:8]}-{ids[1][:8]}"

        channel = client.channel('messaging', channel_id)
        channel.create(me_id)

        # Add both members
        channel.add_members([me_id, partner_id])

        return Response({
            'channel_id':   channel_id,
            'channel_type': 'messaging',
            'partner': {
                'id':   partner_id,
                'name': p_name,
                'role': partner.role,
            },
        })
    except Exception as e:
        return Response({'detail': f'Stream error: {str(e)}'}, status=500)