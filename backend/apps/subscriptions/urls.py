from django.urls import path
from . import views

urlpatterns = [
    path('',  views.my_subscription,       name='my-subscription'),
    path('checkout/', views.create_checkout_session, name='create-checkout'),
    path('cancel/',   views.cancel_subscription,    name='cancel-subscription'),
    path('webhook/',  views.stripe_webhook,         name='stripe-webhook'),
]
