import { Link } from 'react-router-dom'

const features = [
  { emoji: '🎥', title: 'Live Video Calls', desc: 'Real-time video interviews with industry experts' },
  { emoji: '💬', title: 'Instant Chat', desc: 'Share code snippets and resources during sessions' },
  { emoji: '🤖', title: 'AI Feedback', desc: 'Detailed AI-generated feedback after every session' },
  { emoji: '⭐', title: 'Expert Interviewers', desc: 'Professionals from top tech companies worldwide' },
  { emoji: '🛡️', title: 'Secure Platform', desc: 'Bot protection and rate limiting powered by Arcjet' },
  { emoji: '⚡', title: 'Instant Booking', desc: 'Book a session in under 60 seconds' },
]

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', overflow: 'hidden' }}>
      {/* Navbar */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <span className="gradient-text" style={{ fontSize: '1.25rem', fontWeight: '700' }}>InterviewPro</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/login" style={{ fontSize: '0.875rem', color: 'hsl(215, 20%, 55%)', textDecoration: 'none' }}>Sign In</Link>
          <Link to="/register" style={{ background: 'hsl(248, 90%, 66%)', color: 'white', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '500', textDecoration: 'none' }}>
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '6rem 1rem 5rem', background: 'linear-gradient(to bottom, rgba(139,92,246,0.05), transparent)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '9999px', padding: '0.4rem 1rem', fontSize: '0.75rem', color: 'hsl(215, 20%, 55%)', marginBottom: '2rem' }}>
          ⚡ AI-powered mock interviews
        </div>
        <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: '800', lineHeight: '1.1', marginBottom: '1.5rem' }}>
          Ace Your Next<br /><span className="gradient-text">Interview</span>
        </h1>
        <p style={{ fontSize: '1.2rem', color: 'hsl(215, 20%, 55%)', maxWidth: '560px', margin: '0 auto 2.5rem' }}>
          Practice with real interviewers, get AI feedback, and land your dream job.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/register" style={{ background: 'hsl(248, 90%, 66%)', color: 'white', padding: '0.875rem 2rem', borderRadius: '0.5rem', fontWeight: '600', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            Start Free →
          </Link>
          <Link to="/login" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: 'hsl(213, 31%, 91%)', padding: '0.875rem 2rem', borderRadius: '0.5rem', fontWeight: '600', textDecoration: 'none' }}>
            Sign In
          </Link>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '5rem 2rem', maxWidth: '1100px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: '700', textAlign: 'center', marginBottom: '3rem' }}>Everything you need to succeed</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {features.map(({ emoji, title, desc }) => (
            <div key={title} className="glass" style={{ padding: '1.5rem', transition: 'border-color 0.2s' }}>
              <div style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>{emoji}</div>
              <h3 style={{ fontWeight: '600', marginBottom: '0.5rem' }}>{title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'hsl(215, 20%, 55%)' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '5rem 2rem', textAlign: 'center' }}>
        <div className="glass glow" style={{ padding: '3rem', maxWidth: '560px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '1rem' }}>Ready to land your dream job?</h2>
          <p style={{ color: 'hsl(215, 20%, 55%)', marginBottom: '2rem' }}>Join thousands of candidates who improved their skills.</p>
          <Link to="/register" style={{ background: 'hsl(248, 90%, 66%)', color: 'white', padding: '0.875rem 2rem', borderRadius: '0.5rem', fontWeight: '600', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            Get Started Free →
          </Link>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'hsl(215, 20%, 55%)' }}>
        © 2025 InterviewPro. Built with Django + React.
      </footer>
    </div>
  )
}
