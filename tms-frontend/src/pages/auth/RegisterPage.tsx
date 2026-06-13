import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register, sendEmailVerification } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function RegisterPage() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', username: '', password: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
      await refreshUser()
      try { await sendEmailVerification() } catch { /* ignore */ }
      toast.success('Account created. Please verify your email.')
      navigate('/verify-email', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="auth-title">Create account</h1>
      <p className="auth-subtitle">Get started with TeamLab in seconds.</p>
      <form onSubmit={onSubmit} data-testid="register-form">
        {error && <p style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label htmlFor="firstName">First name</label>
            <input id="firstName" className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required data-testid="register-firstname" />
          </div>
          <div className="field">
            <label htmlFor="lastName">Last name</label>
            <input id="lastName" className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required data-testid="register-lastname" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" data-testid="register-email" />
        </div>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" className="input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required data-testid="register-username" />
          <span className="hint">Letters, numbers and underscores only.</span>
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} autoComplete="new-password" data-testid="register-password" />
          <span className="hint">Min 6 chars with uppercase, lowercase, number and special char.</span>
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={busy} data-testid="register-submit">
          {busy ? 'Creating...' : 'Create account'}
        </button>
      </form>
      <p className="auth-footer" style={{ marginTop: 18 }}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </>
  )
}
