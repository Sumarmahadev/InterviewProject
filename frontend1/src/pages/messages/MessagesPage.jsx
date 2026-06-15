import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { StreamChat } from 'stream-chat'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { Send, MessageSquare, Search, Loader, AlertCircle } from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'
import toast from 'react-hot-toast'

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isToday(d)) return format(d, 'h:mm a')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMM d')
}

function Avatar({ name = '', size = 36 }) {
  const initials = (name.split(' ').map(n => n[0]).join('') || '?').toUpperCase().slice(0, 2)
  const colors = ['hsl(248,90%,56%)', 'hsl(160,60%,40%)', 'hsl(30,80%,50%)', 'hsl(330,70%,50%)', 'hsl(200,70%,45%)']
  const color  = colors[(name.charCodeAt(0) || 0) % colors.length]
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.33, fontWeight: '700', color: 'white', flexShrink: 0 }}>
      {initials}
    </div>
  )
}

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [client,        setClient] = useState(null)
  const [channels,      setChannels] = useState([])
  const [activeChannel, setActiveChannel] = useState(null)
  const [messages,      setMessages]      = useState([])
  const [input,         setInput]         = useState('')
  const [search,        setSearch]        = useState('')
  const [status,        setStatus]        = useState('connecting') // connecting | ready | error
  const [errorMsg,      setErrorMsg]      = useState('')
  const [sending,       setSending]       = useState(false)
  const myIdRef   = useRef(null)
  const bottomRef = useRef(null)
  const targetUserId = searchParams.get('user')

  // Step 1 — fetch Stream token from backend
  const { data: tokenData, error: tokenError } = useQuery({
    queryKey: ['stream-chat-token'],
    queryFn:  () => api.get('/calls/stream-token/').then(r => r.data),
    retry: 1,
  })

  // Step 2 — connect to Stream
  useEffect(() => {
    if (!tokenData) return
    if (tokenError) { setStatus('error'); setErrorMsg('Could not get Stream token.'); return }

    let chatClient = null

    const connect = async () => {
      try {
        // StreamChat.getInstance reuses existing connection
        chatClient = StreamChat.getInstance(tokenData.api_key)

        // Disconnect first if already connected as someone else
        if (chatClient.userID && chatClient.userID !== tokenData.user_id) {
          await chatClient.disconnectUser()
        }

        if (!chatClient.userID) {
          await chatClient.connectUser(
            { id: tokenData.user_id, name: tokenData.name },
            tokenData.token,
          )
        }

        myIdRef.current = tokenData.user_id
        setClient(chatClient)
        await refreshChannels(chatClient, tokenData.user_id)
        setStatus('ready')
      } catch (err) {
        console.error('Stream connect error:', err)
        setStatus('error')
        setErrorMsg(err.message || 'Connection failed')
      }
    }

    connect()

    return () => {
      chatClient?.disconnectUser().catch(() => {})
    }
  }, [tokenData])

  // Step 3 — open channel from ?user= param
  useEffect(() => {
    if (status !== 'ready' || !targetUserId || !client) return
    handleStartChannel(targetUserId)
  }, [status, targetUserId, client])

  const refreshChannels = async (chatClient, myId) => {
    try {
      const chs = await chatClient.queryChannels(
        { type: 'messaging', members: { $in: [myId] } },
        [{ last_message_at: -1 }],
        { watch: true, state: true, limit: 30 },
      )
      setChannels([...chs])
    } catch (err) {
      console.error('queryChannels error:', err)
    }
  }

  const handleStartChannel = async (userId) => {
    try {
      // Backend creates channel + registers both user names in Stream
      const { data } = await api.post(`/calls/start-channel/${userId}/`)
      const ch = client.channel(data.channel_type, data.channel_id)
      await openChannel(ch)
      await refreshChannels(client, myIdRef.current)
      setSearchParams({}) // clear ?user= from URL
    } catch (err) {
      toast.error('Could not open conversation: ' + (err.response?.data?.detail || err.message))
    }
  }

  const openChannel = async (ch) => {
    // Unsubscribe from previous
    if (activeChannel) activeChannel.off('message.new')

    await ch.watch()
    setActiveChannel(ch)
    setMessages([...ch.state.messages])
    ch.markRead().catch(() => {})

    ch.on('message.new', e => {
      setMessages(prev => [...prev, e.message])
      ch.markRead().catch(() => {})
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    })
  }

  const handleSend = async () => {
    if (!input.trim() || !activeChannel || sending) return
    setSending(true)
    try {
      await activeChannel.sendMessage({ text: input.trim() })
      setInput('')
    } catch {
      toast.error('Failed to send message.')
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const getPartnerName = (ch) => {
    const partner = Object.values(ch.state.members || {}).find(m => m.user_id !== myIdRef.current)
    return partner?.user?.name || 'Unknown'
  }

  const getLastMsg = (ch) => {
    const msgs = ch.state.messages
    return msgs.length > 0 ? msgs[msgs.length - 1] : null
  }

  const filtered = channels.filter(ch =>
    getPartnerName(ch).toLowerCase().includes(search.toLowerCase())
  )

  // ── Connecting state ──────────────────────────────────────────────────────
  if (status === 'connecting') return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px - 3rem)', flexDirection: 'column', gap: '1rem' }}>
      <Loader size={24} style={{ color: '#a78bfa', animation: 'spin 1s linear infinite' }} />
      <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.875rem' }}>Connecting to Stream Chat...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  // ── Error state ───────────────────────────────────────────────────────────
  if (status === 'error') return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px - 3rem)', flexDirection: 'column', gap: '1rem' }}>
      <AlertCircle size={28} style={{ color: '#f87171' }} />
      <p style={{ color: 'hsl(213,31%,91%)', fontWeight: '600' }}>Could not connect to messaging</p>
      <p style={{ color: 'hsl(215,20%,55%)', fontSize: '0.8rem', maxWidth: '320px', textAlign: 'center' }}>
        {errorMsg}
      </p>
      <p style={{ color: 'hsl(215,20%,45%)', fontSize: '0.75rem' }}>
        Check that STREAM_API_KEY and STREAM_API_SECRET are set in your .env
      </p>
    </div>
  )

  // ── Main UI ───────────────────────────────────────────────────────────────
  return (
    <div style={{ height: 'calc(100vh - 56px - 3rem)', display: 'flex', borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>

      {/* Sidebar */}
      <div style={{ width: '280px', flexShrink: 0, display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.06)', background: 'hsl(222,47%,7%)' }}>

        <div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <p style={{ fontWeight: '700', color: 'hsl(213,31%,91%)', fontSize: '1rem', marginBottom: '0.75rem' }}>Messages</p>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: '0.625rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(215,20%,45%)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
              style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '0.5rem', padding: '0.4rem 0.625rem 0.4rem 1.875rem', fontSize: '0.78rem', color: 'hsl(213,31%,91%)', outline: 'none', boxSizing: 'border-box' }} />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
              <MessageSquare size={28} style={{ color: 'hsl(215,20%,30%)', margin: '0 auto 0.75rem', display: 'block' }} />
              <p style={{ color: 'hsl(215,20%,45%)', fontSize: '0.8rem' }}>
                {channels.length === 0 ? 'No conversations yet' : 'No results'}
              </p>
              {channels.length === 0 && (
                <p style={{ color: 'hsl(215,20%,35%)', fontSize: '0.72rem', marginTop: '0.5rem', lineHeight: 1.5 }}>
                  Go to an interviewer's profile and click "Send a Message"
                </p>
              )}
            </div>
          ) : filtered.map(ch => {
            const name     = getPartnerName(ch)
            const last     = getLastMsg(ch)
            const unread   = ch.countUnread?.() || 0
            const isActive = activeChannel?.id === ch.id
            const isOwn    = last?.user?.id === myIdRef.current

            return (
              <button key={ch.id} onClick={() => openChannel(ch)} style={{ width: '100%', display: 'flex', gap: '0.625rem', alignItems: 'flex-start', padding: '0.875rem 1rem', border: 'none', cursor: 'pointer', textAlign: 'left', background: isActive ? 'rgba(139,92,246,0.12)' : 'transparent', borderLeft: isActive ? '2px solid hsl(248,90%,66%)' : '2px solid transparent', transition: 'all 0.15s' }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}>
                <div style={{ position: 'relative' }}>
                  <Avatar name={name} size={38} />
                  {unread > 0 && (
                    <span style={{ position: 'absolute', top: '-2px', right: '-2px', minWidth: '16px', height: '16px', borderRadius: '50%', background: 'hsl(248,90%,66%)', fontSize: '0.6rem', fontWeight: '700', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.15rem' }}>
                    <p style={{ fontSize: '0.825rem', fontWeight: unread > 0 ? '700' : '500', color: 'hsl(213,31%,91%)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {name}
                    </p>
                    {last && <span style={{ fontSize: '0.65rem', color: 'hsl(215,20%,45%)', flexShrink: 0, marginLeft: '0.375rem' }}>{formatTime(last.created_at)}</span>}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: unread > 0 ? 'hsl(213,31%,80%)' : 'hsl(215,20%,50%)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: unread > 0 ? '500' : '400' }}>
                    {last ? `${isOwn ? 'You: ' : ''}${last.text}` : 'No messages yet'}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Conversation */}
      {!activeChannel ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.875rem', background: 'hsl(222,47%,6%)' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(139,92,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MessageSquare size={24} style={{ color: '#a78bfa' }} />
          </div>
          <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)' }}>Your Messages</p>
          <p style={{ color: 'hsl(215,20%,50%)', fontSize: '0.875rem', textAlign: 'center', maxWidth: '260px', lineHeight: '1.5' }}>
            Select a conversation, or visit an interviewer's profile and click <strong style={{ color: '#a78bfa' }}>"Send a Message"</strong>.
          </p>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'hsl(222,47%,6%)' }}>
          {/* Header */}
          <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            <Avatar name={getPartnerName(activeChannel)} size={36} />
            <div>
              <p style={{ fontWeight: '600', color: 'hsl(213,31%,91%)', fontSize: '0.9rem' }}>{getPartnerName(activeChannel)}</p>
              <p style={{ fontSize: '0.72rem', color: '#34d399' }}>● Stream Chat · Real-time</p>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'hsl(215,20%,45%)', fontSize: '0.875rem' }}>
                <MessageSquare size={28} style={{ margin: '0 auto 0.75rem', display: 'block', color: 'hsl(215,20%,30%)' }} />
                No messages yet — say hello!
              </div>
            ) : messages.map((msg, i) => {
              const isOwn   = msg.user?.id === myIdRef.current
              const prev    = messages[i - 1]
              const showDate = !prev || format(new Date(prev.created_at), 'yyyy-MM-dd') !== format(new Date(msg.created_at), 'yyyy-MM-dd')
              const showName = !isOwn && (!prev || prev.user?.id !== msg.user?.id)

              return (
                <div key={msg.id}>
                  {showDate && (
                    <div style={{ textAlign: 'center', margin: '0.875rem 0 0.5rem' }}>
                      <span style={{ fontSize: '0.68rem', color: 'hsl(215,20%,40%)', background: 'rgba(255,255,255,0.04)', padding: '0.2rem 0.75rem', borderRadius: '9999px' }}>
                        {isToday(new Date(msg.created_at)) ? 'Today' : isYesterday(new Date(msg.created_at)) ? 'Yesterday' : format(new Date(msg.created_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: isOwn ? 'flex-end' : 'flex-start' }}>
                    {showName && (
                      <span style={{ fontSize: '0.68rem', color: 'hsl(215,20%,50%)', marginBottom: '0.2rem', paddingLeft: '0.25rem' }}>
                        {msg.user?.name}
                      </span>
                    )}
                    <div style={{ maxWidth: '68%', padding: '0.5rem 0.875rem', borderRadius: isOwn ? '1rem 1rem 0.25rem 1rem' : '1rem 1rem 1rem 0.25rem', background: isOwn ? 'hsl(248,90%,60%)' : 'rgba(255,255,255,0.08)', color: isOwn ? 'white' : 'hsl(213,31%,91%)', fontSize: '0.875rem', lineHeight: '1.5', wordBreak: 'break-word' }}>
                      {msg.text}
                    </div>
                    <span style={{ fontSize: '0.62rem', color: 'hsl(215,20%,38%)', marginTop: '0.15rem', padding: '0 0.25rem' }}>
                      {format(new Date(msg.created_at), 'h:mm a')}
                    </span>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '0.875rem 1rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.625rem', alignItems: 'flex-end', flexShrink: 0 }}>
            <textarea value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
              placeholder="Type a message... (Enter to send)" rows={1}
              style={{ flex: 1, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '0.75rem', padding: '0.625rem 0.875rem', fontSize: '0.875rem', color: 'hsl(213,31%,91%)', outline: 'none', resize: 'none', maxHeight: '120px', lineHeight: '1.5' }}
              onInput={e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px' }} />
            <button onClick={handleSend} disabled={!input.trim() || sending}
              style={{ width: '40px', height: '40px', borderRadius: '50%', border: 'none', background: input.trim() ? 'hsl(248,90%,66%)' : 'rgba(255,255,255,0.08)', cursor: input.trim() ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', color: input.trim() ? 'white' : 'hsl(215,20%,40%)', flexShrink: 0, transition: 'all 0.15s' }}>
              {sending ? <Loader size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Send size={15} />}
            </button>
          </div>
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
