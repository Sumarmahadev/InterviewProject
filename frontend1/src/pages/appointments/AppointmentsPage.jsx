import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingsApi } from '../../api/bookings'
import { useAuth } from '../../context/AuthContext'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Calendar, Clock, Video, X, CheckCircle, AlertCircle } from 'lucide-react'

const STATUS_STYLE = {
  pending:   { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  label: 'Pending' },
  confirmed: { color: '#34d399', bg: 'rgba(52,211,153,0.1)',  label: 'Confirmed' },
  cancelled: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: 'Cancelled' },
  completed: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', label: 'Completed' },
  no_show:   { color: '#f87171', bg: 'rgba(248,113,113,0.1)', label: 'No Show' },
}

const TABS = ['all', 'pending', 'confirmed', 'completed', 'cancelled']

export default function AppointmentsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('all')
  const queryClient = useQueryClient()

  const params = activeTab !== 'all' ? { status: activeTab } : {}

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', params],
    queryFn: () => bookingsApi.list(params).then(r => r.data),
  })

  const cancelMutation = useMutation({
    mutationFn: (id) => bookingsApi.cancel(id),
    onSuccess: () => {
      toast.success('Booking cancelled.')
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    },
    onError: () => toast.error('Failed to cancel booking.'),
  })

  const confirmMutation = useMutation({
    mutationFn: (id) => bookingsApi.updateStatus(id, 'confirmed'),
    onSuccess: () => {
      toast.success('Booking confirmed!')
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    },
    onError: () => toast.error('Failed to confirm booking.'),
  })

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>Appointments</h2>
        <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Manage your interview sessions
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.375rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '0.375rem 0.875rem', borderRadius: '9999px', fontSize: '0.8rem',
            border: '1px solid',
            borderColor: activeTab === tab ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)',
            background:  activeTab === tab ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
            color:       activeTab === tab ? 'hsl(248,90%,75%)' : 'hsl(215,20%,55%)',
            cursor: 'pointer', textTransform: 'capitalize',
          }}>{tab}</button>
        ))}
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'hsl(215,20%,55%)' }}>
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" style={{ margin: '0 auto 1rem' }} />
          Loading...
        </div>
      ) : bookings.length === 0 ? (
        <div className="glass" style={{ padding: '4rem', textAlign: 'center' }}>
          <Calendar size={32} style={{ color: 'hsl(215,20%,35%)', margin: '0 auto 1rem' }} />
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.5rem' }}>No appointments yet</p>
          <p style={{ fontSize: '0.875rem', color: 'hsl(215,20%,55%)', marginBottom: '1.5rem' }}>
            {user?.role === 'candidate' ? 'Book a session with an expert interviewer' : 'Appointments will appear here once candidates book you'}
          </p>
          {user?.role === 'candidate' && (
            <Link to="/interviewers" style={{ background: 'hsl(248,90%,66%)', color: 'white', padding: '0.5rem 1.25rem', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600' }}>
              Find Interviewers
            </Link>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {bookings.map(booking => (
            <BookingCard
              key={booking.id}
              booking={booking}
              userRole={user?.role}
              onCancel={() => cancelMutation.mutate(booking.id)}
              onConfirm={() => confirmMutation.mutate(booking.id)}
              cancelling={cancelMutation.isPending}
              confirming={confirmMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function BookingCard({ booking, userRole, onCancel, onConfirm, cancelling, confirming }) {
  const { interviewer, candidate, scheduled_at, duration, status, topic, stream_call_id } = booking
  const st     = STATUS_STYLE[status] || STATUS_STYLE.pending
  const sessionTime = new Date(scheduled_at).getTime()
  const now       = Date.now()
  const isNow     = sessionTime <= now + 15 * 60 * 1000 && sessionTime >= now - 2 * 60 * 60 * 1000 && ['pending','confirmed'].includes(status)
  const other  = userRole === 'candidate' ? interviewer?.user : candidate

  return (
    <div className="glass" style={{ padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
      {/* Date block */}
      <div style={{ textAlign: 'center', minWidth: '52px', flexShrink: 0 }}>
        <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#a78bfa', lineHeight: 1 }}>
          {format(new Date(scheduled_at), 'd')}
        </p>
        <p style={{ fontSize: '0.7rem', color: 'hsl(215,20%,55%)', textTransform: 'uppercase' }}>
          {format(new Date(scheduled_at), 'MMM')}
        </p>
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.375rem', flexWrap: 'wrap' }}>
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', fontSize: '0.9rem' }}>
            {userRole === 'candidate'
              ? `${interviewer?.user?.first_name} ${interviewer?.user?.last_name}`
              : `${candidate?.first_name} ${candidate?.last_name}`}
          </p>
          <span style={{ padding: '0.15rem 0.6rem', borderRadius: '9999px', fontSize: '0.7rem', fontWeight: '500', background: st.bg, color: st.color }}>
            {st.label}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>
            <Clock size={12} /> {format(new Date(scheduled_at), 'h:mm a')} · {duration}min
          </span>
          {topic && (
            <span style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>📌 {topic}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
        {isNow && stream_call_id && (
          <Link to={`/call/${booking.id}`} style={{
            display: 'flex', alignItems: 'center', gap: '0.375rem',
            background: '#34d399', color: 'white', padding: '0.4rem 0.875rem',
            borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: '600', textDecoration: 'none',
          }}>
            <Video size={13} /> Join
          </Link>
        )}
        {status === 'pending' && userRole === 'interviewer' && (
          <button onClick={onConfirm} disabled={confirming} style={{
            display: 'flex', alignItems: 'center', gap: '0.375rem',
            background: 'rgba(52,211,153,0.15)', color: '#34d399',
            border: '1px solid rgba(52,211,153,0.3)',
            padding: '0.4rem 0.875rem', borderRadius: '0.5rem',
            fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer',
          }}>
            <CheckCircle size={13} /> Confirm
          </button>
        )}
        {['pending', 'confirmed'].includes(status) && (
          <button onClick={onCancel} disabled={cancelling} style={{
            display: 'flex', alignItems: 'center', gap: '0.375rem',
            background: 'rgba(248,113,113,0.08)', color: '#f87171',
            border: '1px solid rgba(248,113,113,0.2)',
            padding: '0.4rem 0.875rem', borderRadius: '0.5rem',
            fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer',
          }}>
            <X size={13} /> Cancel
          </button>
        )}
        <Link to={`/appointments/${booking.id}`} style={{
          padding: '0.4rem 0.75rem', borderRadius: '0.5rem',
          border: '1px solid rgba(255,255,255,0.1)',
          color: 'hsl(215,20%,55%)', fontSize: '0.8rem', textDecoration: 'none',
        }}>
          Details
        </Link>
      </div>
    </div>
  )
}