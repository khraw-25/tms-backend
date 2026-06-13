import { apiRequest, setAccessToken } from './client'
import type { AuthUser, Session, User } from '../types'

export interface AuthResult {
  user: AuthUser
  accessToken: string
}
export interface TwoFactorChallenge {
  twoFactorRequired: true
  tempToken: string
}

export async function register(data: {
  email: string; username: string; password: string; firstName: string; lastName: string
}): Promise<AuthResult> {
  const r = await apiRequest<AuthResult>('/auth/register', { method: 'POST', body: JSON.stringify(data) })
  setAccessToken(r.accessToken)
  return r
}

export async function login(identifier: string, password: string): Promise<AuthResult | TwoFactorChallenge> {
  const r = await apiRequest<AuthResult | TwoFactorChallenge>('/auth/login', {
    method: 'POST', body: JSON.stringify({ identifier, password }),
  })
  if ('twoFactorRequired' in r && r.twoFactorRequired) return r
  const auth = r as AuthResult
  setAccessToken(auth.accessToken)
  return auth
}

export async function verifyTwoFactor(tempToken: string, otp: string): Promise<AuthResult> {
  const r = await apiRequest<AuthResult>('/auth/two-factor/verify', {
    method: 'POST', body: JSON.stringify({ tempToken, otp }),
  })
  setAccessToken(r.accessToken)
  return r
}
export const resendTwoFactor = (tempToken: string) =>
  apiRequest<null>('/auth/two-factor/resend', { method: 'POST', body: JSON.stringify({ tempToken }) })

export async function logout() {
  try { await apiRequest<null>('/auth/logout', { method: 'POST' }) } catch { /* noop */ }
  setAccessToken(null)
}

export const requestPasswordReset = (email: string) =>
  apiRequest<null>('/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) })
export const confirmPasswordReset = (email: string, otp: string, newPassword: string) =>
  apiRequest<null>('/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) })

export const sendEmailVerification = () =>
  apiRequest<null>('/auth/email/send', { method: 'POST' })
export const verifyEmail = (otp: string) =>
  apiRequest<null>('/auth/email/verify', { method: 'POST', body: JSON.stringify({ otp }) })

export const getSessions = () => apiRequest<Session[]>('/auth/sessions')
export const revokeSession = (id: string) => apiRequest<null>(`/auth/sessions/${id}`, { method: 'DELETE' })
export const logoutAll = () => apiRequest<null>('/auth/logout-all', { method: 'POST' })

export const enableTwoFactor = () => apiRequest<null>('/auth/two-factor/enable', { method: 'POST' })
export const disableTwoFactor = (otp: string) =>
  apiRequest<null>('/auth/two-factor/disable', { method: 'POST', body: JSON.stringify({ otp }) })

export const getCurrentUser = () => apiRequest<User>('/users/me')
