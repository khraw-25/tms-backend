import type { ApiError, ApiResponse } from '../types'
import { fireNetworkError, fireNetworkOk, isNetworkError } from '../context/NetworkContext'

const API_BASE = (import.meta.env.VITE_API_URL as string) || '/api/v1'

let accessToken: string | null = null
let onUnauthorized: (() => void) | null = null
let refreshPromise: Promise<string | null> | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
  if (token) localStorage.setItem('tl_token', token)
  else localStorage.removeItem('tl_token')
}
export function getAccessToken(): string | null {
  if (!accessToken) accessToken = localStorage.getItem('tl_token')
  return accessToken
}
export function setOnUnauthorized(cb: () => void) {
  onUnauthorized = cb
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
    if (!res.ok) return null
    const json = (await res.json()) as ApiResponse<{ accessToken: string }>
    const token = json.data?.accessToken
    if (token) setAccessToken(token)
    return token ?? null
  } catch {
    return null
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    })
  } catch (e) {
    if (isNetworkError(e)) {
      fireNetworkError()
      // Throw a generic, swallowed-by-toast message — the offline overlay handles UX.
      throw new Error('NETWORK_OFFLINE')
    }
    throw e
  }

  // Successful network round-trip — clear offline flag if it was set
  fireNetworkOk()

  if (res.status === 401 && retry && !path.includes('/auth/refresh') && !path.includes('/auth/login') && !path.includes('/auth/register')) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null })
    }
    const newToken = await refreshPromise
    if (newToken) return apiRequest<T>(path, options, false)
    onUnauthorized?.()
    throw new Error('Session expired')
  }

  const json = await res.json().catch(() => ({} as ApiResponse<T> | ApiError))

  if (!res.ok) {
    const err = json as ApiError
    const detail = formatErrors(err.errors)
    throw new Error(detail || err.message || res.statusText || 'Request failed')
  }
  return (json as ApiResponse<T>).data
}

function formatErrors(errors: ApiError['errors']): string | null {
  if (!errors) return null
  if (typeof errors === 'string') return errors
  if (Array.isArray(errors) && errors.length) {
    return errors.map((e) => (e.field ? `${e.field}: ${e.message}` : e.message)).join('. ')
  }
  return null
}

export { API_BASE }
