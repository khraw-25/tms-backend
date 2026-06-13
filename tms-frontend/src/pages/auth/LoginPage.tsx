import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

interface LocationState { from?: { pathname?: string } }

export function LoginPage() {
  const { refreshUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = await login(identifier, password)
      if ('twoFactorRequired' in r && r.twoFactorRequired) {
        navigate('/two-factor', { state: { tempToken: r.tempToken } })
        return
      }
      await refreshUser()
      const dest = (location.state as LocationState | null)?.from?.pathname ?? '/'
      navigate(dest, { replace: true })
      toast.success('Welcome back!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="auth-title">Sign in</h1>
      <p className="auth-subtitle">Use your TeamLab account.</p>
      <form onSubmit={onSubmit} data-testid="login-form">
        {error && <p className="error" style={{ color: 'var(--color-danger)', marginBottom: 12 }}>{error}</p>}
        <div className="field">
          <label htmlFor="identifier">Email or username</label>
          <input id="identifier" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoFocus autoComplete="username" data-testid="login-identifier" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" data-testid="login-password" />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={busy} data-testid="login-submit">
          {busy ? 'Signing in...' : 'Continue'}
        </button>
      </form>
      <p className="auth-footer" style={{ marginTop: 18 }}>
        <Link to="/forgot-password" data-testid="forgot-link">Forgot password?</Link>
      </p>
      <p className="auth-footer">
        New here? <Link to="/register" data-testid="register-link">Create an account</Link>
      </p>
    </>
  )
}
