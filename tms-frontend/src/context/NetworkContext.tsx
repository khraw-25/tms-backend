import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Wifi, WifiOff } from 'lucide-react'

interface NetworkContextValue {
  online: boolean
  /** Mark the app as offline due to a fetch network error (ENOTFOUND, Failed to fetch...). */
  reportNetworkError: () => void
  /** Mark the app back online (called after any successful fetch). */
  reportNetworkOk: () => void
}

const NetworkContext = createContext<NetworkContextValue | undefined>(undefined)

const NETWORK_PATTERNS = [
  /failed\s+to\s+fetch/i,
  /networkerror/i,
  /enotfound/i,
  /econnrefused/i,
  /econnreset/i,
  /network\s+request\s+failed/i,
  /load\s+failed/i,
]

export function isNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true // fetch network failures throw TypeError
  const msg = (err as { message?: string })?.message ?? ''
  return NETWORK_PATTERNS.some((r) => r.test(msg))
}

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState<boolean>(() => navigator.onLine)
  const [justReconnected, setJustReconnected] = useState(false)
  const reconnectTimer = useRef<number | null>(null)

  useEffect(() => {
    const goOnline = () => {
      setOnline(true)
      setJustReconnected(true)
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current)
      reconnectTimer.current = window.setTimeout(() => setJustReconnected(false), 3200)
    }
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current)
    }
  }, [])

  const reportNetworkError = () => {
    if (online) setOnline(false)
  }
  const reportNetworkOk = () => {
    if (!online) {
      setOnline(true)
      setJustReconnected(true)
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current)
      reconnectTimer.current = window.setTimeout(() => setJustReconnected(false), 3200)
    }
  }

  return (
    <NetworkContext.Provider value={{ online, reportNetworkError, reportNetworkOk }}>
      <div className={!online ? 'offline-dim' : undefined}>{children}</div>

      {!online && (
        <div className="offline-overlay" data-testid="offline-overlay" role="status" aria-live="polite">
          <div className="offline-pill" data-testid="offline-pill">
            <WifiOff size={16} />
            You are offline — we’ll reconnect automatically
          </div>
        </div>
      )}

      {online && justReconnected && (
        <div
          style={{
            position: 'fixed', top: 24, left: '50%', transform: 'translateX(-50%)',
            zIndex: 3100,
          }}
          data-testid="back-online-banner"
          role="status"
          aria-live="polite"
        >
          <div className="offline-pill">
            <Wifi size={16} />
            You are back online
          </div>
        </div>
      )}
    </NetworkContext.Provider>
  )
}

export function useNetwork() {
  const ctx = useContext(NetworkContext)
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider')
  return ctx
}

// Module-level setter the API client can call without React context
let externalReportError: (() => void) | null = null
let externalReportOk: (() => void) | null = null

export function bindNetworkReporters(onErr: () => void, onOk: () => void) {
  externalReportError = onErr
  externalReportOk = onOk
}
export function fireNetworkError() { externalReportError?.() }
export function fireNetworkOk() { externalReportOk?.() }
