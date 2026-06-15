import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from '../../api/bookings'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { CheckCircle, X, MessageSquare, Video } from 'lucide-react'

const TABS = ['all', 'pending', 'confirmed', 'completed', 'cancelled']

const STATUS_STYLE = {
  pending:   { color: '#fbbf24', label: 'Pending'   },
  confirmed: { color: '#34d399', label: 'Confirmed' },
  completed: { color: '#a78bfa', label: 'Completed' },
  cancelled: { color: '#f87171', label: 'Cancelled' },
  no_show:   { color: '#f87171', label: 'No Show'   },
}


function isSessionActive(scheduled_at) {
  const t   = new Date(scheduled_at).getTime()
  const now = Date.now()
  return t <= now + 15 * 60 * 1000 && t >= now - 2 * 60 * 60 * 1000
}

export default function CandidatesPage() {
  const [tab, setTab] = useState('all')
  const qc = useQueryClient()

  const params = tab !== 'all' ? { status: tab } : {}
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', params],
    queryFn:  () => bookingsApi.list(params).then(r => r.data),
  })

  const confirmMutation = useMutation({
    mutationFn: (id) => bookingsApi.updateStatus(id, 'confirmed'),
    onSuccess: () => { toast.success('Booking confirmed!'); qc.invalidateQueries({ queryKey: ['bookings'] }) },
  })
  const completeMutation = useMutation({
    mutationFn: (id) => bookingsApi.updateStatus(id, 'completed'),
    onSuccess: () => { toast.success('Marked as completed.'); qc.invalidateQueries({ queryKey: ['bookings'] }) },
  })
  const cancelMutation = useMutation({
    mutationFn: (id) => bookingsApi.cancel(id),
    onSuccess: () => { toast.success('Booking cancelled.'); qc.invalidateQueries({ queryKey: ['bookings'] }) },
  })

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>Candidates</h2>
        <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Manage all your candidate bookings</p>
      </div>

      <div style={{ display: 'flex', gap: '0.375rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '0.375rem 0.875rem', borderRadius: '9999px', fontSize: '0.8rem',
            border: '1px solid',
            borderColor: tab === t ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)',
            background:  tab === t ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
            color:       tab === t ? 'hsl(248,90%,75%)' : 'hsl(215,20%,55%)',
            cursor: 'pointer', textTransform: 'capitalize',
          }}>{t}</button>
        ))}
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'hsl(215,20%,55%)' }}>Loading...</div>
      ) : bookings.length === 0 ? (
        <div className="glass" style={{ padding: '4rem', textAlign: 'center' }}>
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.5rem' }}>No bookings found</p>
          <p style={{ fontSize: '0.875rem', color: 'hsl(215,20%,55%)' }}>Bookings will appear here once candidates book you</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {bookings.map(b => {
            const st = STATUS_STYLE[b.status] || STATUS_STYLE.pending
            return (
              <div key={b.id} className="glass" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {/* Avatar */}
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0, background: 'hsl(248,90%,66%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', color: 'white', fontSize: '0.875rem' }}>
                  {b.candidate?.first_name?.[0]}{b.candidate?.last_name?.[0]}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                    <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', fontSize: '0.9rem' }}>
                      {b.candidate?.first_name} {b.candidate?.last_name}
                    </p>
                    <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.5rem', borderRadius: '9999px', color: st.color, background: `${st.color}18`, fontWeight: '500' }}>
                      {st.label}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,50%)', marginTop: '0.2rem' }}>
                    {format(new Date(b.scheduled_at), 'EEE, MMM d · h:mm a')} · {b.duration}min
                    {b.topic && ` · ${b.topic}`}
                  </p>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {isSessionActive(b.scheduled_at) && ['pending','confirmed'].includes(b.status) && b.stream_call_id && (
                    <Link to={`/call/${b.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.375rem 0.875rem', borderRadius: '0.5rem', background: '#34d399', color: 'white', textDecoration: 'none', fontSize: '0.8rem', fontWeight: '700', boxShadow: '0 0 12px rgba(52,211,153,0.3)' }}>
                      <Video size={14} /> Join Now
                    </Link>
                  )}
                  {b.status === 'pending' && (
                    <button onClick={() => confirmMutation.mutate(b.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.375rem 0.75rem', borderRadius: '0.5rem', border: '1px solid rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.1)', color: '#34d399', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '500' }}>
                      <CheckCircle size={13} /> Confirm
                    </button>
                  )}
                  {b.status === 'confirmed' && (
                    <button onClick={() => completeMutation.mutate(b.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.375rem 0.75rem', borderRadius: '0.5rem', border: '1px solid rgba(167,139,250,0.3)', background: 'rgba(167,139,250,0.1)', color: '#a78bfa', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '500' }}>
                      <CheckCircle size={13} /> Complete
                    </button>
                  )}
                  {b.status === 'completed' && (
                    <Link to={`/feedback/${b.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.375rem 0.75rem', borderRadius: '0.5rem', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.1)', color: '#fbbf24', textDecoration: 'none', fontSize: '0.78rem', fontWeight: '500' }}>
                      <MessageSquare size={13} /> Feedback
                    </Link>
                  )}
                  {['pending', 'confirmed'].includes(b.status) && (
                    <button onClick={() => cancelMutation.mutate(b.id)} style={{ padding: '0.375rem 0.625rem', borderRadius: '0.5rem', border: '1px solid rgba(248,113,113,0.2)', background: 'rgba(248,113,113,0.08)', color: '#f87171', cursor: 'pointer', fontSize: '0.78rem' }}>
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}