import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { sessionApi } from '../../api/bookings'
import { Link } from 'react-router-dom'
import { Zap, Crown, AlertCircle } from 'lucide-react'

export default function SessionStatusBanner() {
  const { user } = useAuth()

  const { data: status } = useQuery({
    queryKey: ['session-status'],
    queryFn:  () => sessionApi.status().then(r => r.data),
    enabled:  user?.role === 'candidate',
  })

  if (!status || user?.role !== 'candidate') return null

  const { free_remaining, free_limit, sessions_used, is_subscribed, needs_upgrade } = status

  // Subscribed — show small green badge
  if (is_subscribed) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.625rem',
        padding: '0.75rem 1.25rem', borderRadius: '0.75rem', marginBottom: '1.25rem',
        background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.2)',
      }}>
        <Crown size={16} style={{ color: '#34d399', flexShrink: 0 }} />
        <p style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: '500' }}>
          Pro Plan — Unlimited sessions
        </p>
      </div>
    )
  }

  // Free tier exhausted — show upgrade prompt
  if (needs_upgrade) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '1rem 1.25rem', borderRadius: '0.75rem', marginBottom: '1.25rem',
        background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.25)',
        flexWrap: 'wrap', gap: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <AlertCircle size={18} style={{ color: '#f87171', flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>
              You've used all {free_limit} free sessions
            </p>
            <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)', marginTop: '0.15rem' }}>
              Subscribe to keep practicing with expert interviewers
            </p>
          </div>
        </div>
        <Link to="/pricing" style={{
          background: 'hsl(248,90%,66%)', color: 'white',
          padding: '0.5rem 1.25rem', borderRadius: '0.5rem',
          fontSize: '0.8rem', fontWeight: '600', textDecoration: 'none', whiteSpace: 'nowrap',
        }}>
          Upgrade to Pro →
        </Link>
      </div>
    )
  }

  // Still on free tier — show progress bar
  const pct = Math.round((sessions_used / free_limit) * 100)
  const remaining = free_remaining

  return (
    <div style={{
      padding: '1rem 1.25rem', borderRadius: '0.75rem', marginBottom: '1.25rem',
      background: 'rgba(139,92,246,0.07)', border: '1px solid rgba(139,92,246,0.2)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.625rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Zap size={15} style={{ color: '#a78bfa' }} />
          <p style={{ fontSize: '0.8rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>
            Free Sessions
          </p>
        </div>
        <p style={{ fontSize: '0.8rem', color: '#a78bfa', fontWeight: '600' }}>
          {remaining} of {free_limit} remaining
        </p>
      </div>

      {/* Progress bar */}
      <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: '9999px',
          width: `${pct}%`,
          background: pct >= 80
            ? 'linear-gradient(to right, #f87171, #fb923c)'
            : 'linear-gradient(to right, #a78bfa, #67e8f9)',
          transition: 'width 0.4s ease',
        }} />
      </div>

      {remaining <= 2 && remaining > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
          <p style={{ fontSize: '0.72rem', color: '#fbbf24' }}>
            Only {remaining} free session{remaining === 1 ? '' : 's'} left!
          </p>
          <Link to="/pricing" style={{ fontSize: '0.72rem', color: '#a78bfa', textDecoration: 'none', fontWeight: '600' }}>
            View Pro Plan →
          </Link>
        </div>
      )}
    </div>
  )
}
