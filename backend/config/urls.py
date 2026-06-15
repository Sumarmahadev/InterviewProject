from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.users.urls')),
    path('api/bookings/', include('apps.bookings.urls')),
     path('api/interviewers/', include('apps.interviewers.urls')),
    path('api/calls/',  include('apps.calls.urls')),
    path('api/subscriptions/', include('apps.subscriptions.urls')),
    path('api/feedback/',      include('apps.feedback.urls')),
    path('api/payments/',      include('apps.payments.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
