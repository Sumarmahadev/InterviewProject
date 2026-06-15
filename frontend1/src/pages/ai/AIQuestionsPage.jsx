import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { feedbackApi } from '../../api/bookings'
import toast from 'react-hot-toast'
import { Lightbulb, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'

const TOPICS = [
  'Data Structures & Algorithms', 'System Design', 'Frontend Development',
  'Backend Development', 'React', 'Node.js', 'Python', 'Django',
  'Database Design', 'Behavioral Interview', 'DevOps & Cloud',
  'Machine Learning', 'Full Stack',
]

const DIFFICULTY_COLORS = {
  easy:   { color: '#34d399', bg: 'rgba(52,211,153,0.1)'  },
  medium: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)'  },
  hard:   { color: '#f87171', bg: 'rgba(248,113,113,0.1)' },
}

export default function AIQuestionsPage() {
  const [topic, setTopic] = useState('')
  const [customTopic, setCustom] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [count, setCount] = useState(5)
  const [questions, setQuestions] = useState([])
  const [expanded, setExpanded] = useState({})

  // 🔥 NEW STATES (no UI change)
  const [answers, setAnswers] = useState({})
  const [loadingAnswers, setLoadingAnswers] = useState({})

  const mutation = useMutation({
    mutationFn: () => feedbackApi.generateQuestions({
      topic: customTopic || topic,
      difficulty,
      count,
    }).then(r => r.data),

    onSuccess: (data) => {
      let qs = data.questions || []

      // ✅ ensure array
      if (!Array.isArray(qs)) qs = [qs]

      setQuestions(qs)
      setExpanded({})
      setAnswers({})
      setLoadingAnswers({})

      if (!qs.length) {
        toast.error('No questions returned. Try a different topic.')
      }
    },

    onError: (err) => {
      const msg = err?.response?.data?.detail || err?.message || 'Request failed'
      toast.error(msg, { duration: 6000 })
    },
  })

  // 🔥 UPDATED GET ANSWER (debug + safe parsing)
  const getAnswer = async (question) => {
    if (answers[question]) return

    try {
      setLoadingAnswers(prev => ({ ...prev, [question]: true }))

      console.log("👉 Sending question:", question)

      const res = await feedbackApi.getAnswer({ question })

      console.log("✅ API response:", res)

      const answer =
        res?.data?.answer ||
        res?.data?.response ||
        res?.data ||
        "No answer available"

      setAnswers(prev => ({
        ...prev,
        [question]: answer
      }))

    } catch (err) {
      console.error("❌ FULL ERROR:", err)

      const msg =
        err?.response?.data?.detail ||
        err?.response?.data ||
        err?.message ||
        "Failed to get answer"

      toast.error(msg, { duration: 6000 })
    } finally {
      setLoadingAnswers(prev => ({ ...prev, [question]: false }))
    }
  }

  const toggle = (i) => setExpanded(e => ({ ...e, [i]: !e[i] }))
  const canGenerate = (topic || customTopic.trim()) && !mutation.isPending

  return (
    <div style={{ maxWidth: '720px' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'hsl(213,31%,91%)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Lightbulb size={22} style={{ color: '#fbbf24' }} /> Ai Questions
        </h2>
        <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
           Generate interview questions for any Topice
        </p>
      </div>

      {/* Config — UNCHANGED */}
      <div className="glass" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '500', color: 'hsl(213,31%,91%)', marginBottom: '0.625rem' }}>
            Select Topic
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginBottom: '0.625rem' }}>
            {TOPICS.map(t => (
              <button key={t} onClick={() => { setTopic(t); setCustom('') }} style={{
                padding: '0.3rem 0.75rem', borderRadius: '9999px', fontSize: '0.78rem',
                border: '1px solid',
                borderColor: topic === t ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)',
                background:  topic === t ? 'rgba(139,92,246,0.18)' : 'rgba(255,255,255,0.03)',
                color:       topic === t ? '#a78bfa' : 'hsl(215,20%,55%)',
                cursor: 'pointer'
              }}>{t}</button>
            ))}
          </div>
          <input
            value={customTopic}
            onChange={e => { setCustom(e.target.value); setTopic('') }}
            placeholder="Or type a custom topic..."
            className="input-field"
          />
        </div>

        <button
          onClick={() => mutation.mutate()}
          disabled={!canGenerate}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
        >
          {mutation.isPending
            ? <><RefreshCw size={15} style={{ animation: 'spin 1s linear infinite' }} /> Generating...</>
            : <><Lightbulb size={15} /> Generate {count} Questions</>}
        </button>
      </div>

      {/* Results — SAME UI */}
      {questions.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>

          {questions.map((q, i) => {
            const dc = DIFFICULTY_COLORS[difficulty]

            return (
              <div key={i} className="glass" style={{ padding: '1rem', cursor: 'pointer' }}
                onClick={() => toggle(i)}>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <span style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: dc.bg, color: dc.color,
                    fontSize: '0.75rem', display: 'flex',
                    alignItems: 'center', justifyContent: 'center'
                  }}>
                    {i + 1}
                  </span>

                  <div style={{ flex: 1 }}>
                    <p style={{ color: 'white' }}>{q.question}</p>

                    {expanded[i] && (
                      <div style={{ marginTop: '0.5rem' }}>
                        {q.hint && <p style={{ color: '#fbbf24' }}>💡 {q.hint}</p>}

                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            getAnswer(q.question)
                          }}
                          disabled={loadingAnswers[q.question]}
                          style={{
                            marginTop: '5px',
                            fontSize: '12px',
                            color: '#60a5fa',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {loadingAnswers[q.question]
                            ? 'Loading...'
                            : answers[q.question]
                              ? 'Answer Loaded'
                              : 'Get Answer'}
                        </button>

                        {answers[q.question] && (
                          <div style={{
                            marginTop: '5px',
                            padding: '5px',
                            background: 'rgba(96,165,250,0.1)',
                            borderRadius: '6px'
                          }}>
                            🧠 {answers[q.question]}
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  )
}