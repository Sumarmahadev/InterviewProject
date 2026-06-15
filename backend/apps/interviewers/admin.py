from django.contrib import admin
from .models import Availability,InterviewerProfile



class InterviewModel(admin.ModelAdmin):
    class meta:
        model=InterviewerProfile
admin.site.register(InterviewerProfile)

@admin.register(Availability)
class aval(admin.ModelAdmin):
    class meta:
        model=Availability
        

