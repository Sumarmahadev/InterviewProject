
from django.urls import path
from . import views

urlpatterns = [
    path('',                          views.bookings,              name='bookings'),
    path('session-status/',           views.session_status,        name='session-status'),
    path('<uuid:pk>/',                views.booking_detail,        name='booking-detail'),
    path('<uuid:pk>/stream-token/',   views.generate_stream_token, name='stream-token'),
]

