import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { paymentsApi, bookingsApi } from '../../api/bookings'
import { subscriptionsApi } from '../../api/interviewers'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import SessionStatusBanner from "../../components/ui/SessionStatusBanner"
import { Calendar, Users, Clock, TrendingUp, Star, ArrowRight, CreditCard, CheckCircle, Video, Bell } from 'lucide-react'

const STATUS_STYLE = {
  pending:{ color: '#fbbf24', label: 'Pending'   },
  confirmed:{ color: '#34d399', label: 'Confirmed' },
  completed:{ color: '#a78bfa', label: 'Completed' },
  cancelled:{ color: '#f87171', label: 'Cancelled' },
}

function BookingRow({ booking, role }) {
  const st   = STATUS_STYLE[booking.status] || STATUS_STYLE.pending
  const name = role === 'candidate'
    ? `${booking.interviewer?.user?.first_name} ${booking.interviewer?.user?.last_name}`
    : `${booking.candidate?.first_name} ${booking.candidate?.last_name}`
  return (
    <Link to={`/appointments/${booking.id}`}
      style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.625rem 0.75rem', borderRadius:'0.5rem', background:'rgba(255,255,255,0.03)', textDecoration:'none' }}
      onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.06)'}
      onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.03)'}>
      <div>
        <p style={{ fontSize:'0.8rem', fontWeight:'500', color:'hsl(213,31%,91%)' }}>{name}</p>
        <p style={{ fontSize:'0.7rem', color:'hsl(215,20%,50%)', marginTop:'0.1rem' }}>
          {format(new Date(booking.scheduled_at), 'MMM d, h:mm a')}
        </p>
      </div>
      <span style={{ fontSize:'0.7rem', padding:'0.15rem 0.6rem', borderRadius:'9999px', color:st.color, background:`${st.color}18`, fontWeight:'500' }}>
        {st.label}
      </span>
    </Link>
  )
}

