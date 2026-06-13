import { useState } from 'react'
import { Link } from 'react-router-dom'
import { confirmPasswordReset, requestPasswordReset } from '../../api/auth'
import { useToast } from '../../context/ToastContext'

export function ForgotPasswordPage() {
  const toast = useToast()
  const [step, setStep] = useState<'request' | 'confirm'>('request')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await requestPasswordReset(email)
      toast.success('If the email exists, a reset code was sent.')
      setStep('confirm')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Request failed')
    } finally { setBusy(false) }
  }

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await confirmPasswordReset(email, otp, newPassword)
      toast.success('Password reset successful')
      setStep('request')
      setEmail(''); setOtp(''); setNewPassword('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed')
    } finally { setBusy(false) }
  }

  return (
    <>
      <h1 className="auth-title">Forgot password</h1>
      <p className="auth-subtitle">{step === 'request' ? 'We will email you a reset code.' : 'Enter the code we sent.'}</p>

      {step === 'request' ? (
        <form onSubmit={requestReset} data-testid="forgot-request">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="forgot-email" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Sending...' : 'Send reset code'}
          </button>
        </form>
      ) : (
        <form onSubmit={submitReset} data-testid="forgot-confirm">
          <div className="field">
            <label htmlFor="otp">Code</label>
            <input id="otp" className="input" value={otp} onChange={(e) => setOtp(e.target.value)} required data-testid="forgot-otp" />
          </div>
          <div className="field">
            <label htmlFor="newPassword">New password</label>
            <input id="newPassword" className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} data-testid="forgot-newpassword" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Resetting...' : 'Reset password'}
          </button>
        </form>
      )}
      <p className="auth-footer" style={{ marginTop: 18 }}>
        <Link to="/login">Back to sign in</Link>
      </p>
    </>
  )
}
