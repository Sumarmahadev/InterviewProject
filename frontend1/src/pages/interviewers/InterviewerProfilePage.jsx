import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { interviewersApi } from '../../api/interviewers'
import { useAuth } from '../../context/AuthContext'
import {
  Star, Clock, Briefcase, Globe, Github, ArrowLeft,
  Calendar, CheckCircle,
} from 'lucide-react'

const LABEL = {
  frontend: 'Frontend', backend: 'Backend', fullstack: 'Full Stack',
  devops: 'DevOps', mobile: 'Mobile', data_science: 'Data Science',
  system_design: 'System Design', dsa: 'DSA', product: 'Product',
  machine_learning: 'ML',
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function InterviewerProfilePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const { data: interviewer, isLoading } = useQuery({
    queryKey: ['interviewer', id],
    queryFn: () => interviewersApi.get(id).then(r => r.data),
  })

  if (isLoading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!interviewer) return (
    <div style={{ textAlign: 'center', padding: '4rem', color: 'hsl(215,20%,55%)' }}>
      Interviewer not found.
    </div>
  )

  const { user: iUser, bio, company, position, hourly_rate,
    rating, total_sessions, expertise, experience,
    languages, linkedin_url, github_url, availability } = interviewer

  const initials = `${iUser.first_name[0]}${iUser.last_name[0]}`.toUpperCase()

  return (
    <div style={{ maxWidth: '860px' }}>
      {/* Back */}
      <button onClick={() => navigate('/interviewers')} style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginBottom: '1.5rem',
        padding: 0,
      }}>
        <ArrowLeft size={16} /> Back to Interviewers
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem', alignItems: 'start' }}>

        {/* Left — profile */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Header card */}
          <div className="glass" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div style={{
                width: '72px', height: '72px', borderRadius: '50%', flexShrink: 0,
                background: 'hsl(248,90%,66%)', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: '1.5rem', fontWeight: '700', color: 'white',
              }}>{initials}</div>

              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>
                  {iUser.first_name} {iUser.last_name}
                </h2>
                <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
                  {position}{company ? ` @ ${company}` : ''}
                </p>

                <div style={{ display: 'flex', gap: '1.25rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'hsl(215,20%,65%)' }}>
                    <Star size={13} style={{ color: '#fbbf24' }} /> {Number(rating).toFixed(1)} rating
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'hsl(215,20%,65%)' }}>
                    <Clock size={13} /> {total_sessions} sessions
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'hsl(215,20%,65%)' }}>
                    <Briefcase size={13} /> {experience} years exp
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bio */}
          {bio && (
            <div className="glass" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.75rem' }}>About</h3>
              <p style={{ fontSize: '0.875rem', color: 'hsl(215,20%,65%)', lineHeight: '1.7' }}>{bio}</p>
            </div>
          )}

          {/* Expertise */}
          {expertise?.length > 0 && (
            <div className="glass" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.75rem' }}>Expertise</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {expertise.map(tag => (
                  <span key={tag} style={{
                    padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem',
                    background: 'rgba(139,92,246,0.12)', color: '#a78bfa',
                    border: '1px solid rgba(139,92,246,0.2)',
                  }}>{LABEL[tag] || tag}</span>
                ))}
              </div>
            </div>
          )}

          {/* Languages */}
          {languages?.length > 0 && (
            <div className="glass" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.75rem' }}>Languages & Technologies</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {languages.map(lang => (
                  <span key={lang} style={{
                    padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.8rem',
                    background: 'rgba(52,211,153,0.1)', color: '#34d399',
                    border: '1px solid rgba(52,211,153,0.2)',
                  }}>{lang}</span>
                ))}
              </div>
            </div>
          )}

          {/* Availability */}
          {availability?.length > 0 && (
            <div className="glass" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '0.75rem' }}>
                <Calendar size={14} style={{ display: 'inline', marginRight: '0.4rem' }} />
                Availability
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {availability.filter(a => a.is_active).map(slot => (
                  <div key={slot.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                    <span style={{ width: '36px', color: '#a78bfa', fontWeight: '500' }}>
                      {DAYS[slot.day_of_week]}
                    </span>
                    <span style={{ color: 'hsl(215,20%,65%)' }}>
                      {slot.start_time} — {slot.end_time}
                    </span>
                    <CheckCircle size={13} style={{ color: '#34d399', marginLeft: 'auto' }} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Links */}
          {(linkedin_url || github_url) && (
            <div className="glass" style={{ padding: '1.25rem', display: 'flex', gap: '1rem' }}>
              {linkedin_url && (
                <a href={linkedin_url} target="_blank" rel="noreferrer" style={{
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                  fontSize: '0.875rem', color: 'hsl(248,90%,75%)', textDecoration: 'none',
                }}>
                  <Globe size={14} /> LinkedIn
                </a>
              )}
              {github_url && (
                <a href={github_url} target="_blank" rel="noreferrer" style={{
                  display: 'flex', alignItems: 'center', gap: '0.4rem',
                  fontSize: '0.875rem', color: 'hsl(215,20%,65%)', textDecoration: 'none',
                }}>
                  <Github size={14} /> GitHub
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right — booking card */}
        {user?.role === 'candidate' && (
          <div className="glass" style={{ padding: '1.5rem', position: 'sticky', top: '1.5rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '2rem', fontWeight: '800', color: '#a78bfa' }}>
                ${hourly_rate}
                <span style={{ fontSize: '0.875rem', color: 'hsl(215,20%,55%)', fontWeight: '400' }}>/hr</span>
              </p>
              <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)', marginTop: '0.25rem' }}>
                Billed per session
              </p>
            </div>

            {[
              { duration: 30,  price: (hourly_rate * 0.5).toFixed(0) },
              { duration: 60,  price: Number(hourly_rate).toFixed(0) },
              { duration: 90,  price: (hourly_rate * 1.5).toFixed(0) },
            ].map(({ duration, price }) => (
              <button
                key={duration}
                onClick={() => navigate(`/book/${id}?duration=${duration}`)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between', padding: '0.75rem 1rem',
                  borderRadius: '0.5rem', marginBottom: '0.5rem',
                  background: 'rgba(139,92,246,0.08)',
                  border: '1px solid rgba(139,92,246,0.2)',
                  color: 'hsl(213,31%,91%)', cursor: 'pointer',
                  fontSize: '0.875rem', transition: 'all 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.18)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,0.08)'}
              >
                <span>{duration} min session</span>
                <span style={{ color: '#a78bfa', fontWeight: '600' }}>${price}</span>
              </button>
            ))}

            <Link to={`/messages?user=${interviewer.user.id}`} style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'0.5rem', padding:'0.625rem', borderRadius:'0.5rem', marginTop:'0.5rem', border:'1px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.03)', color:'hsl(215,20%,65%)', fontSize:'0.8rem', textDecoration:'none' }}>💬 Send a Message</Link>
            <p style={{ fontSize:'0.7rem', color:'hsl(215,20%,45%)', textAlign:'center', marginTop:'0.5rem' }}>
              5 free sessions · Subscribe for unlimited
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
