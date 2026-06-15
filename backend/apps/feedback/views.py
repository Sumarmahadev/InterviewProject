import json
import re
import requests

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import Feedback
from .serializers import FeedbackSerializer, CreateFeedbackSerializer
from apps.bookings.models import Booking


# ==============================
# 🔧 HELPER FUNCTIONS
# ==============================

def extract_json(text):
    try:
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            return json.loads(match.group())
    except Exception:
        pass
    raise ValueError("Invalid JSON response from model")


def call_ollama(prompt):
    try:
        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "llama3.2:latest",
                "prompt": prompt,
                "stream": False
            },
            timeout=60
        )

        result = response.json().get("response", "").strip()
        return extract_json(result)

    except Exception as e:
        raise Exception(f"Ollama error: {str(e)}")


# ==============================
# 📌 FEEDBACK API
# ==============================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def booking_feedback(request, booking_id):
    booking = get_object_or_404(Booking, pk=booking_id)

    is_candidate = booking.candidate == request.user
    is_interviewer = (
        hasattr(request.user, 'interviewer_profile') and
        booking.interviewer == request.user.interviewer_profile
    )

    if not (is_candidate or is_interviewer):
        return Response({'detail': 'Not found.'}, status=404)

    if request.method == 'GET':
        try:
            return Response(FeedbackSerializer(booking.feedback).data)
        except Feedback.DoesNotExist:
            return Response({'detail': 'No feedback yet.'}, status=404)

    if not is_interviewer:
        return Response({'detail': 'Only interviewers can submit feedback.'}, status=403)

    if hasattr(booking, 'feedback'):
        return Response({'detail': 'Feedback already submitted.'}, status=400)

    serializer = CreateFeedbackSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)

    questions = serializer.validated_data.get('questions_asked', [])
    comment = serializer.validated_data.get('comment', '')

    try:
        prompt = f"""
You are an expert interviewer.

Topic: {booking.topic}
Duration: {booking.duration}
Questions: {', '.join(questions)}

Return JSON:
{{
  "summary": "...",
  "strengths": ["...", "...", "..."],
  "improvements": ["...", "...", "..."]
}}
"""
        data = call_ollama(prompt)

        ai_summary = data.get('summary', '')
        strengths = data.get('strengths', [])
        improvements = data.get('improvements', [])

    except Exception:
        ai_summary = "AI feedback unavailable"
        strengths = []
        improvements = []

    feedback = Feedback.objects.create(
        booking=booking,
        ai_summary=ai_summary,
        strengths=strengths,
        improvements=improvements,
        **serializer.validated_data,
    )

    return Response(FeedbackSerializer(feedback).data, status=201)


# ==============================
# 📌 GENERATE QUESTIONS
# ==============================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_questions(request):
    topic = request.data.get('topic', '').strip()
    difficulty = request.data.get('difficulty', 'medium')
    count = min(int(request.data.get('count', 5)), 10)

    if not topic:
        return Response({'detail': 'Topic is required.'}, status=400)

    prompt = f"""
Generate {count} {difficulty} interview questions for {topic}.

Return JSON:
{{
  "questions": [
    {{
      "question": "...",
      "hint": "...",
      "category": "..."
    }}
  ]
}}
"""

    try:
        data = call_ollama(prompt)
        questions = data.get('questions', [])

        if not isinstance(questions, list):
            raise ValueError("Invalid format")

        return Response({'questions': questions})

    except Exception as e:
        # fallback
        return Response({
            "questions": [
                {
                    "question": f"What is {topic}?",
                    "hint": "Explain basics clearly",
                    "category": topic
                }
            ],
            "warning": str(e)
        })


# ==============================
# 📌 GET ANSWER API
# ==============================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def get_answer(request):
    question = request.data.get('question', '').strip()

    if not question:
        return Response({'detail': 'Question required'}, status=400)

    try:
        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "llama3.2:latest",
                "prompt": f"Answer clearly:\n{question}",
                "stream": False
            },
            timeout=60
        )

        answer = response.json().get("response", "").strip()

        return Response({"answer": answer})

    except Exception as e:
        return Response({'detail': str(e)}, status=500)