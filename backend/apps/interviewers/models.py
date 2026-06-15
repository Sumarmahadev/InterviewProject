from django.db import models
from django.conf import settings
import uuid


class InterviewerProfile(models.Model):

    EXPERTISE_CHOICES = [
        ('frontend', 'Frontend'),
        ('backend', 'Backend'),
        ('fullstack', 'Full Stack'),
        ('devops', 'DevOps'),
        ('mobile', 'Mobile'),
        ('data_science', 'Data Science'),
        ('machine_learning', 'Machine Learning'),
        ('system_design', 'System Design'),
        ('dsa', 'DSA / Algorithms'),
        ('product', 'Product Management'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='interviewer_profile'
    )

    bio = models.TextField(blank=True)

    # Better: store list of selected expertise keys
    expertise = models.JSONField(default=list)

    experience = models.PositiveIntegerField(default=0)  # years

    company = models.CharField(max_length=100, blank=True)
    position = models.CharField(max_length=100, blank=True)

    hourly_rate = models.DecimalField(max_digits=8, decimal_places=2, default=50.00)

    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)

    total_sessions = models.PositiveIntegerField(default=0)

    is_available = models.BooleanField(default=True)

    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)

    languages = models.JSONField(default=list)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'interviewer_profiles'
        ordering = ['-rating', '-total_sessions']


class Availability(models.Model):

    DAY_CHOICES = [
        (0, 'Monday'),
        (1, 'Tuesday'),
        (2, 'Wednesday'),
        (3, 'Thursday'),
        (4, 'Friday'),
        (5, 'Saturday'),
        (6, 'Sunday'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    interviewer = models.ForeignKey(
        InterviewerProfile,
        on_delete=models.CASCADE,
        related_name='availability'
    )

    day_of_week = models.IntegerField(choices=DAY_CHOICES)

    start_time = models.TimeField()
    end_time = models.TimeField()

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'interviewer_availability'
        unique_together = ['interviewer', 'day_of_week', 'start_time']