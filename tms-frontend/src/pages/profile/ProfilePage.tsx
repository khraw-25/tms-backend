import { useEffect, useState } from 'react'
import { Camera, CheckCircle2, LogOut, MailCheck, ShieldCheck, X } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { disableTwoFactor, enableTwoFactor, getSessions, logoutAll, revokeSession, sendEmailVerification, verifyEmail } from '../../api/auth'
import { changePassword, updateProfile, uploadAvatar } from '../../api/users'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useTheme, type ThemeMode } from '../../context/ThemeContext'
import type { Session } from '../../types'

type Tab = 'profile' | 'preferences' | 'security' | 'sessions'

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const { mode, setMode, resolved } = useTheme()
  const [tab, setTab] = useState<Tab>('profile')
  const [sessions, setSessions] = useState<Session[]>([])
  const [profile, setProfile] = useState({
    username: user?.username ?? '',
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    headline: user?.headline ?? '',
    bio: user?.bio ?? '',
    skills: user?.skills ?? [],
  })
  const [skillDraft, setSkillDraft] = useState('')
  const [passwords, setPasswords] = useState({ current: '', next: '' })
  const [twoFactorOtp, setTwoFactorOtp] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [verifyOtp, setVerifyOtp] = useState('')
  const [verifyStage, setVerifyStage] = useState<'idle' | 'sent'>('idle')

  useEffect(() => {
    if (!user) return
    setProfile({
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      headline: user.headline ?? '',
      bio: user.bio ?? '',
      skills: user.skills ?? [],
    })
  }, [user])

  useEffect(() => {
    if (tab === 'sessions') {
      getSessions().then(setSessions).catch((err) => toast.error(err.message))
    }
  }, [tab, toast])

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await updateProfile(profile)
      await refreshUser()
      toast.success('Profile updated')
    } catch (err) { toast.error((err as Error).message) } finally { setSavingProfile(false) }
  }

  const addSkill = () => {
    const s = skillDraft.trim()
    if (!s) return
    if (profile.skills.includes(s)) { setSkillDraft(''); return }
    setProfile({ ...profile, skills: [...profile.skills, s] })
    setSkillDraft('')
  }
  const removeSkill = (s: string) => setProfile({ ...profile, skills: profile.skills.filter((x) => x !== s) })

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPassword(true)
    try {
      await changePassword(passwords.current, passwords.next)
      toast.success('Password changed')
      setPasswords({ current: '', next: '' })
    } catch (err) { toast.error((err as Error).message) } finally { setSavingPassword(false) }
  }

  const onAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await uploadAvatar(file)
      await refreshUser()
      toast.success('Avatar updated')
    } catch (err) { toast.error((err as Error).message) }
  }

  const enable2FA = async () => {
    try {
      await enableTwoFactor()
      toast.success('2FA enabled. Check your email for the OTP.')
      await refreshUser()
    } catch (err) { toast.error((err as Error).message) }
  }
  const disable2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await disableTwoFactor(twoFactorOtp)
      setTwoFactorOtp('')
      await refreshUser()
      toast.success('2FA disabled')
    } catch (err) { toast.error((err as Error).message) }
  }

  const revoke = async (id: string) => {
    try { await revokeSession(id); setSessions((arr) => arr.filter((s) => s.id !== id)); toast.success('Session revoked') }
    catch (err) { toast.error((err as Error).message) }
  }

  const logoutAllDevices = async () => {
    if (!confirm('Sign out from all devices?')) return
    try { await logoutAll(); window.location.href = '/login' } catch (err) { toast.error((err as Error).message) }
  }

  const requestVerify = async () => {
    try { await sendEmailVerification(); setVerifyStage('sent'); toast.success('Verification code sent to your email.') }
    catch (err) { toast.error((err as Error).message) }
  }
  const confirmVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await verifyEmail(verifyOtp)
      await refreshUser()
      setVerifyOtp(''); setVerifyStage('idle')
      toast.success('Email verified.')
    } catch (err) { toast.error((err as Error).message) }
  }

  const fullName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()

  return (
    <div data-testid="profile-page">
      <div className="page-header">
        <h1>Profile</h1>
      </div>

      <div className="tabs">
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')} data-testid="tab-profile">Profile</button>
        <button className={tab === 'preferences' ? 'active' : ''} onClick={() => setTab('preferences')} data-testid="tab-preferences">Preferences</button>
        <button className={tab === 'security' ? 'active' : ''} onClick={() => setTab('security')} data-testid="tab-security">Security</button>
        <button className={tab === 'sessions' ? 'active' : ''} onClick={() => setTab('sessions')} data-testid="tab-sessions">Sessions</button>
      </div>

      {tab === 'profile' && (
        <form className="card" style={{ padding: 24, maxWidth: 720 }} onSubmit={saveProfile} data-testid="profile-form">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <Avatar src={user?.avatarUrl} name={fullName} size="xl" />
            <div style={{ flex: 1 }}>
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }} data-testid="avatar-upload-label">
                <Camera size={14} /> Change photo
                <input type="file" accept="image/*" onChange={onAvatarChange} style={{ display: 'none' }} data-testid="avatar-upload" />
              </label>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="tl-muted" style={{ fontSize: 13 }}>{user?.email}</span>
                {user?.isEmailVerified ? (
                  <span className="badge badge-success" data-testid="email-verified-badge">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                ) : (
                  <button type="button" className="btn btn-success btn-sm" onClick={requestVerify} data-testid="email-verify-send">
                    <MailCheck size={14} /> Verify email
                  </button>
                )}
              </div>
              {verifyStage === 'sent' && !user?.isEmailVerified && (
                <form onSubmit={confirmVerify} style={{ display: 'flex', gap: 8, marginTop: 10 }} data-testid="email-verify-form">
                  <input className="input" placeholder="6-digit code" value={verifyOtp} onChange={(e) => setVerifyOtp(e.target.value)} required data-testid="email-verify-otp" />
                  <button className="btn btn-primary btn-sm" type="submit" data-testid="email-verify-confirm">Confirm</button>
                </form>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label>First name</label>
              <input className="input" value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} data-testid="profile-firstname" />
            </div>
            <div className="field">
              <label>Last name</label>
              <input className="input" value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} data-testid="profile-lastname" />
            </div>
          </div>
          <div className="field">
            <label>Username</label>
            <input className="input" value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} data-testid="profile-username" />
          </div>
          <div className="field">
            <label>Headline</label>
            <input className="input" value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} placeholder="Product designer, software engineer..." data-testid="profile-headline" />
          </div>
          <div className="field">
            <label>Bio</label>
            <textarea className="textarea" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} rows={4} placeholder="A short summary about you, your interests, and what you're working on." data-testid="profile-bio" maxLength={500} />
            <span className="hint">{profile.bio.length}/500</span>
          </div>

          <div className="field">
            <label>Skills</label>
            <div className="chip-input" data-testid="skills-input">
              {profile.skills.map((s) => (
                <span key={s} className="chip" data-testid={`skill-chip-${s}`}>
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} aria-label={`Remove ${s}`} data-testid={`skill-remove-${s}`}>
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill() }
                  else if (e.key === 'Backspace' && !skillDraft && profile.skills.length) {
                    setProfile({ ...profile, skills: profile.skills.slice(0, -1) })
                  }
                }}
                onBlur={addSkill}
                placeholder={profile.skills.length ? 'Add another skill...' : 'e.g. React, Product, SQL — press Enter'}
                data-testid="skill-input"
              />
            </div>
            <span className="hint">Press Enter or comma to add. Click × to remove.</span>
          </div>

          <button className="btn btn-primary" disabled={savingProfile} type="submit" data-testid="profile-save">
            {savingProfile ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      )}

      {tab === 'preferences' && (
        <div className="card" style={{ padding: 24, maxWidth: 640 }} data-testid="preferences-section">
          <h3 style={{ marginBottom: 16 }}>Appearance</h3>
          <p className="tl-muted" style={{ fontSize: 13, marginBottom: 16 }}>
            Currently using <strong>{resolved}</strong> theme.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {(['light', 'dark', 'auto'] as ThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`card`}
                style={{
                  padding: 16,
                  cursor: 'pointer',
                  textAlign: 'left',
                  border: mode === m ? '2px solid var(--color-primary)' : '1px solid var(--color-border-soft)',
                  background: mode === m ? 'var(--color-primary-subtle)' : 'var(--color-surface)',
                }}
                data-testid={`theme-${m}`}
              >
                <div style={{ fontWeight: 600, textTransform: 'capitalize', marginBottom: 4 }}>{m === 'auto' ? 'System' : m}</div>
                <div className="tl-muted" style={{ fontSize: 12 }}>
                  {m === 'light' && 'Cream + blue daytime palette'}
                  {m === 'dark' && 'Reduced glare for late hours'}
                  {m === 'auto' && 'Follow your OS preference'}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
          <form className="card" style={{ padding: 24 }} onSubmit={savePassword} data-testid="password-form">
            <h3 style={{ marginBottom: 12 }}>Change password</h3>
            <div className="field">
              <label>Current password</label>
              <input className="input" type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} required data-testid="current-password" />
            </div>
            <div className="field">
              <label>New password</label>
              <input className="input" type="password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} required minLength={6} data-testid="new-password" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={savingPassword} data-testid="password-save">
              {savingPassword ? 'Saving...' : 'Update password'}
            </button>
          </form>

          <div className="card" style={{ padding: 24 }} data-testid="2fa-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <ShieldCheck size={18} className="tl-muted" />
              <h3>Two-factor authentication</h3>
            </div>
            <p className="tl-muted" style={{ fontSize: 13, marginBottom: 16 }}>
              {user?.twoFactorEnabled
                ? 'Two-factor authentication is currently enabled. You will be asked for a one-time code at every sign-in.'
                : 'Add an extra layer of security to your account. We send a code by email at sign-in.'}
            </p>
            {!user?.twoFactorEnabled ? (
              <button className="btn btn-primary" onClick={enable2FA} data-testid="enable-2fa">
                Enable two-factor authentication
              </button>
            ) : (
              <form onSubmit={disable2FA}>
                <div className="field">
                  <label>Enter the code we email you to disable</label>
                  <input className="input" value={twoFactorOtp} onChange={(e) => setTwoFactorOtp(e.target.value)} required data-testid="disable-2fa-otp" />
                </div>
                <button className="btn btn-danger" type="submit" data-testid="disable-2fa">
                  Disable two-factor authentication
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="card" style={{ padding: 24, maxWidth: 720 }} data-testid="sessions-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3>Active sessions</h3>
            <button className="btn btn-danger btn-sm" onClick={logoutAllDevices} data-testid="signout-all">
              <LogOut size={14} /> Sign out everywhere
            </button>
          </div>
          {sessions.length === 0 ? (
            <p className="tl-muted">No active sessions.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {sessions.map((s) => (
                <li key={s.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--color-border-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.deviceName ?? 'Unknown device'} {s.current && <span className="badge badge-success" style={{ marginLeft: 6 }}>Current</span>}</div>
                    <div className="tl-muted" style={{ fontSize: 12 }}>{s.ipaddress ?? ''} · {new Date(s.lastUsedAt ?? s.createdAt).toLocaleString()}</div>
                  </div>
                  {!s.current && (
                    <button className="btn btn-ghost btn-sm" onClick={() => revoke(s.id)}>Revoke</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