function UpcomingCallBanner({ bookings = [] }) {
  const now = new Date()
  const upcoming = bookings.find(b => {
    const t = new Date(b.scheduled_at)
    const diffMins = (t - now) / 60000
    return diffMins >= -120 && diffMins <= 15 && ['pending','confirmed'].includes(b.status)
  })
  if (!upcoming) return null

  const mins = Math.round((new Date(upcoming.scheduled_at) - now) / 60000)
  const label = mins <= 0 ? 'Starting now!' : mins <= 5 ? `Starts in ${mins} min` : `Starts in ${mins} mins`
  const otherName = upcoming.candidate
    ? `${upcoming.candidate.first_name} ${upcoming.candidate.last_name}`
    : upcoming.interviewer?.user
      ? `${upcoming.interviewer.user.first_name} ${upcoming.interviewer.user.last_name}`
      : 'Session'

  return (
    <div style={{ padding: '1rem 1.25rem', borderRadius: '0.75rem', marginBottom: '1.25rem', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(52,211,153,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Bell size={16} style={{ color: '#34d399' }} />
        </div>
        <div>
          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>
            📅 {label} — {otherName}
          </p>
          <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)', marginTop: '0.1rem' }}>
            {upcoming.topic || 'Interview Session'} · {upcoming.duration}min
          </p>
        </div>
      </div>
      <Link to={`/call/${upcoming.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#34d399', color: 'white', padding: '0.5rem 1.25rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '700', textDecoration: 'none', whiteSpace: 'nowrap' }}>
        <Video size={14} /> Join Now
      </Link>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const isCandidate = user?.role === 'candidate'

  const { data: subscription } = useQuery({
    queryKey: ['subscription'],
    queryFn:  () => subscriptionsApi.get().then(r => r.data),
    enabled:  isCandidate,
  })
  const { data: dash } = useQuery({
    queryKey: ['interviewer-dashboard'],
    queryFn:  () => paymentsApi.dashboard().then(r => r.data),
    enabled:  !isCandidate,
  })
  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', {}],
    queryFn:  () => bookingsApi.list({}).then(r => r.data),
    enabled:  isCandidate,
  })

  if (isCandidate) {
    const completed = bookings.filter(b => b.status === 'completed').length
    const upcoming  = bookings.filter(b => ['pending','confirmed'].includes(b.status))
    const stats = [
      { label:'Sessions Booked', value:bookings.length, icon:Calendar,    color:'#a78bfa' },
      { label:'Completed',       value:completed,        icon:CheckCircle, color:'#34d399' },
      { label:'Upcoming',        value:upcoming.length,  icon:Clock,       color:'#fbbf24' },
      { label:'Avg Rating',      value:'—',              icon:Star,        color:'#f472b6' },
    ]
    return (
      <div>
        <div style={{ marginBottom:'1.5rem' }}>
          <h2 style={{ fontSize:'1.5rem', fontWeight:'700', color:'hsl(213,31%,91%)' }}>
            Welcome back, <span className="gradient-text">{user?.first_name}!</span>
          </h2>
          <p style={{ color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginTop:'0.25rem' }}>Ready to ace your next interview?</p>
        </div>
        <UpcomingCallBanner bookings={bookings} />
        <SessionStatusBanner />
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:'1rem', marginBottom:'1.5rem' }}>
          {stats.map(({ label, value, icon:Icon, color }) => (
            <div key={label} className="glass" style={{ padding:'1.25rem' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.75rem' }}>
                <p style={{ fontSize:'0.78rem', color:'hsl(215,20%,55%)' }}>{label}</p>
                <Icon size={15} style={{ color }} />
              </div>
              <p style={{ fontSize:'1.75rem', fontWeight:'700', color:'hsl(213,31%,91%)' }}>{value}</p>
            </div>
          ))}
        </div>
        {upcoming.length > 0 && (
          <div className="glass" style={{ padding:'1.25rem', marginBottom:'1rem' }}>
            <h3 style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)', marginBottom:'1rem' }}>Upcoming Sessions</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
              {upcoming.slice(0,3).map(b => <BookingRow key={b.id} booking={b} role="candidate" />)}
            </div>
          </div>
        )}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:'1rem' }}>
          <div className="glass" style={{ padding:'1.5rem' }}>
            <h3 style={{ fontWeight:'600', marginBottom:'0.5rem', color:'hsl(213,31%,91%)' }}>🎯 Book a Mock Interview</h3>
            <p style={{ fontSize:'0.875rem', color:'hsl(215,20%,55%)', marginBottom:'1rem' }}>Practice with professionals from top tech companies.</p>
            <Link to="/interviewers" style={{ display:'inline-flex', alignItems:'center', gap:'0.5rem', background:'hsl(248,90%,66%)', color:'white', padding:'0.5rem 1rem', borderRadius:'0.5rem', fontSize:'0.875rem', fontWeight:'600', textDecoration:'none' }}>
              Find Interviewers <ArrowRight size={14} />
            </Link>
          </div>
          <div className="glass" style={{ padding:'1.5rem' }}>
            <h3 style={{ fontWeight:'600', marginBottom:'0.5rem', color:'hsl(213,31%,91%)' }}>💡 Practice Questions</h3>
            <p style={{ fontSize:'0.875rem', color:'hsl(215,20%,55%)', marginBottom:'1rem' }}>Generate AI-powered questions for any topic.</p>
            <Link to="/ai-questions" style={{ display:'inline-flex', alignItems:'center', gap:'0.5rem', color:'hsl(248,90%,75%)', fontSize:'0.875rem', fontWeight:'500', textDecoration:'none' }}>
              Generate Questions <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Interviewer
  const s = dash?.stats
  const cards = [
    { label:'Total Sessions',   value:s?.total_sessions||0,                                 icon:Calendar,   color:'#a78bfa' },
    { label:'This Month',       value:s?.this_month||0,                                     icon:Clock,      color:'#34d399' },
    { label:'Pending Bookings', value:s?.pending_bookings||0,                               icon:Users,      color:'#fbbf24' },
    { label:'Avg Rating',       value:s?.avg_rating ? `${Number(s.avg_rating).toFixed(1)}★`:'—', icon:Star, color:'#f472b6' },
    { label:'Total Earned',     value:`$${(s?.total_earned||0).toFixed(2)}`,                icon:TrendingUp, color:'#34d399' },
    { label:'Available',        value:`$${(s?.available||0).toFixed(2)}`,                   icon:TrendingUp, color:'#a78bfa' },
  ]
  return (
    <div>
      <div style={{ marginBottom:'1.5rem' }}>
        <h2 style={{ fontSize:'1.5rem', fontWeight:'700', color:'hsl(213,31%,91%)' }}>
          Welcome back, <span className="gradient-text">{user?.first_name}!</span>
        </h2>
        <p style={{ color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginTop:'0.25rem' }}>Here's your performance overview</p>
      </div>
      <UpcomingCallBanner bookings={[...(dash?.upcoming||[]), ...(dash?.recent||[])]} />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:'1rem', marginBottom:'1.5rem' }}>
        {cards.map(({ label, value, icon:Icon, color }) => (
          <div key={label} className="glass" style={{ padding:'1.25rem' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.75rem' }}>
              <p style={{ fontSize:'0.75rem', color:'hsl(215,20%,55%)' }}>{label}</p>
              <Icon size={15} style={{ color }} />
            </div>
            <p style={{ fontSize:'1.5rem', fontWeight:'700', color:'hsl(213,31%,91%)' }}>{value}</p>
          </div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
        <div className="glass" style={{ padding:'1.25rem' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.875rem' }}>
            <h3 style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)' }}>Upcoming Sessions</h3>
            <Link to="/schedule" style={{ fontSize:'0.75rem', color:'#a78bfa', textDecoration:'none' }}>View all</Link>
          </div>
          {!dash?.upcoming?.length
            ? <p style={{ fontSize:'0.8rem', color:'hsl(215,20%,45%)', textAlign:'center', padding:'1.5rem 0' }}>No upcoming sessions</p>
            : <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>{dash.upcoming.map(b => <BookingRow key={b.id} booking={b} role="interviewer" />)}</div>
          }
        </div>
        <div className="glass" style={{ padding:'1.25rem' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.875rem' }}>
            <h3 style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)' }}>Recent Sessions</h3>
            <Link to="/candidates" style={{ fontSize:'0.75rem', color:'#a78bfa', textDecoration:'none' }}>View all</Link>
          </div>
          {!dash?.recent?.length
            ? <p style={{ fontSize:'0.8rem', color:'hsl(215,20%,45%)', textAlign:'center', padding:'1.5rem 0' }}>No sessions yet</p>
            : <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>{dash.recent.map(b => <BookingRow key={b.id} booking={b} role="interviewer" />)}</div>
          }
        </div>
      </div>
    </div>
  )
}