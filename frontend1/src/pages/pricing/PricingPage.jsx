import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { subscriptionsApi } from '../../api/interviewers'
import toast from 'react-hot-toast'
import { Check, Zap, Crown } from 'lucide-react'

const FREE_FEATURES = [
  '1 mock interview session',
  'Basic AI feedback',
  'Community access',
  'Interview tips library',
]

const PRO_FEATURES = [
  'Unlimited mock interviews',
  'Advanced AI feedback & analysis',
  'Priority booking',
  'Session recordings',
  'AI question generator',
  'Expert interviewers from FAANG',
  'Detailed performance reports',
  'Chat support',
]

export default function PricingPage() {
  const { data: subscription, refetch } = useQuery({
    queryKey: ['subscription'],
    queryFn: () => subscriptionsApi.get().then(r => r.data),
  })

  const checkoutMutation = useMutation({
    mutationFn: () => subscriptionsApi.checkout().then(r => r.data),
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url
    },
    onError: () => toast.error('Failed to start checkout. Please try again.'),
  })

  const cancelMutation = useMutation({
    mutationFn: () => subscriptionsApi.cancel().then(r => r.data),
    onSuccess: () => {
      toast.success('Subscription cancelled.')
      refetch()
    },
    onError: () => toast.error('Failed to cancel. Please try again.'),
  })

  const isActive = subscription?.is_active

  return (
    <div>
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>
          Choose Your Plan
        </h2>
        <p style={{ color: 'hsl(215,20%,55%)', marginTop: '0.5rem' }}>
          Invest in your career. Cancel anytime.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1.5rem', maxWidth: '700px', margin: '0 auto' }}>
        {/* Free plan */}
        <div className="glass" style={{ padding: '2rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <Zap size={24} style={{ color: 'hsl(215,20%,55%)', marginBottom: '0.75rem' }} />
            <h3 style={{ fontWeight: '700', fontSize: '1.25rem', color: 'hsl(213,31%,91%)' }}>Free</h3>
            <div style={{ marginTop: '0.75rem' }}>
              <span style={{ fontSize: '2.25rem', fontWeight: '800', color: 'hsl(213,31%,91%)' }}>$0</span>
              <span style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem' }}> / month</span>
            </div>
            <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Get started for free
            </p>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.625rem', flex: 1 }}>
            {FREE_FEATURES.map(f => (
              <li key={f} style={{ display: 'flex', gap: '0.625rem', alignItems: 'flex-start', fontSize: '0.875rem', color: 'hsl(215,20%,65%)' }}>
                <Check size={15} style={{ color: '#34d399', marginTop: '1px', flexShrink: 0 }} /> {f}
              </li>
            ))}
          </ul>

          <button disabled style={{
            width: '100%', padding: '0.75rem', borderRadius: '0.5rem',
            border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
            color: 'hsl(215,20%,55%)', fontSize: '0.875rem', fontWeight: '600',
            cursor: 'default',
          }}>
            {isActive ? 'Downgrade' : 'Current Plan'}
          </button>
        </div>

        {/* Pro plan */}
        <div style={{
          padding: '2rem', display: 'flex', flexDirection: 'column',
          borderRadius: '0.75rem', position: 'relative', overflow: 'hidden',
          background: 'rgba(139,92,246,0.08)',
          border: isActive ? '2px solid hsl(248,90%,66%)' : '2px solid rgba(139,92,246,0.4)',
          boxShadow: '0 0 40px rgba(139,92,246,0.15)',
        }}>
          {/* Badge */}
          <div style={{
            position: 'absolute', top: '1rem', right: '1rem',
            background: 'hsl(248,90%,66%)', color: 'white',
            padding: '0.2rem 0.625rem', borderRadius: '9999px',
            fontSize: '0.7rem', fontWeight: '700',
          }}>
            {isActive ? 'ACTIVE' : 'POPULAR'}
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <Crown size={24} style={{ color: '#a78bfa', marginBottom: '0.75rem' }} />
            <h3 style={{ fontWeight: '700', fontSize: '1.25rem', color: 'hsl(213,31%,91%)' }}>Pro</h3>
            <div style={{ marginTop: '0.75rem' }}>
              <span style={{ fontSize: '2.25rem', fontWeight: '800', color: 'hsl(213,31%,91%)' }}>$29</span>
              <span style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem' }}> / month</span>
            </div>
            <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              Everything you need to land the job
            </p>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.625rem', flex: 1 }}>
            {PRO_FEATURES.map(f => (
              <li key={f} style={{ display: 'flex', gap: '0.625rem', alignItems: 'flex-start', fontSize: '0.875rem', color: 'hsl(213,31%,85%)' }}>
                <Check size={15} style={{ color: '#a78bfa', marginTop: '1px', flexShrink: 0 }} /> {f}
              </li>
            ))}
          </ul>

          {isActive ? (
            <button
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              style={{
                width: '100%', padding: '0.75rem', borderRadius: '0.5rem',
                border: '1px solid rgba(248,113,113,0.3)', background: 'rgba(248,113,113,0.08)',
                color: '#f87171', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer',
              }}
            >
              {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Subscription'}
            </button>
          ) : (
            <button
              onClick={() => checkoutMutation.mutate()}
              disabled={checkoutMutation.isPending}
              className="btn-primary"
            >
              {checkoutMutation.isPending ? 'Redirecting...' : 'Upgrade to Pro →'}
            </button>
          )}
        </div>
      </div>

      {isActive && subscription?.current_period_end && (
        <p style={{ textAlign: 'center', color: 'hsl(215,20%,50%)', fontSize: '0.8rem', marginTop: '1.5rem' }}>
          Your subscription renews on {new Date(subscription.current_period_end).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}
