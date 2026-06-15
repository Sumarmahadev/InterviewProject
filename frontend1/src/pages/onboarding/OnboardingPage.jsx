import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function OnboardingPage() {
  const { setRole, user } = useAuth()
  const navigate           = useNavigate()
  const [selected, setSelected] = useState(null)
  const [loading, setLoading]   = useState(false)

  const handleContinue = async () => {
    if (!selected) return
    setLoading(true)
    try {
      await setRole(selected)
      toast.success('Role set!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const options = [
    {
      role:     'candidate',
      emoji:    '🎯',
      title:    "I'm a Candidate",
      desc:     'Practice interviews, get AI feedback, and land your dream job',
      features: ['Mock interview sessions', 'AI-powered feedback', 'Expert interviewers'],
    },
    {
      role:     'interviewer',
      emoji:    '💼',
      title:    "I'm an Interviewer",
      desc:     'Share your expertise and help candidates succeed',
      features: ['Flexible schedule', 'Earn money', 'Make an impact'],
    },
  ]

  // Show spinner while user is loading
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'hsl(222,47%,5%)',
      display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '1rem',
    }}>
      <div style={{ width: '100%', maxWidth: '640px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <span style={{
              fontSize: '1.25rem', fontWeight: '700',
              background: 'linear-gradient(to right, #a78bfa, #67e8f9)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              InterviewPro
            </span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '0.75rem', color: 'hsl(213,31%,91%)' }}>
            Welcome, <span style={{
              background: 'linear-gradient(to right, #a78bfa, #67e8f9)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>{user.first_name}!</span>
          </h1>
          <p style={{ color: 'hsl(215,20%,55%)', fontSize: '1rem' }}>
            How would you like to use InterviewPro?
          </p>
        </div>

        {/* Role cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
          {options.map(({ role, emoji, title, desc, features }) => (
            <button
              key={role}
              onClick={() => setSelected(role)}
              style={{
                background:   selected === role ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.03)',
                border:       selected === role ? '2px solid hsl(248,90%,66%)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: '0.75rem',
                padding:      '1.5rem',
                textAlign:    'left',
                cursor:       'pointer',
                transition:   'all 0.2s',
                color:        'inherit',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.875rem' }}>{emoji}</div>
              <h3 style={{ fontWeight: '700', fontSize: '1rem', marginBottom: '0.4rem', color: 'hsl(213,31%,91%)' }}>
                {title}
              </h3>
              <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.8rem', marginBottom: '0.875rem', lineHeight: '1.5' }}>
                {desc}
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {features.map((f) => (
                  <li key={f} style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'hsl(248,90%,66%)', display: 'inline-block', flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>

        <button
          onClick={handleContinue}
          disabled={!selected || loading}
          style={{
            width: '100%',
            background: selected ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.05)',
            color:      selected ? 'white' : 'hsl(215,20%,40%)',
            border:     'none',
            borderRadius: '0.5rem',
            padding:    '0.875rem',
            fontSize:   '0.9rem',
            fontWeight: '600',
            cursor:     selected ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
          }}
        >
          {loading ? 'Setting up your account...' : selected ? `Continue as ${selected} →` : 'Select a role to continue'}
        </button>

      </div>
    </div>
  )
}
