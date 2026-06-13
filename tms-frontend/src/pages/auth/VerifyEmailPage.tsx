import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sendEmailVerification, verifyEmail } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function VerifyEmailPage() {
  const { user, refreshUser, signOut } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [otp, setOtp] = useState('')
  const [sending, setSending] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user?.isEmailVerified) navigate('/', { replace: true })
  }, [user?.isEmailVerified, navigate])

  // Send first OTP on mount (best-effort)
  useEffect(() => {
    let mounted = true
    const send = async () => {
      try { await sendEmailVerification() } catch { /* ignore */ }
      if (!mounted) return
    }
    send()
    return () => { mounted = false }
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await verifyEmail(otp.trim())
      await refreshUser()
      toast.success('Email verified')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setSending(true)
    try {
      await sendEmailVerification()
      toast.success('Code sent. Check your email.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <h1 className="auth-title">Verify your email</h1>
      <p className="auth-subtitle">
        We sent a 6-digit code to <strong>{user?.email}</strong>.
      </p>
      <form onSubmit={onSubmit} data-testid="verify-form">
        <div className="field">
          <label htmlFor="otp">Verification code</label>
          <input
            id="otp"
            className="input"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
            inputMode="numeric"
            pattern="\d{4,8}"
            autoFocus
            data-testid="verify-otp"
          />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy} data-testid="verify-submit">
          {busy ? 'Verifying...' : 'Verify'}
        </button>
      </form>
      <p className="auth-footer" style={{ marginTop: 18 }}>
        Didn't get it? <button type="button" className="btn-link" onClick={resend} disabled={sending} data-testid="resend-btn">{sending ? 'Sending...' : 'Resend code'}</button>
      </p>
      <p className="auth-footer">
        <button type="button" className="btn-link" onClick={() => signOut().then(() => navigate('/login'))}>Sign out</button>
      </p>
    </>
  )
}
