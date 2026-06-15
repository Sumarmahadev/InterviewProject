import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentsApi } from '../../api/bookings'
import toast from 'react-hot-toast'
import { TrendingUp, DollarSign, Clock, ArrowDownCircle, CheckCircle, XCircle, Loader } from 'lucide-react'

const STATUS_STYLE = {
  pending:  { color: '#fbbf24', label: 'Pending'  },
  approved: { color: '#34d399', label: 'Approved' },
  paid:     { color: '#a78bfa', label: 'Paid'     },
  rejected: { color: '#f87171', label: 'Rejected' },
}

export default function EarningsPage() {
  const qc = useQueryClient()
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [amount, setAmount]             = useState('')
  const [bankDetails, setBankDetails]   = useState({ account_name: '', account_number: '', bank_name: '' })

  const { data: earnings, isLoading: loadingEarnings } = useQuery({
    queryKey: ['earnings'],
    queryFn:  () => paymentsApi.earnings().then(r => r.data),
  })

  const { data: withdrawals = [], isLoading: loadingW } = useQuery({
    queryKey: ['withdrawals'],
    queryFn:  () => paymentsApi.withdrawals().then(r => r.data),
  })

  const withdrawMutation = useMutation({
    mutationFn: () => paymentsApi.withdraw({ amount: parseFloat(amount), bank_details: bankDetails })
      .then(r => r.data),
    onSuccess: () => {
      toast.success('Withdrawal request submitted!')
      setShowWithdraw(false)
      setAmount('')
      qc.invalidateQueries({ queryKey: ['earnings'] })
      qc.invalidateQueries({ queryKey: ['withdrawals'] })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to submit request.'),
  })

  const stats = [
    { label: 'Total Earned',   value: `$${earnings?.total_earned?.toFixed(2) || '0.00'}`,  icon: TrendingUp,        color: '#a78bfa' },
    { label: 'This Month',     value: `$${earnings?.this_month?.toFixed(2)    || '0.00'}`,  icon: DollarSign,        color: '#34d399' },
    { label: 'Available',      value: `$${earnings?.available?.toFixed(2)     || '0.00'}`,  icon: DollarSign,        color: '#fbbf24' },
    { label: 'Total Sessions', value: earnings?.total_sessions || 0,                         icon: Clock,             color: '#f472b6' },
  ]

  return (
    <div style={{ maxWidth: '760px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>Earnings</h2>
          <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Track your income and request withdrawals</p>
        </div>
        <button
          onClick={() => setShowWithdraw(true)}
          disabled={!earnings?.available || earnings.available <= 0}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            background: 'hsl(248,90%,66%)', color: 'white',
            border: 'none', borderRadius: '0.5rem', padding: '0.625rem 1rem',
            fontSize: '0.875rem', fontWeight: '600', cursor: earnings?.available > 0 ? 'pointer' : 'not-allowed',
            opacity: earnings?.available > 0 ? 1 : 0.5,
          }}>
          <ArrowDownCircle size={15} /> Withdraw
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="glass" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <p style={{ fontSize: '0.75rem', color: 'hsl(215,20%,55%)' }}>{label}</p>
              <Icon size={15} style={{ color }} />
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)' }}>
              {loadingEarnings ? '...' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Withdrawal history */}
      <div className="glass" style={{ padding: '1.25rem' }}>
        <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)', marginBottom: '1rem' }}>
          Withdrawal History
        </h3>
        {loadingW ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(215,20%,55%)' }}>
            <Loader size={20} style={{ margin: '0 auto', display: 'block' }} />
          </div>
        ) : withdrawals.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'hsl(215,20%,45%)', fontSize: '0.875rem', padding: '2rem' }}>
            No withdrawals yet
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {withdrawals.map(w => {
              const st = STATUS_STYLE[w.status] || STATUS_STYLE.pending
              return (
                <div key={w.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.03)' }}>
                  <div>
                    <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', fontSize: '0.875rem' }}>${parseFloat(w.amount).toFixed(2)}</p>
                    <p style={{ fontSize: '0.72rem', color: 'hsl(215,20%,50%)', marginTop: '0.1rem' }}>
                      {new Date(w.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span style={{ padding: '0.2rem 0.75rem', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: '500', color: st.color, background: `${st.color}18` }}>
                    {st.label}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Withdraw modal */}
      {showWithdraw && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="glass" style={{ width: '100%', maxWidth: '420px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h3 style={{ fontWeight: '700', color: 'hsl(213,31%,91%)' }}>Request Withdrawal</h3>
              <button onClick={() => setShowWithdraw(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(215,20%,55%)' }}>
                <XCircle size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'hsl(215,20%,55%)', marginBottom: '1rem' }}>
              Available balance: <strong style={{ color: '#34d399' }}>${earnings?.available?.toFixed(2)}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.375rem' }}>Amount ($)</label>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
                  max={earnings?.available} min="1" step="0.01"
                  placeholder="0.00" className="input-field" />
              </div>
              {[
                { key: 'account_name',   label: 'Account Name',   placeholder: 'John Doe' },
                { key: 'bank_name',      label: 'Bank Name',      placeholder: 'Chase Bank' },
                { key: 'account_number', label: 'Account Number', placeholder: '••••••1234' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.375rem' }}>{label}</label>
                  <input value={bankDetails[key]} onChange={e => setBankDetails(b => ({ ...b, [key]: e.target.value }))}
                    placeholder={placeholder} className="input-field" />
                </div>
              ))}
              <button
                onClick={() => withdrawMutation.mutate()}
                disabled={!amount || withdrawMutation.isPending}
                className="btn-primary"
                style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                {withdrawMutation.isPending ? 'Submitting...' : <><CheckCircle size={15} /> Submit Request</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
