import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { bookingsApi, feedbackApi } from '../../api/bookings'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { Star, Plus, X, ArrowLeft } from 'lucide-react'

export default function FeedbackPage() {
  const { bookingId } = useParams()
  const navigate      = useNavigate()
  const { user }      = useAuth()

  const [rating,    setRating]    = useState(5)
  const [comment,   setComment]   = useState('')
  const [questions, setQuestions] = useState([''])
  const [hovered,   setHovered]   = useState(0)

  const { data: booking } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn:  () => bookingsApi.get(bookingId).then(r => r.data),
  })

  const { data: existing } = useQuery({
    queryKey: ['feedback', bookingId],
    queryFn:  () => feedbackApi.get(bookingId).then(r => r.data).catch(() => null),
  })

  const mutation = useMutation({
    mutationFn: () => feedbackApi.submit(bookingId, {
      rating,
      comment,
      questions_asked: questions.filter(q => q.trim()),
    }).then(r => r.data),
    onSuccess: () => {
      toast.success('Feedback submitted!')
      navigate(`/appointments/${bookingId}`)
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to submit.'),
  })

  const addQuestion   = () => setQuestions(q => [...q, ''])
  const removeQuestion = (i) => setQuestions(q => q.filter((_, idx) => idx !== i))
  const updateQuestion = (i, val) => setQuestions(q => q.map((v, idx) => idx === i ? val : v))

  const isInterviewer = user?.role === 'interviewer'

  if (existing) {
    return (
      <div style={{ maxWidth: '560px' }}>
        <button onClick={() => navigate(-1)} style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'none', border:'none', cursor:'pointer', color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginBottom:'1.5rem', padding:0 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="glass" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>✅</p>
          <h3 style={{ fontWeight: '700', color: 'hsl(213,31%,91%)', marginBottom: '0.5rem' }}>Feedback Already Submitted</h3>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.25rem', margin: '1rem 0' }}>
            {[1,2,3,4,5].map(s => (
              <Star key={s} size={20} fill={s <= existing.rating ? '#fbbf24' : 'none'} stroke={s <= existing.rating ? '#fbbf24' : 'hsl(215,20%,35%)'} />
            ))}
          </div>
          {existing.ai_summary && (
            <p style={{ fontSize: '0.875rem', color: 'hsl(215,20%,65%)', lineHeight: '1.6' }}>{existing.ai_summary}</p>
          )}
          {existing.strengths?.length > 0 && (
            <div style={{ marginTop: '1rem', textAlign: 'left' }}>
              <p style={{ fontSize: '0.8rem', fontWeight: '600', color: '#34d399', marginBottom: '0.5rem' }}>Strengths</p>
              {existing.strengths.map((s, i) => (
                <p key={i} style={{ fontSize: '0.8rem', color: 'hsl(215,20%,65%)', marginBottom: '0.3rem' }}>• {s}</p>
              ))}
            </div>
          )}
          {existing.improvements?.length > 0 && (
            <div style={{ marginTop: '0.75rem', textAlign: 'left' }}>
              <p style={{ fontSize: '0.8rem', fontWeight: '600', color: '#f87171', marginBottom: '0.5rem' }}>Areas to Improve</p>
              {existing.improvements.map((s, i) => (
                <p key={i} style={{ fontSize: '0.8rem', color: 'hsl(215,20%,65%)', marginBottom: '0.3rem' }}>• {s}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (!isInterviewer) {
    return (
      <div className="glass" style={{ padding: '3rem', textAlign: 'center', maxWidth: '400px' }}>
        <p style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>⏳</p>
        <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)' }}>Waiting for Feedback</p>
        <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Your interviewer hasn't submitted feedback yet.</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '560px' }}>
      <button onClick={() => navigate(-1)} style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'none', border:'none', cursor:'pointer', color:'hsl(215,20%,55%)', fontSize:'0.875rem', marginBottom:'1.5rem', padding:0 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'hsl(213,31%,91%)', marginBottom: '1.5rem' }}>
        Submit Feedback
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

        {/* Star rating */}
        <div className="glass" style={{ padding: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.875rem' }}>
            Overall Rating
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {[1,2,3,4,5].map(s => (
              <button key={s}
                onMouseEnter={() => setHovered(s)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setRating(s)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}>
                <Star size={28}
                  fill={(hovered || rating) >= s ? '#fbbf24' : 'none'}
                  stroke={(hovered || rating) >= s ? '#fbbf24' : 'hsl(215,20%,35%)'}
                  style={{ transition: 'all 0.1s' }}
                />
              </button>
            ))}
            <span style={{ marginLeft: '0.5rem', fontSize: '0.875rem', color: 'hsl(215,20%,55%)', alignSelf: 'center' }}>
              {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][rating]}
            </span>
          </div>
        </div>

        {/* Questions asked */}
        <div className="glass" style={{ padding: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.75rem' }}>
            Questions Asked
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {questions.map((q, i) => (
              <div key={i} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  value={q}
                  onChange={e => updateQuestion(i, e.target.value)}
                  placeholder={`Question ${i + 1}...`}
                  className="input-field"
                  style={{ flex: 1, fontSize: '0.875rem' }}
                />
                {questions.length > 1 && (
                  <button onClick={() => removeQuestion(i)} style={{ padding: '0.5rem', background: 'none', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '0.5rem', cursor: 'pointer', color: '#f87171' }}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
            <button onClick={addQuestion} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', background: 'none', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', cursor: 'pointer', color: 'hsl(215,20%,50%)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
              <Plus size={14} /> Add question
            </button>
          </div>
        </div>

        {/* Comment */}
        <div className="glass" style={{ padding: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.5rem' }}>
            Notes for AI Feedback Generation
          </label>
          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Observations about the candidate's performance, communication, problem-solving approach..."
            rows={4}
            className="input-field"
            style={{ resize: 'vertical' }}
          />
          <p style={{ fontSize: '0.7rem', color: 'hsl(215,20%,45%)', marginTop: '0.5rem' }}>
            AI will use this to generate detailed feedback for the candidate.
          </p>
        </div>

        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
        >
          {mutation.isPending ? 'Generating AI feedback...' : 'Submit Feedback'}
        </button>
      </div>
    </div>
  )
}
