from django.urls import path
from . import views

urlpatterns = [
    path('booking/<uuid:booking_id>/', views.booking_feedback),
    path('generate-questions/', views.generate_questions),
    path('get-answer/', views.get_answer),  # ✅ IMPORTANT
]