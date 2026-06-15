import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  StreamVideoClient,
  StreamVideo,
  StreamCall,
  ParticipantView,
  useCallStateHooks,
  CallingState,
  hasVideo,
  hasAudio,
} from '@stream-io/video-react-sdk'
import { StreamChat } from 'stream-chat'
import '@stream-io/video-react-sdk/dist/css/styles.css'
import { bookingsApi, feedbackApi } from '../../api/bookings'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  MessageSquare, Lightbulb, X, Send, RefreshCw, Users,
} from 'lucide-react'

// ─── Video grid using official SDK components ─────────────────────────────────
function VideoGrid({ onLeave }) {
  const { useParticipants, useLocalParticipant, useCallCallingState, useRemoteParticipants } = useCallStateHooks()
  const participants       = useParticipants()
  const localParticipant   = useLocalParticipant()
  const remoteParticipants = useRemoteParticipants()
  const callingState       = useCallCallingState()
  const call               = useCallStateHooks()

  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const callRef           = useRef(null)

  // Get call object from context
  const { useCall } = useCallStateHooks()

  return null // placeholder — see VideoGridInner
}

// ─── Inner component that has access to call via useCall ──────────────────────
function VideoGridInner({ onLeave }) {
  const { useParticipants, useLocalParticipant, useRemoteParticipants, useCallCallingState } = useCallStateHooks()
  const participants       = useParticipants()
  const localParticipant   = useLocalParticipant()
  const remoteParticipants = useRemoteParticipants()
  const callingState       = useCallCallingState()

  const [micOn, setMicOn]     = useState(true)
  const [camOn, setCamOn]     = useState(true)
  const [callObj, setCallObj] = useState(null)

  // Notify when remote participant joins
  useEffect(() => {
    if (remoteParticipants.length > 0) {
      const name = remoteParticipants[0]?.name || 'The other person'
      toast.success(`${name} joined the call! 🎉`, { duration: 4000 })
    }
  }, [remoteParticipants.length])

  const toggleMic = async () => {
    try {
      if (micOn) {
        await window.__streamCall?.microphone.disable()
      } else {
        await window.__streamCall?.microphone.enable()
      }
      setMicOn(m => !m)
    } catch (e) { console.error(e) }
  }

  const toggleCam = async () => {
    try {
      if (camOn) {
        await window.__streamCall?.camera.disable()
      } else {
        await window.__streamCall?.camera.enable()
      }
      setCamOn(c => !c)
    } catch (e) { console.error(e) }
  }

  const handleLeave = async () => {
    await window.__streamCall?.leave().catch(() => {})
    onLeave()
  }

  const isJoining = callingState !== CallingState.JOINED

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#0d0d14' }}>

      {/* Video area */}
      <div style={{ flex: 1, padding: '8px', overflow: 'hidden', position: 'relative' }}>
        {isJoining ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid transparent', borderTopColor: 'hsl(248,90%,66%)', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: 'hsl(213,31%,91%)', fontWeight: '600' }}>Joining call...</p>
          </div>
        ) : remoteParticipants.length === 0 ? (
          // Waiting for other person
          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {localParticipant && (
              <div style={{ flex: 1, borderRadius: '0.75rem', overflow: 'hidden' }}>
                <ParticipantView
                  participant={localParticipant}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            )}
            <div style={{ padding: '0.875rem', textAlign: 'center', background: 'rgba(255,255,255,0.04)', borderRadius: '0.75rem' }}>
              <p style={{ color: 'hsl(213,31%,91%)', fontWeight: '600', marginBottom: '0.25rem' }}>
                ⏳ Waiting for the other participant...
              </p>
              <p style={{ color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>
                Share the meeting link or ask them to join from their Appointments page
              </p>
            </div>
          </div>
        ) : (
          // Both in call — remote full screen, local PiP
          <div style={{ height: '100%', position: 'relative', borderRadius: '0.75rem', overflow: 'hidden' }}>
            {/* Remote — full screen */}
            <ParticipantView
              participant={remoteParticipants[0]}
              style={{ width: '100%', height: '100%' }}
            />

            {/* Local — picture in picture */}
            {localParticipant && (
              <div style={{ position: 'absolute', bottom: '12px', right: '12px', width: '180px', height: '120px', borderRadius: '0.75rem', overflow: 'hidden', border: '2px solid rgba(139,92,246,0.5)', boxShadow: '0 4px 20px rgba(0,0,0,0.6)', zIndex: 10 }}>
                <ParticipantView
                  participant={localParticipant}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            )}

            {/* Participant count badge */}
            <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', alignItems: 'center', gap: '0.375rem', background: 'rgba(0,0,0,0.6)', padding: '0.25rem 0.625rem', borderRadius: '9999px' }}>
              <Users size={12} style={{ color: '#34d399' }} />
              <span style={{ fontSize: '0.72rem', color: 'white', fontWeight: '600' }}>{participants.length}</span>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div style={{ height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.875rem', background: 'rgba(0,0,0,0.7)', flexShrink: 0 }}>
        <CtrlBtn
          active={micOn}
          onClick={toggleMic}
          icon={micOn ? <Mic size={18} /> : <MicOff size={18} />}
          label={micOn ? 'Mute' : 'Unmute'}
        />
        <CtrlBtn
          active={camOn}
          onClick={toggleCam}
          icon={camOn ? <Video size={18} /> : <VideoOff size={18} />}
          label={camOn ? 'Stop Video' : 'Start Video'}
        />
        <button onClick={handleLeave} style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#ef4444', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 0 20px rgba(239,68,68,0.4)' }}>
          <PhoneOff size={20} />
        </button>
      </div>
    </div>
  )
}

// ─── Stream Video wrapper — sets up client and call ───────────────────────────
function StreamVideoCall({ streamData, onLeave }) {
  const [client, setClient] = useState(null)
  const [call,   setCall]   = useState(null)
  const [error,  setError]  = useState(null)

  useEffect(() => {
    if (!streamData) return

    let videoClient = null
    let videoCall   = null

    const init = async () => {
      try {
        videoClient = new StreamVideoClient({
          apiKey: streamData.api_key,
          user:   { id: streamData.user_id, name: streamData.user_name },
          token:  streamData.token,
        })

        videoCall = videoClient.call('default', streamData.call_id)

        // Join — create:true so first person creates the room
        await videoCall.join({ create: true })

        // Enable camera and mic on join
        await videoCall.camera.enable()
        await videoCall.microphone.enable()

        // Store call ref globally so controls can access it
        window.__streamCall = videoCall

        // Notify remote participants when someone joins
        videoCall.on('call.session_participant_joined', (event) => {
          const name = event.participant?.name || 'Someone'
          if (event.participant?.user_session_id !== videoCall.state.localParticipant?.sessionId) {
            toast.success(`${name} joined! 🎉`, { duration: 4000 })
          }
        })

        setClient(videoClient)
        setCall(videoCall)
      } catch (err) {
        console.error('Stream Video init error:', err)
        setError(err.message)
      }
    }

    init()

    return () => {
      window.__streamCall = null
      videoCall?.leave().catch(() => {})
      videoClient?.disconnectUser().catch(() => {})
    }
  }, [streamData])

  if (error) return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0d0d14', gap: '1rem' }}>
      <p style={{ color: '#f87171' }}>⚠️ {error}</p>
      <p style={{ color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>Check STREAM_API_KEY + STREAM_API_SECRET in your .env</p>
      <button onClick={onLeave} style={{ padding: '0.5rem 1.25rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', marginTop: '0.25rem' }}>Leave</button>
    </div>
  )

  if (!client || !call) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0d0d14', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid transparent', borderTopColor: 'hsl(248,90%,66%)', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem' }}>Connecting to Stream...</p>
    </div>
  )

  return (
    <StreamVideo client={client}>
      <StreamCall call={call}>
        <VideoGridInner onLeave={onLeave} />
      </StreamCall>
    </StreamVideo>
  )
}

// ─── Stream Chat Panel ────────────────────────────────────────────────────────
function StreamChatPanel({ streamData, bookingId }) {
  const [channel,   setChannel]   = useState(null)
  const [messages,  setMessages]  = useState([])
  const [input,     setInput]     = useState('')
  const [connected, setConnected] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    if (!streamData) return
    let ch = null

    const init = async () => {
      try {
        const client = StreamChat.getInstance(streamData.api_key)
        if (!client.userID) {
          await client.connectUser({ id: streamData.user_id, name: streamData.user_name }, streamData.token)
        }
        ch = client.channel('messaging', `call-${bookingId}`, { name: 'Interview Chat' })
        await ch.watch()
        setMessages(ch.state.messages.map(m => ({
          id:     m.id,
          text:   m.text,
          isOwn:  m.user?.id === streamData.user_id,
          sender: m.user?.name || 'User',
        })))
        ch.on('message.new', e => setMessages(prev => [...prev, {
          id:     e.message.id,
          text:   e.message.text,
          isOwn:  e.message.user?.id === streamData.user_id,
          sender: e.message.user?.name || 'User',
        }]))
        setChannel(ch)
        setConnected(true)
      } catch (err) {
        console.error('Stream Chat error:', err)
      }
    }

    init()
    return () => { ch?.stopWatching().catch(() => {}) }
  }, [streamData, bookingId])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async () => {
    if (!input.trim() || !channel) return
    await channel.sendMessage({ text: input.trim() })
    setInput('')
  }

  if (!connected) return <PollingChatPanel bookingId={bookingId} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <MessageSquare size={15} style={{ color: '#a78bfa' }} />
        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>Chat</span>
        <span style={{ marginLeft: 'auto', width: '7px', height: '7px', borderRadius: '50%', background: '#34d399' }} />
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {messages.length === 0 && <p style={{ textAlign: 'center', color: 'hsl(215,20%,40%)', fontSize: '0.75rem', marginTop: '1rem' }}>No messages yet</p>}
        {messages.map(msg => (
          <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.isOwn ? 'flex-end' : 'flex-start' }}>
            <span style={{ fontSize: '0.65rem', color: 'hsl(215,20%,45%)', marginBottom: '0.2rem' }}>{msg.isOwn ? 'You' : msg.sender}</span>
            <div style={{ maxWidth: '80%', padding: '0.5rem 0.75rem', fontSize: '0.8rem', lineHeight: '1.5', borderRadius: msg.isOwn ? '0.75rem 0.75rem 2px 0.75rem' : '0.75rem 0.75rem 0.75rem 2px', background: msg.isOwn ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)', color: msg.isOwn ? 'white' : 'hsl(213,31%,91%)' }}>
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: '0.625rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.5rem' }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()} placeholder="Type a message..."
          style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: 'hsl(213,31%,91%)', outline: 'none' }} />
        <button onClick={send} disabled={!input.trim()} style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: 'none', background: 'hsl(248,90%,66%)', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center' }}>
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}

