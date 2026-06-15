import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { interviewersApi } from '../../api/interviewers'
import { Search, Star, Clock, Briefcase, Filter, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

const EXPERTISE_OPTIONS = [
  'All', 'frontend', 'backend', 'fullstack', 'devops',
  'mobile', 'data_science', 'system_design', 'dsa', 'product',
]

const LABEL = {
  frontend: 'Frontend', backend: 'Backend', fullstack: 'Full Stack',
  devops: 'DevOps', mobile: 'Mobile', data_science: 'Data Science',
  system_design: 'System Design', dsa: 'DSA', product: 'Product',
  machine_learning: 'ML',
}

export default function InterviewersPage() {
  const [search, setSearch]       = useState('')
  const [expertise, setExpertise] = useState('All')
  const [maxRate, setMaxRate]     = useState('')

  const params = {}
  if (expertise !== 'All') params.expertise = expertise
  if (maxRate) params.max_rate = maxRate

  const { data: interviewers = [], isLoading } = useQuery({
    queryKey: ['interviewers', params],
    queryFn: () => interviewersApi.list(params).then(r => r.data),
  })

  const filtered = interviewers.filter(i => {
    const name = `${i.user.first_name} ${i.user.last_name}`.toLowerCase()
    return name.includes(search.toLowerCase()) || i.company?.toLowerCase().includes(search.toLowerCase())
  })

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>Find Expert Interviewers</h2>
        <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Practice with professionals from top tech companies
        </p>
      </div>

      {/* Filters */}
      <div className="glass" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '200px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(215,20%,45%)' }} />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or company..."
            className="input-field"
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        <select
          value={maxRate} onChange={e => setMaxRate(e.target.value)}
          className="input-field"
          style={{ width: 'auto', minWidth: '150px' }}
        >
          <option value="">Any price</option>
          <option value="50">Up to $50/hr</option>
          <option value="100">Up to $100/hr</option>
          <option value="150">Up to $150/hr</option>
          <option value="200">Up to $200/hr</option>
        </select>
      </div>

      {/* Expertise tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {EXPERTISE_OPTIONS.map(opt => (
          <button key={opt} onClick={() => setExpertise(opt)} style={{
            padding: '0.375rem 0.875rem', borderRadius: '9999px', fontSize: '0.8rem',
            fontWeight: expertise === opt ? '600' : '400',
            border: expertise === opt ? '1px solid hsl(248,90%,66%)' : '1px solid rgba(255,255,255,0.08)',
            background: expertise === opt ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
            color: expertise === opt ? 'hsl(248,90%,75%)' : 'hsl(215,20%,55%)',
            cursor: 'pointer', transition: 'all 0.15s',
          }}>
            {LABEL[opt] || opt}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'hsl(215,20%,55%)' }}>
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" style={{ margin: '0 auto 1rem' }} />
          Loading interviewers...
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass" style={{ padding: '4rem', textAlign: 'center' }}>
          <p style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>🔍</p>
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)' }}>No interviewers found</p>
          <p style={{ fontSize: '0.875rem', color: 'hsl(215,20%,55%)', marginTop: '0.5rem' }}>Try adjusting your filters</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: '1rem' }}>
          {filtered.map(interviewer => (
            <InterviewerCard key={interviewer.id} interviewer={interviewer} />
          ))}
        </div>
      )}
    </div>
  )
}

function InterviewerCard({ interviewer }) {
  const { user, bio, company, position, hourly_rate, rating, total_sessions, expertise, experience } = interviewer
  const initials = `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()

  return (
    <div className="glass" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem', transition: 'border-color 0.2s' }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
    >
      {/* Header */}
      <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'flex-start' }}>
        <div style={{
          width: '48px', height: '48px', borderRadius: '50%', flexShrink: 0,
          background: 'hsl(248,90%,66%)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontWeight: '700', color: 'white',
        }}>{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)' }}>{user.first_name} {user.last_name}</p>
          <p style={{ fontSize: '0.8rem', color: 'hsl(215,20%,55%)' }}>{position} {company ? `@ ${company}` : ''}</p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{ fontWeight: '700', color: '#a78bfa', fontSize: '1rem' }}>${hourly_rate}<span style={{ fontSize: '0.7rem', color: 'hsl(215,20%,55%)', fontWeight: '400' }}>/hr</span></p>
        </div>
      </div>

      {/* Bio */}
      {bio && (
        <p style={{ fontSize: '0.8rem', color: 'hsl(215,20%,55%)', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {bio}
        </p>
      )}

      {/* Tags */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
        {(expertise || []).slice(0, 4).map(tag => (
          <span key={tag} style={{
            padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.7rem',
            background: 'rgba(139,92,246,0.12)', color: '#a78bfa',
            border: '1px solid rgba(139,92,246,0.2)',
          }}>{LABEL[tag] || tag}</span>
        ))}
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>
          <Star size={12} style={{ color: '#fbbf24' }} /> {Number(rating).toFixed(1)}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>
          <Clock size={12} /> {total_sessions} sessions
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>
          <Briefcase size={12} /> {experience}y exp
        </span>
      </div>

      <Link to={`/interviewers/${interviewer.id}`} style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
        background: 'hsl(248,90%,66%)', color: 'white', padding: '0.625rem',
        borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '600',
        textDecoration: 'none', marginTop: 'auto',
      }}>
        View Profile <ChevronRight size={14} />
      </Link>
    </div>
  )
}
