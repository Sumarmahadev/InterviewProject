# Interview Platform — Django + React

A full-stack interview platform built with Django REST Framework and React.

## 📁 Structure
```
interview-platform/
├── backend/    → Django REST API
└── frontend/   → React + Vite + Tailwind
```

## 🚀 Day 1 Setup

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # Fill in your values
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 🔑 Day 1 API Endpoints
| Method | URL | Description |
|--------|-----|-------------|
| POST | /api/auth/register/ | Register new user |
| POST | /api/auth/login/ | Login (returns JWT) |
| POST | /api/auth/refresh/ | Refresh access token |
| POST | /api/auth/logout/ | Logout (blacklist token) |
| GET/PATCH | /api/auth/me/ | Get/update current user |
| POST | /api/auth/set-role/ | Set user role |

## 📅 Build Schedule
- **Day 1** ✅ Foundation (Auth, Landing, Onboarding)
- **Day 2** → Models, Interviewer profiles, Role-based nav
- **Day 3** → Booking system, Stream video/chat
- **Day 4** → Stripe, Arcjet, AI feedback
- **Day 5** → Dashboard, Polish, Deploy

## 🛠️ Tech Stack
- **Backend**: Django 5, DRF, SimpleJWT, PostgreSQL
- **Frontend**: React 18, Vite, Tailwind, Shadcn-style UI
- **Video/Chat**: Stream SDK
- **Payments**: Stripe
- **Security**: Arcjet
- **Deployment**: Railway (backend) + Vercel (frontend)
