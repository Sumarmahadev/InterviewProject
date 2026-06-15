import { useState } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { interviewersApi } from '../../api/interviewers'
import { bookingsApi, sessionApi } from '../../api/bookings'
import toast from 'react-hot-toast'
import { ArrowLeft, Clock, Calendar, AlertCircle, Crown, Zap } from 'lucide-react'

const TOPICS = [
  'Data Structures & Algorithms', 'System Design', 'Frontend Development',
  'Backend Development', 'Behavioral Interview', 'Full Stack',
  'DevOps & Cloud', 'Machine Learning', 'Other',
]

const DURATIONS = [
  { value: 30, label: '30 min' },
  { value: 60, label: '60 min' },
  { value: 90, label: '90 min' },
]

export default function BookingPage() {
  const { interviewerId } = useParams()
  const navigate           = useNavigate()
  const [searchParams]     = useSearchParams()

  const [duration,     setDuration]     = useState(Number(searchParams.get('duration') || 60))
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [topic,        setTopic]        = useState('')
  const [notes,        setNotes]        = useState('')

  const { data: interviewer } = useQuery({
    queryKey: ['interviewer', interviewerId],
    queryFn:  () => interviewersApi.get(interviewerId).then(r => r.data),
  })

  const { data: slots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ['slots', interviewerId],
    queryFn:  () => interviewersApi.getSlots(interviewerId).then(r => r.data),
  })

  const { data: sessionStatus } = useQuery({
    queryKey: ['session-status'],
    queryFn:  () => sessionApi.status().then(r => r.data),
  })

  const mutation = useMutation({
    mutationFn: (data) => bookingsApi.create(data).then(r => r.data),
    onSuccess: (booking) => {
      const msg = booking.is_free_session
        ? `Session booked! ${booking.free_remaining} free session${booking.free_remaining === 1 ? '' : 's'} remaining.`
        : 'Session booked!'
      toast.success(msg)
      navigate(`/appointments/${booking.id}`)
    },
    onError: (err) => {
      if (err.response?.status === 402) {
        toast.error('You need a Pro subscription to book more sessions.')
        navigate('/pricing')
      } else {
        toast.error(err.response?.data?.detail || 'Booking failed.')
      }
    },
  })

  const handleConfirm = () => {
    if (!selectedSlot || !topic) { toast.error('Select a time slot and topic.'); return }
    mutation.mutate({
      interviewer_id: interviewerId,
      scheduled_at:   selectedSlot.datetime,
      duration,
      topic,
      notes,
    })
  }

  const price     = interviewer ? (interviewer.hourly_rate * duration / 60).toFixed(2) : '—'
  const initials  = interviewer ? `${interviewer.user.first_name[0]}${interviewer.user.last_name[0]}`.toUpperCase() : '?'
  const needsPro  = sessionStatus?.needs_upgrade
  const remaining = sessionStatus?.free_remaining ?? null

  // Group slots by date
  const slotsByDate = slots.reduce((acc, s) => {
    acc[s.date] = acc[s.date] || { label: s.day_label, slots: [] }
    acc[s.date].slots.push(s)
    return acc
  }, {})
  const dates = Object.entries(slotsByDate)

  return (
    <div style={{ maxWidth: '680px' }}>
      <button onClick={() => navigate(-1)} style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'none', border:'none', cursor:'pointer', color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginBottom:'1.5rem', padding:0 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <h2 style={{ fontSize:'1.25rem', fontWeight:'700', color:'hsl(213,31%,91%)', marginBottom:'1.25rem' }}>Book a Session</h2>

      {/* Access banner */}
      {needsPro ? (
        <div style={{ padding:'1.25rem', borderRadius:'0.75rem', marginBottom:'1.25rem', background:'rgba(248,113,113,0.07)', border:'1px solid rgba(248,113,113,0.25)', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'0.75rem' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.625rem' }}>
            <AlertCircle size={18} style={{ color:'#f87171', flexShrink:0 }} />
            <div>
              <p style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)' }}>Free sessions used up</p>
              <p style={{ fontSize:'0.75rem', color:'hsl(215,20%,55%)', marginTop:'0.1rem' }}>Subscribe to Pro to book unlimited sessions</p>
            </div>
          </div>
          <Link to="/pricing" style={{ background:'hsl(248,90%,66%)', color:'white', padding:'0.5rem 1.25rem', borderRadius:'0.5rem', fontSize:'0.8rem', fontWeight:'600', textDecoration:'none' }}>
            <Crown size={13} style={{ display:'inline', marginRight:'5px' }} />Upgrade to Pro
          </Link>
        </div>
      ) : remaining !== null && (
        <div style={{ padding:'0.75rem 1.25rem', borderRadius:'0.75rem', marginBottom:'1.25rem', background:'rgba(139,92,246,0.07)', border:'1px solid rgba(139,92,246,0.2)', display:'flex', alignItems:'center', gap:'0.625rem' }}>
          <Zap size={15} style={{ color:'#a78bfa', flexShrink:0 }} />
          <p style={{ fontSize:'0.8rem', color:'hsl(213,31%,91%)' }}>
            <span style={{ color:'#a78bfa', fontWeight:'600' }}>{remaining} free session{remaining===1?'':'s'}</span> remaining — book now before they run out
          </p>
        </div>
      )}

      {/* Interviewer summary */}
      {interviewer && (
        <div className="glass" style={{ padding:'1rem 1.25rem', marginBottom:'1.25rem', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
            <div style={{ width:'42px', height:'42px', borderRadius:'50%', background:'hsl(248,90%,66%)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'700', color:'white', fontSize:'0.875rem' }}>{initials}</div>
            <div>
              <p style={{ fontWeight:'600', color:'hsl(213,31%,91%)', fontSize:'0.875rem' }}>{interviewer.user.first_name} {interviewer.user.last_name}</p>
              <p style={{ fontSize:'0.75rem', color:'hsl(215,20%,55%)' }}>{interviewer.position}{interviewer.company ? ` @ ${interviewer.company}` : ''}</p>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <p style={{ fontWeight:'700', color:'#a78bfa' }}>${price}</p>
            <p style={{ fontSize:'0.72rem', color:'hsl(215,20%,55%)' }}>{duration} min</p>
          </div>
        </div>
      )}

      {/* Duration */}
      <div className="glass" style={{ padding:'1.25rem', marginBottom:'1.25rem' }}>
        <p style={{ fontSize:'0.8rem', fontWeight:'600', color:'hsl(213,31%,91%)', marginBottom:'0.75rem' }}>Session Duration</p>
        <div style={{ display:'flex', gap:'0.625rem' }}>
          {DURATIONS.map(d => (
            <button key={d.value} onClick={() => setDuration(d.value)} style={{ flex:1, padding:'0.625rem', borderRadius:'0.5rem', fontSize:'0.875rem', cursor:'pointer', border:'1px solid', fontWeight: duration===d.value?'600':'400', borderColor: duration===d.value?'hsl(248,90%,66%)':'rgba(255,255,255,0.1)', background: duration===d.value?'rgba(139,92,246,0.15)':'rgba(255,255,255,0.03)', color: duration===d.value?'#a78bfa':'hsl(215,20%,65%)' }}>
              {d.label}
              {interviewer && <span style={{ display:'block', fontSize:'0.72rem', marginTop:'0.2rem', color: duration===d.value?'#a78bfa':'hsl(215,20%,45%)' }}>${(interviewer.hourly_rate * d.value / 60).toFixed(0)}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Slots */}
      <div className="glass" style={{ padding:'1.25rem', marginBottom:'1.25rem' }}>
        <p style={{ fontSize:'0.8rem', fontWeight:'600', color:'hsl(213,31%,91%)', marginBottom:'0.875rem', display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <Calendar size={14} /> Available Slots
        </p>
        {loadingSlots ? (
          <p style={{ color:'hsl(215,20%,45%)', fontSize:'0.8rem', textAlign:'center', padding:'1.5rem 0' }}>Loading availability...</p>
        ) : dates.length === 0 ? (
          <div style={{ textAlign:'center', padding:'2rem 0' }}>
            <AlertCircle size={24} style={{ color:'#fbbf24', margin:'0 auto 0.75rem', display:'block' }} />
            <p style={{ color:'hsl(213,31%,91%)', fontWeight:'500', marginBottom:'0.375rem' }}>No available slots</p>
            <p style={{ color:'hsl(215,20%,45%)', fontSize:'0.8rem' }}>This interviewer hasn't set their availability yet.</p>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {dates.map(([date, { label, slots: daySlots }]) => (
              <div key={date}>
                <p style={{ fontSize:'0.78rem', fontWeight:'600', color:'hsl(215,20%,55%)', marginBottom:'0.5rem' }}>{label}</p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'0.5rem' }}>
                  {daySlots.map(s => {
                    const isSel = selectedSlot?.datetime === s.datetime
                    return (
                      <button key={s.datetime} onClick={() => setSelectedSlot(s)} style={{ padding:'0.4rem 0.875rem', borderRadius:'0.5rem', fontSize:'0.8rem', cursor:'pointer', border:'1px solid', borderColor: isSel?'hsl(248,90%,66%)':'rgba(255,255,255,0.1)', background: isSel?'hsl(248,90%,66%)':'rgba(255,255,255,0.03)', color: isSel?'white':'hsl(213,31%,85%)', fontWeight: isSel?'600':'400', transition:'all 0.15s' }}>
                        <Clock size={11} style={{ display:'inline', marginRight:'4px', verticalAlign:'middle' }} />
                        {s.time}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Topic + Notes */}
      {selectedSlot && (
        <div className="glass" style={{ padding:'1.25rem', marginBottom:'1.25rem', display:'flex', flexDirection:'column', gap:'0.875rem' }}>
          <div>
            <label style={{ display:'block', fontSize:'0.8rem', fontWeight:'500', color:'hsl(213,31%,91%)', marginBottom:'0.5rem' }}>Topic *</label>
            <select value={topic} onChange={e => setTopic(e.target.value)} className="input-field">
              <option value="">Select a topic...</option>
              {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display:'block', fontSize:'0.8rem', fontWeight:'500', color:'hsl(213,31%,91%)', marginBottom:'0.5rem' }}>Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Anything specific to focus on..." rows={3} className="input-field" style={{ resize:'vertical' }} />
          </div>
        </div>
      )}

      <button onClick={handleConfirm} disabled={!selectedSlot || !topic || mutation.isPending || needsPro} className="btn-primary" style={{ width:'100%' }}>
        {needsPro ? 'Subscribe to Book Sessions'
          : mutation.isPending ? 'Booking...'
          : selectedSlot && topic ? `Confirm — ${selectedSlot.day_label} at ${selectedSlot.time} · $${price}`
          : 'Select a time slot and topic to continue'}
      </button>
    </div>
  )
}
