from django.contrib import admin
from .models import CallSession

class ClassSessionns(admin.ModelAdmin):
    class Meta:
        model=CallSession
admin.site.register(CallSession)

