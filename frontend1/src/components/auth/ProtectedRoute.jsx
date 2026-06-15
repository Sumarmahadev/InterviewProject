import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const { pathname }      = useLocation()

  if (loading) {
    return (
      <div style={{minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',background: 'hsl(222,47%,5%)',
      }}>
        <div style={{width: '32px', height: '32px', borderRadius: '50%',
        border: '2px solid transparent',borderTopColor: 'hsl(248,90%,66%)',animation: 'spin 0.8s linear infinite',}} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    )
  }

  // Not logged in → go to login
  if (!user) return <Navigate to="/login" replace />
  // No role yet AND not already on onboarding → go to onboarding
  if (!user.role && pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }
  // Role already set AND trying to visit onboarding → go to dashboard
  if (user.role && pathname === '/onboarding') {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
