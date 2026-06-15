from django.urls import path
from . import views

urlpatterns = [
    path('', views.list_interviewers, name='list-interviewers'),

    # ✅ STATIC ROUTES FIRST
    path('me/', views.my_profile, name='my-profile'),
    path('availability/', views.manage_availability, name='availability'),
    path('availability/<uuid:slot_id>/', views.delete_availability, name='delete-availability'),

    # ✅ DYNAMIC ROUTES LAST
    path('<uuid:pk>/slots/', views.get_interviewer_slots, name='interviewer-slots'),
    path('<uuid:pk>/', views.get_interviewer, name='get-interviewer'),
]