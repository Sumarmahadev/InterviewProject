from django.urls import path
from . import views

urlpatterns = [
    # Call session
    path('<uuid:booking_id>/',          views.call_session,       name='call-session'),
    path('<uuid:booking_id>/status/',   views.update_call_status, name='call-status'),
    path('<uuid:booking_id>/chat/',     views.chat_messages,      name='chat-messages'),

    # Stream Chat
    path('stream-token/',               views.stream_chat_token,  name='stream-chat-token'),
    path('start-channel/<uuid:user_id>/', views.start_channel,    name='start-channel'),

    # Direct messages (fallback)
    path('inbox/',                      views.inbox,              name='inbox'),
    path('inbox/unread/',               views.unread_count,       name='unread-count'),
    path('inbox/<uuid:user_id>/',       views.conversation,       name='conversation'),
]