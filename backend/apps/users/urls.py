from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .serializers import EmailTokenObtainPairSerializer
from . import views


class EmailTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer


urlpatterns = [
    path('register/', views.register,name='register'),
    path('login/',    EmailTokenObtainPairView.as_view(),name='login'),
    path('refresh/',  TokenRefreshView.as_view(),name='token-refresh'),
    path('logout/',   views.logout,name='logout'),
    path('me/',       views.me,name='me'),
    path('set-role/', views.set_role,name='set-role'),
]