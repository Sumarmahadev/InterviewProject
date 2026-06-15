import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useActiveCall } from '../../hooks/useActiveCall'
import { Video, X, Bell } from 'lucide-react'
import { format } from 'date-fns'

export default function CallNotification() {
  const { user }    = useAuth()
  const navigate    = useNavigate()
  const activeCall  = useActiveCall()
  const [dismissed, setDismissed] = useState(null)
  const [visible,   setVisible]   = useState(false)

  useEffect(() => {
    if (activeCall && activeCall.id !== dismissed) {
      setVisible(true)
    } else {
      setVisible(false)
    }
  }, [activeCall, dismissed])

  if (!visible || !activeCall) return null

  const now     = Date.now()
  const t       = new Date(activeCall.scheduled_at).getTime()
  const diffMin = Math.round((t - now) / 60000)

  const otherName = user?.role === 'candidate'
    ? `${activeCall.interviewer?.user?.first_name || ''} ${activeCall.interviewer?.user?.last_name || ''}`.trim()
    : `${activeCall.candidate?.first_name || ''} ${activeCall.candidate?.last_name || ''}`.trim()

  const timeLabel = diffMin <= 0
    ? 'Starting now!'
    : diffMin === 1
      ? 'Starts in 1 minute'
      : `Starts in ${diffMin} minutes`

  return (
    <div style={{
      position: 'fixed',
      bottom: '1.5rem',
      right: '1.5rem',
      zIndex: 9999,
      width: '340px',
      background: 'hsl(222,47%,10%)',
      border: '1px solid rgba(52,211,153,0.4)',
      borderRadius: '1rem',
      boxShadow: '0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(52,211,153,0.15)',
      overflow: 'hidden',
      animation: 'slideUp 0.3s ease',
    }}>

      {/* Green top bar */}
      <div style={{ height: '3px', background: 'linear-gradient(to right, #34d399, #6ee7b7)', width: '100%' }} />

      <div style={{ padding: '1rem 1.25rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(52,211,153,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={14} style={{ color: '#34d399' }} />
            </div>
            <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Interview {diffMin <= 0 ? 'Live' : 'Soon'}
            </span>
          </div>
          <button onClick={() => { setDismissed(activeCall.id); setVisible(false) }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(215,20%,45%)', padding: '2px', lineHeight: 0 }}>
            <X size={16} />
          </button>
        </div>

        {/* Info */}
        <div style={{ marginBottom: '1rem' }}>
          <p style={{ fontSize: '0.9rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.25rem' }}>
            {user?.role === 'interviewer' ? '👤 ' : '🎯 '}{otherName || 'Your session'}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'hsl(215,20%,55%)' }}>
            {activeCall.topic || 'Interview Session'} · {activeCall.duration}min
          </p>
          <p style={{ fontSize: '0.8rem', color: diffMin <= 1 ? '#f87171' : '#fbbf24', marginTop: '0.25rem', fontWeight: '600' }}>
            ⏰ {timeLabel}
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.625rem' }}>
          <button
            onClick={() => navigate(`/call/${activeCall.id}`)}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: '#34d399', color: 'white', border: 'none', borderRadius: '0.625rem', padding: '0.625rem', fontSize: '0.875rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#2dd4aa'}
            onMouseLeave={e => e.currentTarget.style.background = '#34d399'}
          >
            <Video size={16} /> Join Interview
          </button>
          <button
            onClick={() => { setDismissed(activeCall.id); setVisible(false) }}
            style={{ padding: '0.625rem 0.875rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.625rem', color: 'hsl(215,20%,55%)', cursor: 'pointer', fontSize: '0.8rem' }}
          >
            Later
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  )
}