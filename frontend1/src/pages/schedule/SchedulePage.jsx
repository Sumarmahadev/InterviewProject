import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { interviewersApi } from '../../api/interviewers'
import { bookingsApi } from '../../api/bookings'
import toast from 'react-hot-toast'
import { Plus, Trash2, Clock, Edit2, Save, X } from 'lucide-react'
import { format } from 'date-fns'

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

const EXPERTISE_OPTIONS = [
  { value:'frontend',label:'Frontend' }, { value:'backend',label:'Backend' },
  { value:'fullstack',label:'Full Stack' }, { value:'devops',label:'DevOps' },
  { value:'mobile',label:'Mobile' }, { value:'data_science',label:'Data Science' },
  { value:'machine_learning',label:'ML' }, { value:'system_design',label:'System Design' },
  { value:'dsa',label:'DSA' }, { value:'product',label:'Product' },
]

const STATUS_STYLE = {
  pending:   { color:'#fbbf24', label:'Pending'   },
  confirmed: { color:'#34d399', label:'Confirmed' },
  completed: { color:'#a78bfa', label:'Completed' },
  cancelled: { color:'#f87171', label:'Cancelled' },
}

export default function SchedulePage() {
  const qc = useQueryClient()
  const [showAdd,    setShowAdd]   = useState(false)
  const [showEdit,   setShowEdit]  = useState(false)
  const [slot,       setSlot]      = useState({ day_of_week: 0, start_time: '09:00', end_time: '17:00' })

  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: ['myProfile'],
    queryFn:  () => interviewersApi.myProfile().then(r => r.data).catch(() => null),
  })

  const { data: availability = [] } = useQuery({
    queryKey: ['myAvailability'],
    queryFn:  () => interviewersApi.getAvailability().then(r => r.data).catch(() => []),
  })

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', { status:'confirmed' }],
    queryFn:  () => bookingsApi.list({ status:'confirmed' }).then(r => r.data),
  })

  const addMutation = useMutation({
    mutationFn: () => interviewersApi.addAvailability(slot).then(r => r.data),
    onSuccess: () => {
      toast.success('Slot added!')
      setShowAdd(false)
      setSlot({ day_of_week: 0, start_time: '09:00', end_time: '17:00' })
      qc.invalidateQueries({ queryKey: ['myAvailability'] })
      qc.invalidateQueries({ queryKey: ['myProfile'] })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add slot.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => interviewersApi.deleteAvailability(id),
    onSuccess: () => {
      toast.success('Slot removed.')
      qc.invalidateQueries({ queryKey: ['myAvailability'] })
      qc.invalidateQueries({ queryKey: ['myProfile'] })
    },
    onError: () => toast.error('Failed to remove slot.'),
  })

  const grouped = DAYS.reduce((acc, _, i) => {
    acc[i] = availability.filter(s => s.day_of_week === i)
    return acc
  }, {})

  return (
    <div style={{ maxWidth: '760px' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.5rem' }}>
        <div>
          <h2 style={{ fontSize:'1.5rem', fontWeight:'700', color:'hsl(213,31%,91%)' }}>Schedule</h2>
          <p style={{ color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginTop:'0.25rem' }}>Set your availability and manage bookings</p>
        </div>
        <div style={{ display:'flex', gap:'0.625rem' }}>
          <button onClick={() => setShowEdit(true)} style={{ display:'flex', alignItems:'center', gap:'0.5rem', padding:'0.625rem 1rem', borderRadius:'0.5rem', border:'1px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.05)', color:'hsl(215,20%,65%)', cursor:'pointer', fontSize:'0.875rem' }}>
            <Edit2 size={14} /> Edit Profile
          </button>
          <button onClick={() => setShowAdd(true)} style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'hsl(248,90%,66%)', color:'white', border:'none', borderRadius:'0.5rem', padding:'0.625rem 1rem', fontSize:'0.875rem', fontWeight:'600', cursor:'pointer' }}>
            <Plus size={15} /> Add Time Slot
          </button>
        </div>
      </div>

      {/* Profile summary */}
      {profile && (
        <div className="glass" style={{ padding:'1rem 1.25rem', marginBottom:'1.25rem', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <p style={{ fontWeight:'600', color:'hsl(213,31%,91%)', fontSize:'0.9rem' }}>{profile.position} {profile.company ? `@ ${profile.company}` : ''}</p>
            <p style={{ fontSize:'0.8rem', color:'hsl(215,20%,55%)', marginTop:'0.2rem' }}>${profile.hourly_rate}/hr · {profile.experience} yrs exp</p>
          </div>
          <div style={{ display:'flex', gap:'0.375rem', flexWrap:'wrap', justifyContent:'flex-end' }}>
            {(profile.expertise||[]).slice(0,3).map(e => {
              const opt = EXPERTISE_OPTIONS.find(o => o.value === e)
              return <span key={e} style={{ fontSize:'0.7rem', padding:'0.2rem 0.5rem', borderRadius:'9999px', background:'rgba(139,92,246,0.12)', color:'#a78bfa', border:'1px solid rgba(139,92,246,0.2)' }}>{opt?.label||e}</span>
            })}
          </div>
        </div>
      )}

      {/* Availability grid */}
      <div className="glass" style={{ padding:'1.25rem', marginBottom:'1.5rem' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1rem' }}>
          <h3 style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)' }}>Weekly Availability</h3>
          {availability.length === 0 && (
            <p style={{ fontSize:'0.75rem', color:'#fbbf24' }}>⚠️ No slots set — candidates cannot book you</p>
          )}
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
          {DAYS.map((day, i) => (
            <div key={i} style={{ display:'flex', alignItems:'center', gap:'0.875rem', padding:'0.5rem 0.75rem', borderRadius:'0.5rem', background:'rgba(255,255,255,0.02)' }}>
              <span style={{ width:'80px', fontSize:'0.8rem', fontWeight:'500', flexShrink:0, color: grouped[i].length > 0 ? '#a78bfa' : 'hsl(215,20%,35%)' }}>
                {day}
              </span>
              <div style={{ flex:1, display:'flex', flexWrap:'wrap', gap:'0.375rem' }}>
                {grouped[i].length === 0
                  ? <span style={{ fontSize:'0.75rem', color:'hsl(215,20%,30%)', fontStyle:'italic' }}>Not available</span>
                  : grouped[i].map(s => (
                    <div key={s.id} style={{ display:'flex', alignItems:'center', gap:'0.375rem', padding:'0.25rem 0.625rem', borderRadius:'9999px', background:'rgba(139,92,246,0.12)', border:'1px solid rgba(139,92,246,0.2)' }}>
                      <Clock size={10} style={{ color:'#a78bfa' }} />
                      <span style={{ fontSize:'0.72rem', color:'#a78bfa' }}>{s.start_time} – {s.end_time}</span>
                      <button onClick={() => deleteMutation.mutate(s.id)}
                        style={{ background:'none', border:'none', cursor:'pointer', color:'#f87171', padding:0, lineHeight:0, marginLeft:'2px' }}>
                        <X size={11} />
                      </button>
                    </div>
                  ))
                }
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming bookings */}
      <div className="glass" style={{ padding:'1.25rem' }}>
        <h3 style={{ fontSize:'0.875rem', fontWeight:'600', color:'hsl(213,31%,91%)', marginBottom:'1rem' }}>Confirmed Sessions</h3>
        {bookings.length === 0
          ? <p style={{ fontSize:'0.875rem', color:'hsl(215,20%,45%)', textAlign:'center', padding:'2rem 0' }}>No confirmed sessions yet</p>
          : <div style={{ display:'flex', flexDirection:'column', gap:'0.625rem' }}>
              {bookings.map(b => {
                const st = STATUS_STYLE[b.status] || STATUS_STYLE.confirmed
                return (
                  <div key={b.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.75rem', borderRadius:'0.5rem', background:'rgba(255,255,255,0.03)' }}>
                    <div>
                      <p style={{ fontSize:'0.875rem', fontWeight:'500', color:'hsl(213,31%,91%)' }}>
                        {b.candidate?.first_name} {b.candidate?.last_name}
                      </p>
                      <p style={{ fontSize:'0.75rem', color:'hsl(215,20%,50%)', marginTop:'0.15rem' }}>
                        {format(new Date(b.scheduled_at), 'EEE, MMM d · h:mm a')} · {b.duration}min
                        {b.topic && ` · ${b.topic}`}
                      </p>
                    </div>
                    <span style={{ fontSize:'0.72rem', padding:'0.2rem 0.6rem', borderRadius:'9999px', color:st.color, background:`${st.color}18`, fontWeight:'500' }}>
                      {st.label}
                    </span>
                  </div>
                )
              })}
            </div>
        }
      </div>

      {/* Add slot modal */}
      {showAdd && (
        <Modal title="Add Availability Slot" onClose={() => setShowAdd(false)}>
          <div style={{ display:'flex', flexDirection:'column', gap:'0.875rem' }}>
            <Field label="Day">
              <select value={slot.day_of_week} onChange={e => setSlot(s => ({ ...s, day_of_week: Number(e.target.value) }))} className="input-field">
                {DAYS.map((d,i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </Field>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
              <Field label="Start Time">
                <input type="time" value={slot.start_time} onChange={e => setSlot(s => ({ ...s, start_time: e.target.value }))} className="input-field" />
              </Field>
              <Field label="End Time">
                <input type="time" value={slot.end_time} onChange={e => setSlot(s => ({ ...s, end_time: e.target.value }))} className="input-field" />
              </Field>
            </div>
            <div style={{ display:'flex', gap:'0.625rem', marginTop:'0.25rem' }}>
              <button onClick={() => setShowAdd(false)} style={{ flex:1, padding:'0.625rem', borderRadius:'0.5rem', border:'1px solid rgba(255,255,255,0.1)', background:'transparent', color:'hsl(215,20%,55%)', cursor:'pointer', fontSize:'0.875rem' }}>Cancel</button>
              <button onClick={() => addMutation.mutate()} disabled={addMutation.isPending} className="btn-primary" style={{ flex:1 }}>
                {addMutation.isPending ? 'Saving...' : 'Add Slot'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Profile modal */}
      {showEdit && profile && (
        <EditProfileModal profile={profile} onClose={() => setShowEdit(false)} onSaved={() => { setShowEdit(false); qc.invalidateQueries({ queryKey:['myProfile'] }) }} />
      )}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label style={{ display:'block', fontSize:'0.78rem', fontWeight:'500', color:'hsl(213,31%,91%)', marginBottom:'0.375rem' }}>{label}</label>
      {children}
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'1rem' }}>
      <div className="glass" style={{ width:'100%', maxWidth:'420px', padding:'1.5rem' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.25rem' }}>
          <h3 style={{ fontWeight:'700', color:'hsl(213,31%,91%)' }}>{title}</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'hsl(215,20%,55%)' }}><X size={18}/></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function EditProfileModal({ profile, onClose, onSaved }) {
  const [form, setForm] = useState({
    bio:         profile.bio || '',
    company:     profile.company || '',
    position:    profile.position || '',
    experience:  profile.experience || 0,
    hourly_rate: profile.hourly_rate || 50,
    languages:   (profile.languages || []).join(', '),
    expertise:   profile.expertise || [],
    linkedin_url: profile.linkedin_url || '',
    github_url:   profile.github_url || '',
    is_available: profile.is_available ?? true,
  })

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggleExpertise = (v) => setForm(f => ({ ...f, expertise: f.expertise.includes(v) ? f.expertise.filter(e=>e!==v) : [...f.expertise, v] }))

  const mutation = useMutation({
    mutationFn: () => interviewersApi.updateProfile({
      ...form,
      experience:  Number(form.experience),
      hourly_rate: Number(form.hourly_rate),
      languages:   form.languages.split(',').map(l=>l.trim()).filter(Boolean),
    }).then(r => r.data),
    onSuccess: () => { toast.success('Profile updated!'); onSaved() },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to save.'),
  })

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'1rem', overflowY:'auto' }}>
      <div className="glass" style={{ width:'100%', maxWidth:'560px', padding:'1.5rem', margin:'auto' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.25rem' }}>
          <h3 style={{ fontWeight:'700', color:'hsl(213,31%,91%)' }}>Edit Profile</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'hsl(215,20%,55%)' }}><X size={18}/></button>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:'1rem', maxHeight:'70vh', overflowY:'auto', paddingRight:'0.25rem' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.875rem' }}>
            <Field label="Job Title"><input value={form.position} onChange={e=>update('position',e.target.value)} className="input-field" placeholder="Senior Engineer" /></Field>
            <Field label="Company"><input value={form.company} onChange={e=>update('company',e.target.value)} className="input-field" placeholder="Google" /></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.875rem' }}>
            <Field label="Experience (years)"><input type="number" min="0" max="40" value={form.experience} onChange={e=>update('experience',e.target.value)} className="input-field" /></Field>
            <Field label="Hourly Rate ($)"><input type="number" min="10" max="500" value={form.hourly_rate} onChange={e=>update('hourly_rate',e.target.value)} className="input-field" /></Field>
          </div>

          <Field label="Expertise">
            <div style={{ display:'flex', flexWrap:'wrap', gap:'0.375rem', marginTop:'0.25rem' }}>
              {EXPERTISE_OPTIONS.map(({ value, label }) => {
                const sel = form.expertise.includes(value)
                return (
                  <button key={value} onClick={() => toggleExpertise(value)} type="button" style={{ padding:'0.3rem 0.75rem', borderRadius:'9999px', fontSize:'0.78rem', cursor:'pointer', border:'1px solid', borderColor: sel ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.1)', background: sel ? 'rgba(139,92,246,0.2)' : 'transparent', color: sel ? '#a78bfa' : 'hsl(215,20%,55%)', fontWeight: sel ? '600' : '400' }}>
                    {label}
                  </button>
                )
              })}
            </div>
          </Field>

          <Field label="Languages (comma separated)">
            <input value={form.languages} onChange={e=>update('languages',e.target.value)} className="input-field" placeholder="Python, JavaScript, React" />
          </Field>

          <Field label="Bio">
            <textarea value={form.bio} onChange={e=>update('bio',e.target.value)} rows={3} className="input-field" placeholder="Tell candidates about yourself..." style={{ resize:'vertical' }} />
          </Field>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.875rem' }}>
            <Field label="LinkedIn URL"><input value={form.linkedin_url} onChange={e=>update('linkedin_url',e.target.value)} className="input-field" placeholder="https://linkedin.com/in/..." /></Field>
            <Field label="GitHub URL"><input value={form.github_url} onChange={e=>update('github_url',e.target.value)} className="input-field" placeholder="https://github.com/..." /></Field>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.75rem', borderRadius:'0.5rem', background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)' }}>
            <input type="checkbox" id="available" checked={form.is_available} onChange={e=>update('is_available',e.target.checked)} style={{ accentColor:'hsl(248,90%,66%)', width:'16px', height:'16px' }} />
            <label htmlFor="available" style={{ fontSize:'0.875rem', color:'hsl(213,31%,91%)', cursor:'pointer' }}>
              Available for bookings
            </label>
          </div>

          <div style={{ display:'flex', gap:'0.625rem' }}>
            <button onClick={onClose} style={{ flex:1, padding:'0.625rem', borderRadius:'0.5rem', border:'1px solid rgba(255,255,255,0.1)', background:'transparent', color:'hsl(215,20%,55%)', cursor:'pointer', fontSize:'0.875rem' }}>Cancel</button>
            <button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="btn-primary" style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'0.5rem' }}>
              <Save size={14} /> {mutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
