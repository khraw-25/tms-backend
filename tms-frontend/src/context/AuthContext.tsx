import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getCurrentUser, logout as apiLogout } from '../api/auth'
import { getAccessToken, setAccessToken, setOnUnauthorized } from '../api/client'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  loading: boolean
  refreshUser: () => Promise<void>
  signOut: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const token = getAccessToken()
    if (!token) { setUser(null); setLoading(false); return }
    try {
      const me = await getCurrentUser()
      setUser(me)
      // Persist user id for filter shortcuts ("Assigned to me", etc.)
      try { localStorage.setItem('tl_user_id', JSON.stringify(me.id)) } catch { /* ignore */ }
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    await apiLogout()
    setUser(null)
  }, [])

  useEffect(() => {
    setOnUnauthorized(() => {
      setAccessToken(null)
      setUser(null)
    })
    refreshUser()
  }, [refreshUser])

  const value = useMemo(() => ({ user, loading, refreshUser, signOut, setUser }), [user, loading, refreshUser, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
