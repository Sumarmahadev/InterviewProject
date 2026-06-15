import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/client'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Users, Calendar, MessageSquare,
  Briefcase, LogOut, Bell, ChevronRight, CreditCard, Lightbulb,
} from 'lucide-react'

const candidateNav = [
  { label: 'Dashboard',    icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Find Experts', icon: Users,           path: '/interviewers' },
  { label: 'Appointments', icon: Calendar,        path: '/appointments' },
  { label: 'AI Questions', icon: Lightbulb,       path: '/ai-questions' },
  { label: 'Messages',     icon: MessageSquare,   path: '/messages', badge: true },
  { label: 'Subscription', icon: CreditCard,      path: '/pricing' },
]

const interviewerNav = [
  { label: 'Dashboard',    icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Schedule',     icon: Calendar,        path: '/schedule' },
  { label: 'Candidates',   icon: Users,           path: '/candidates' },
  { label: 'AI Questions', icon: Lightbulb,       path: '/ai-questions' },
  { label: 'Earnings',     icon: Briefcase,       path: '/earnings' },
  { label: 'Messages',     icon: MessageSquare,   path: '/messages', badge: true },
]

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const { pathname }     = useLocation()
  const navigate         = useNavigate()
  const navItems = user?.role === 'interviewer' ? interviewerNav : candidateNav

  // Unread message count — refresh every 15s
  const { data: unread = 0 } = useQuery({
    queryKey: ['unread-messages'],
    queryFn:  () => api.get('/calls/inbox/unread/').then(r => r.data.unread),
    refetchInterval: 15000,
    enabled: !!user,
  })

  const handleLogout = async () => {
    await logout()
    toast.success('Logged out!')
    navigate('/login')
  }

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`.toUpperCase()

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'hsl(222,47%,5%)' }}>

      <aside style={{ width:'240px', flexShrink:0, display:'flex', flexDirection:'column', borderRight:'1px solid rgba(255,255,255,0.06)', background:'hsl(222,47%,7%)' }}>

        {/* Logo */}
        <div style={{ padding:'1.5rem 1.25rem', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
          <span className="gradient-text" style={{ fontSize:'1.2rem', fontWeight:'700' }}>InterviewPro</span>
          <p style={{ fontSize:'0.7rem', color:'hsl(215,20%,45%)', marginTop:'0.2rem', textTransform:'capitalize' }}>
            {user?.role} account
          </p>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'1rem 0.75rem', display:'flex', flexDirection:'column', gap:'2px' }}>
          {navItems.map(({ label, icon: Icon, path, badge }) => {
            const active    = pathname === path || (path !== '/dashboard' && pathname.startsWith(path + '/'))
            const showBadge = badge && unread > 0
            return (
              <Link key={path} to={path} style={{
                display:'flex', alignItems:'center', gap:'0.625rem',
                padding:'0.625rem 0.875rem', borderRadius:'0.5rem',
                fontSize:'0.875rem', fontWeight: active ? '600' : '400',
                textDecoration:'none',
                color:      active ? 'hsl(248,90%,75%)' : 'hsl(215,20%,55%)',
                background: active ? 'rgba(139,92,246,0.12)' : 'transparent',
                border:     active ? '1px solid rgba(139,92,246,0.2)' : '1px solid transparent',
                transition: 'all 0.15s',
              }}>
                <Icon size={16} />
                {label}
                {showBadge ? (
                  <span style={{ marginLeft:'auto', minWidth:'18px', height:'18px', borderRadius:'9999px', background:'hsl(248,90%,66%)', color:'white', fontSize:'0.6rem', fontWeight:'700', display:'flex', alignItems:'center', justifyContent:'center', padding:'0 4px' }}>
                    {unread > 9 ? '9+' : unread}
                  </span>
                ) : active ? (
                  <ChevronRight size={12} style={{ marginLeft:'auto' }} />
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* User + logout */}
        <div style={{ padding:'1rem 0.75rem', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.625rem', padding:'0.5rem', marginBottom:'0.25rem' }}>
            <div style={{ width:'32px', height:'32px', borderRadius:'50%', background:'hsl(248,90%,66%)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.75rem', fontWeight:'700', color:'white', flexShrink:0 }}>
              {initials}
            </div>
            <div style={{ minWidth:0 }}>
              <p style={{ fontSize:'0.8rem', fontWeight:'600', color:'hsl(213,31%,91%)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {user?.first_name} {user?.last_name}
              </p>
              <p style={{ fontSize:'0.7rem', color:'hsl(215,20%,45%)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {user?.email}
              </p>
            </div>
          </div>
          <button onClick={handleLogout} style={{ width:'100%', display:'flex', alignItems:'center', gap:'0.5rem', padding:'0.5rem 0.875rem', borderRadius:'0.5rem', border:'none', background:'transparent', cursor:'pointer', fontSize:'0.875rem', color:'hsl(215,20%,50%)', transition:'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.color='#f87171'; e.currentTarget.style.background='rgba(248,113,113,0.08)' }}
            onMouseLeave={e => { e.currentTarget.style.color='hsl(215,20%,50%)'; e.currentTarget.style.background='transparent' }}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <header style={{ height:'56px', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 1.5rem', borderBottom:'1px solid rgba(255,255,255,0.06)', background:'rgba(255,255,255,0.01)', flexShrink:0 }}>
          <h1 style={{ fontSize:'0.9rem', fontWeight:'600', color:'hsl(213,31%,91%)', textTransform:'capitalize' }}>
            {pathname.replace('/', '').replace(/-/g,' ').replace(/\/.*/,'') || 'Dashboard'}
          </h1>
          <Bell size={17} style={{ color:'hsl(215,20%,55%)', cursor:'pointer' }} />
        </header>
        <main style={{ flex:1, overflow:'auto', padding:'1.5rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
