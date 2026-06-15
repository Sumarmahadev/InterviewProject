from django.urls import path
from . import views

urlpatterns = [
    path('earnings/', views.earnings_summary,          name='earnings'),
    path('withdrawals/',views.withdrawal_requests,       name='withdrawals'),
    path('dashboard/', views.interviewer_dashboard_stats, name='interviewer-dashboard'),
]