// ─── Polling Chat Fallback ────────────────────────────────────────────────────
function PollingChatPanel({ bookingId }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const qc = useQueryClient()
  const { data: messages = [] } = useQuery({ queryKey: ['chat', bookingId], queryFn: () => api.get(`/calls/${bookingId}/chat/`).then(r => r.data), refetchInterval: 2000 })
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  const sendMutation = useMutation({ mutationFn: t => api.post(`/calls/${bookingId}/chat/`, { text: t }).then(r => r.data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['chat', bookingId] }); setInput('') } })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <MessageSquare size={15} style={{ color: '#a78bfa' }} />
        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>Chat</span>
        <span style={{ marginLeft: 'auto', fontSize: '0.65rem', color: 'hsl(215,20%,45%)' }}>polling</span>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {messages.map(msg => (
          <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.is_own ? 'flex-end' : 'flex-start' }}>
            <span style={{ fontSize: '0.65rem', color: 'hsl(215,20%,45%)', marginBottom: '0.2rem' }}>{msg.is_own ? 'You' : msg.sender_name}</span>
            <div style={{ maxWidth: '80%', padding: '0.5rem 0.75rem', fontSize: '0.8rem', borderRadius: '0.75rem', background: msg.is_own ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)', color: msg.is_own ? 'white' : 'hsl(213,31%,91%)' }}>{msg.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: '0.625rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.5rem' }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMutation.mutate(input.trim())} placeholder="Type a message..."
          style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.5rem', padding: '0.5rem 0.75rem', fontSize: '0.8rem', color: 'hsl(213,31%,91%)', outline: 'none' }} />
        <button onClick={() => sendMutation.mutate(input.trim())} disabled={!input.trim()} style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: 'none', background: 'hsl(248,90%,66%)', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center' }}>
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}

// ─── AI Questions ─────────────────────────────────────────────────────────────
function AIQuestionsPanel({ topic }) {
  const [questions, setQuestions] = useState([])
  const [difficulty, setDifficulty] = useState('medium')
  const [activeIdx, setActiveIdx] = useState(null)
  const mutation = useMutation({ mutationFn: () => feedbackApi.generateQuestions({ topic, difficulty, count: 5 }).then(r => r.data), onSuccess: d => { setQuestions(d.questions || []); setActiveIdx(null) }, onError: () => toast.error('Failed') })
  useEffect(() => { if (topic) mutation.mutate() }, [])
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Lightbulb size={15} style={{ color: '#fbbf24' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>AI Questions</span>
        </div>
        <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
          <select value={difficulty} onChange={e => setDifficulty(e.target.value)} style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.375rem', color: 'hsl(213,31%,91%)', padding: '0.2rem 0.4rem' }}>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(215,20%,55%)', padding: '2px' }}>
            <RefreshCw size={13} style={{ animation: mutation.isPending ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.625rem' }}>
        {mutation.isPending ? <p style={{ textAlign: 'center', padding: '2rem', color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>Generating...</p>
          : questions.length === 0 ? <p style={{ textAlign: 'center', padding: '2rem', color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>Click refresh to load questions.</p>
          : questions.map((q, i) => (
            <div key={i} onClick={() => setActiveIdx(activeIdx === i ? null : i)} style={{ marginBottom: '0.5rem', padding: '0.625rem 0.75rem', borderRadius: '0.5rem', cursor: 'pointer', background: activeIdx === i ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${activeIdx === i ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.06)'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                <p style={{ fontSize: '0.78rem', color: 'hsl(213,31%,91%)', lineHeight: '1.4', flex: 1 }}>{q.question}</p>
                {q.category && <span style={{ fontSize: '0.65rem', color: '#a78bfa', background: 'rgba(139,92,246,0.15)', padding: '0.15rem 0.4rem', borderRadius: '4px', flexShrink: 0 }}>{q.category}</span>}
              </div>
              {activeIdx === i && q.hint && <p style={{ fontSize: '0.72rem', color: '#fbbf24', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)', lineHeight: '1.4' }}>💡 {q.hint}</p>}
            </div>
          ))}
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CallRoomPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const [sidePanel, setSidePanel] = useState('chat')
  const [callTime, setCallTime]   = useState(0)
  const [left, setLeft]           = useState(false)

  const { data: booking }     = useQuery({ queryKey: ['booking', bookingId], queryFn: () => bookingsApi.get(bookingId).then(r => r.data) })
  const { data: streamData, isLoading, error: streamError } = useQuery({ queryKey: ['streamToken', bookingId], queryFn: () => bookingsApi.getStreamToken(bookingId).then(r => r.data), retry: false })

  useEffect(() => { const t = setInterval(() => setCallTime(s => s + 1), 1000); return () => clearInterval(t) }, [])
  const fmt = s => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`
  const handleLeave = () => { setLeft(true); toast.success('Call ended.'); navigate(`/appointments/${bookingId}`) }

  if (isLoading) return (
    <div style={{ position: 'fixed', inset: 0, background: '#0a0a0f', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid transparent', borderTopColor: 'hsl(248,90%,66%)', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: 'hsl(215,20%,55%)' }}>Connecting...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0a0a0f', display: 'flex', flexDirection: 'column', zIndex: 1000 }}>

      {/* Top bar */}
      <div style={{ height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 1.25rem', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: '600', color: 'hsl(213,31%,91%)' }}>{booking?.topic || 'Interview Session'}</span>
          <span style={{ padding: '0.15rem 0.6rem', borderRadius: '9999px', fontSize: '0.7rem', background: 'rgba(52,211,153,0.15)', color: '#34d399', border: '1px solid rgba(52,211,153,0.2)' }}>● LIVE</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontFamily: 'monospace', fontSize: '0.875rem', color: 'hsl(215,20%,55%)' }}>{fmt(callTime)}</span>
          <div style={{ display: 'flex', gap: '0.375rem' }}>
            {[{ id: 'chat', icon: <MessageSquare size={14} />, label: 'Chat' }, { id: 'questions', icon: <Lightbulb size={14} />, label: 'Questions' }].map(({ id, icon, label }) => (
              <button key={id} onClick={() => setSidePanel(p => p === id ? null : id)} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', padding: '0.35rem 0.625rem', borderRadius: '0.375rem', border: '1px solid', borderColor: sidePanel === id ? 'rgba(139,92,246,0.4)' : 'rgba(255,255,255,0.08)', background: sidePanel === id ? 'rgba(139,92,246,0.15)' : 'transparent', color: sidePanel === id ? '#a78bfa' : 'hsl(215,20%,55%)', cursor: 'pointer', fontSize: '0.75rem' }}>
                {icon} {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {streamData && !left && !streamError
          ? <StreamVideoCall streamData={streamData} onLeave={handleLeave} />
          : <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', background: '#0d0d14' }}>
              {streamError
                ? <><p style={{ color: '#f87171' }}>⚠️ Stream connection failed</p><p style={{ color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>Check STREAM_API_KEY + STREAM_API_SECRET in .env</p><button onClick={handleLeave} style={{ padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', marginTop: '0.5rem' }}>Leave</button></>
                : <p style={{ color: 'hsl(215,20%,55%)' }}>Loading stream...</p>}
            </div>
        }

        {sidePanel && (
          <div style={{ width: '300px', flexShrink: 0, display: 'flex', flexDirection: 'column', background: 'hsl(222,47%,7%)', borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ padding: '0.625rem 0.75rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
              {['chat', 'questions'].map(id => (
                <button key={id} onClick={() => setSidePanel(id)} style={{ padding: '0.3rem 0.75rem', borderRadius: '0.375rem', border: 'none', fontSize: '0.75rem', fontWeight: sidePanel === id ? '600' : '400', cursor: 'pointer', background: sidePanel === id ? 'rgba(139,92,246,0.2)' : 'transparent', color: sidePanel === id ? '#a78bfa' : 'hsl(215,20%,55%)', textTransform: 'capitalize' }}>{id}</button>
              ))}
              <button onClick={() => setSidePanel(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(215,20%,45%)', padding: '2px' }}><X size={14} /></button>
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              {sidePanel === 'chat'
                ? <StreamChatPanel streamData={streamData} bookingId={bookingId} />
                : <AIQuestionsPanel topic={booking?.topic || 'Software Engineering'} />
              }
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        .str-video__participant-view { background: #111118 !important; border-radius: 0.75rem !important; }
        .str-video__participant-view video { object-fit: cover !important; }
        .str-video__call-controls { display: none !important; }
      `}</style>
    </div>
  )
}

function CtrlBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} title={label} style={{ width: '48px', height: '48px', borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', background: active ? 'rgba(255,255,255,0.15)' : 'rgba(239,68,68,0.25)', color: active ? 'white' : '#f87171', transition: 'all 0.15s' }}>
      {icon}
    </button>
  )
}