import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { bookingsApi } from '../../api/bookings'
import { useAuth } from '../../context/AuthContext'
import { format } from 'date-fns'
import { ArrowLeft, Calendar, Clock, Video, User } from 'lucide-react'
import { Link } from 'react-router-dom'

const STATUS_STYLE = {
  pending:   { color: '#fbbf24', label: 'Pending' },
  confirmed: { color: '#34d399', label: 'Confirmed' },
  cancelled: { color: '#f87171', label: 'Cancelled' },
  completed: { color: '#a78bfa', label: 'Completed' },
  no_show:   { color: '#f87171', label: 'No Show' },
}

export default function AppointmentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const { data: booking, isLoading } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingsApi.get(id).then(r => r.data),
  })

  if (isLoading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!booking) return (
    <div style={{ textAlign: 'center', padding: '4rem', color: 'hsl(215,20%,55%)' }}>Booking not found.</div>
  )

  const st = STATUS_STYLE[booking.status] || STATUS_STYLE.pending
  const isNow = new Date(booking.scheduled_at) <= new Date() && booking.status === 'confirmed'
  const other = user?.role === 'candidate'
    ? `${booking.interviewer?.user?.first_name} ${booking.interviewer?.user?.last_name}`
    : `${booking.candidate?.first_name} ${booking.candidate?.last_name}`

  return (
    <div style={{ maxWidth: '560px' }}>
      <button onClick={() => navigate('/appointments')} style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginBottom: '1.5rem', padding: 0,
      }}>
        <ArrowLeft size={16} /> Back to Appointments
      </button>

      <div className="glass" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>
            Session Details
          </h2>
          <span style={{ padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600', color: st.color, background: `${st.color}18` }}>
            {st.label}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1rem' }}>
          <Row icon={<User size={14} />}       label={user?.role === 'candidate' ? 'Interviewer' : 'Candidate'} value={other} />
          <Row icon={<Calendar size={14} />}   label="Date"     value={format(new Date(booking.scheduled_at), 'EEEE, MMMM d, yyyy')} />
          <Row icon={<Clock size={14} />}      label="Time"     value={`${format(new Date(booking.scheduled_at), 'h:mm a')} (${booking.duration} min)`} />
          {booking.topic && <Row icon={<span>📌</span>} label="Topic" value={booking.topic} />}
          {booking.amount && <Row icon={<span>💰</span>} label="Amount" value={`$${booking.amount}`} />}
          {booking.notes && (
            <div>
              <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,45%)', marginBottom: '0.375rem' }}>Notes</p>
              <p style={{ fontSize: '0.875rem', color: 'hsl(213,31%,85%)', lineHeight: 1.6 }}>{booking.notes}</p>
            </div>
          )}
        </div>

        {isNow && booking.stream_call_id && (
          <Link to={`/call/${booking.id}`} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
            background: '#34d399', color: 'white', padding: '0.75rem',
            borderRadius: '0.5rem', fontWeight: '600', textDecoration: 'none', fontSize: '0.9rem',
          }}>
            <Video size={16} /> Join Call Now
          </Link>
        )}
      </div>
    </div>
  )
}

function Row({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
      <span style={{ color: '#a78bfa', marginTop: '1px', flexShrink: 0 }}>{icon}</span>
      <div>
        <p style={{ fontSize: '0.7rem', color: 'hsl(215,20%,45%)', marginBottom: '0.1rem' }}>{label}</p>
        <p style={{ fontSize: '0.875rem', color: 'hsl(213,31%,91%)' }}>{value}</p>
      </div>
    </div>
  )
}
