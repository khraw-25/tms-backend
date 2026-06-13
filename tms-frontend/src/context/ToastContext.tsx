import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react'

type ToastKind = 'info' | 'success' | 'error' | 'warning'

interface Toast { id: number; kind: ToastKind; message: string }

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void
  success: (m: string) => void
  info: (m: string) => void
  error: (m: string) => void
  warning: (m: string) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

// Patterns that should be treated as informational (not red errors)
const SOFT_PATTERNS = [
  /not a member/i,
  /not\s+(an?\s+)?(authori[sz]ed|allowed)/i,
  /do\s+not\s+have\s+permission/i,
  /permission\s+denied/i,
  /forbidden/i,
  /access\s+denied/i,
  /must\s+be\s+a\s+member/i,
]

// Patterns that indicate a network/offline issue — handled by the offline overlay, not a toast
const NETWORK_PATTERNS = [
  /failed\s+to\s+fetch/i,
  /networkerror/i,
  /enotfound/i,
  /econnrefused/i,
  /econnreset/i,
  /network\s+request\s+failed/i,
  /load\s+failed/i,
  /the\s+internet\s+connection.*lost/i,
]

function classify(message: string, requested: ToastKind): ToastKind | null {
  if (NETWORK_PATTERNS.some((r) => r.test(message))) return null // suppress – overlay handles it
  if (requested === 'error' && SOFT_PATTERNS.some((r) => r.test(message))) return 'info'
  return requested
}

// Trim long stack traces to a short, user-friendly first line
function humanize(message: string): string {
  if (!message) return 'Something went wrong'
  const firstLine = message.split('\n')[0].trim()
  return firstLine.length > 220 ? firstLine.slice(0, 217) + '...' : firstLine
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  // Keep dedupe map across renders — { messageKey: lastShownAt }
  const lastShownRef = useRef<Map<string, number>>(new Map())

  // Cleanup old dedup entries every 10 seconds
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now()
      const m = lastShownRef.current
      for (const [k, t] of m) if (now - t > 5000) m.delete(k)
    }, 10_000)
    return () => clearInterval(id)
  }, [])

  const notify = useCallback((messageRaw: string, kindIn: ToastKind = 'info') => {
    const message = humanize(messageRaw)
    const kind = classify(message, kindIn)
    if (!kind) return // network errors are silenced

    // Dedup window: identical kind+message within 1200ms is suppressed
    const key = `${kind}::${message}`
    const now = Date.now()
    const last = lastShownRef.current.get(key) ?? 0
    if (now - last < 1200) return
    lastShownRef.current.set(key, now)

    const id = now + Math.random()
    setToasts((arr) => [...arr, { id, kind, message }])
    setTimeout(() => setToasts((arr) => arr.filter((t) => t.id !== id)), 4000)
  }, [])

  const value = useMemo<ToastContextValue>(() => ({
    notify,
    success: (m: string) => notify(m, 'success'),
    info: (m: string) => notify(m, 'info'),
    error: (m: string) => notify(m, 'error'),
    warning: (m: string) => notify(m, 'warning'),
  }), [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container" data-testid="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`} data-testid={`toast-${t.kind}`}>
            <span className="toast-icon">
              {t.kind === 'success' && <CheckCircle2 size={18} />}
              {t.kind === 'info' && <Info size={18} />}
              {t.kind === 'warning' && <AlertTriangle size={18} />}
              {t.kind === 'error' && <XCircle size={18} />}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
