import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import OnboardingPage from './pages/onboarding/OnboardingPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import InterviewersPage from './pages/interviewers/InterviewersPage'
import InterviewerProfilePage from './pages/interviewers/InterviewerProfilePage'
import BookingPage from './pages/booking/BookingPage'
import AppointmentsPage from './pages/appointments/AppointmentsPage'
import AppointmentDetailPage from './pages/appointments/AppointmentDetailPage'
import PricingPage from './pages/pricing/PricingPage'
import CallRoomPage from './pages/call/CallRoomPage'
import FeedbackPage from './pages/call/FeedbackPage'
import AIQuestionsPage from './pages/ai/AIQuestionsPage'
import EarningsPage from './pages/earnings/EarningsPage'
import SchedulePage from './pages/schedule/SchedulePage'
import CandidatesPage from './pages/candidates/CandidatesPage'
import MessagesPage from './pages/messages/MessagesPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login"element={<LoginPage />} />
          <Route path="/register"element={<RegisterPage />} />

          {/* Auth required — no role check */}
          <Route path="/onboarding"element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />

          {/* Full screen call room — outside dashboard layout */}
          <Route path="/call/:bookingId" element={<ProtectedRoute><CallRoomPage /></ProtectedRoute>} />

          {/* Dashboard routes */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/interviewers"        element={<InterviewersPage />} />
            <Route path="/interviewers/:id"    element={<InterviewerProfilePage />} />
            <Route path="/book/:interviewerId" element={<BookingPage />} />
            <Route path="/appointments"        element={<AppointmentsPage />} />
            <Route path="/appointments/:id"    element={<AppointmentDetailPage />} />
            <Route path="/feedback/:bookingId" element={<FeedbackPage />} />
            <Route path="/ai-questions"        element={<AIQuestionsPage />} />
            <Route path="/pricing"             element={<PricingPage />} />
            <Route path="/earnings"            element={<EarningsPage />} />
            <Route path="/schedule"            element={<SchedulePage />} />
            <Route path="/candidates"          element={<CandidatesPage />} />
            <Route path="/messages"            element={<MessagesPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}