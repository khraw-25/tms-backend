import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { resendTwoFactor, verifyTwoFactor } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

interface LocState { tempToken?: string }

export function TwoFactorPage() {
  const { state } = useLocation()
  const { refreshUser } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const tempToken = (state as LocState | null)?.tempToken ?? ''
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)

  if (!tempToken) {
    return (
      <>
        <h1 className="auth-title">Two-factor</h1>
        <p className="auth-subtitle">No active 2FA session. Please sign in again.</p>
        <button className="btn btn-primary" onClick={() => navigate('/login')} style={{ width: '100%' }}>Back to sign in</button>
      </>
    )
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await verifyTwoFactor(tempToken, otp.trim())
      await refreshUser()
      toast.success('Signed in')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '2FA failed')
    } finally { setBusy(false) }
  }

  const resend = async () => {
    setSending(true)
    try {
      await resendTwoFactor(tempToken)
      toast.success('Code resent')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Resend failed')
    } finally { setSending(false) }
  }

  return (
    <>
      <h1 className="auth-title">Two-factor authentication</h1>
      <p className="auth-subtitle">Enter the code we sent to your email.</p>
      <form onSubmit={submit} data-testid="2fa-form">
        <div className="field">
          <label htmlFor="otp">Verification code</label>
          <input id="otp" className="input" value={otp} onChange={(e) => setOtp(e.target.value)} required autoFocus inputMode="numeric" data-testid="2fa-otp" />
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy} data-testid="2fa-submit">
          {busy ? 'Verifying...' : 'Verify'}
        </button>
      </form>
      <p className="auth-footer" style={{ marginTop: 18 }}>
        <button className="btn-link" onClick={resend} disabled={sending} type="button">{sending ? 'Sending...' : 'Resend code'}</button>
      </p>
    </>
  )
}
