import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

const schema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name: z.string().min(1, 'Required'),
  username: z.string().min(3, 'Min 3 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Min 8 characters'),
  password2: z.string(),
}).refine((d) => d.password === d.password2, {
  message: "Passwords don't match",
  path: ['password2'],
})

export default function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      await registerUser(data)
      toast.success('Account created!')
      navigate('/onboarding')
    } catch (err) {
      const errData = err.response?.data
      const msg = typeof errData === 'object' ? Object.values(errData).flat().join(', ') : 'Registration failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = { display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }
  const errStyle = { color: 'hsl(0, 63%, 50%)', fontSize: '0.75rem', marginTop: '0.25rem' }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Link to="/"><span className="gradient-text" style={{ fontSize: '1.5rem', fontWeight: '700' }}>InterviewPro</span></Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginTop: '1.5rem', marginBottom: '0.5rem' }}>Create your account</h1>
          <p style={{ color: 'hsl(215, 20%, 55%)' }}>Start your interview journey today</p>
        </div>

        <div className="glass glow" style={{ padding: '2rem' }}>
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={inputStyle}>First Name</label>
                <input {...register('first_name')} placeholder="John" className="input-field" />
                {errors.first_name && <p style={errStyle}>{errors.first_name.message}</p>}
              </div>
              <div>
                <label style={inputStyle}>Last Name</label>
                <input {...register('last_name')} placeholder="Doe" className="input-field" />
                {errors.last_name && <p style={errStyle}>{errors.last_name.message}</p>}
              </div>
            </div>

            <div>
              <label style={inputStyle}>Username</label>
              <input {...register('username')} placeholder="johndoe" className="input-field" />
              {errors.username && <p style={errStyle}>{errors.username.message}</p>}
            </div>

            <div>
              <label style={inputStyle}>Email</label>
              <input {...register('email')} type="email" placeholder="you@example.com" className="input-field" />
              {errors.email && <p style={errStyle}>{errors.email.message}</p>}
            </div>

            <div>
              <label style={inputStyle}>Password</label>
              <input {...register('password')} type="password" placeholder="••••••••" className="input-field" />
              {errors.password && <p style={errStyle}>{errors.password.message}</p>}
            </div>

            <div>
              <label style={inputStyle}>Confirm Password</label>
              <input {...register('password2')} type="password" placeholder="••••••••" className="input-field" />
              {errors.password2 && <p style={errStyle}>{errors.password2.message}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: '0.5rem' }}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'hsl(215, 20%, 55%)', marginTop: '1.5rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'hsl(248, 90%, 66%)', fontWeight: '500' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
