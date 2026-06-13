import { useEffect, useRef } from 'react'
import { getAccessToken } from '../api/client'

const API_BASE = (import.meta.env.VITE_API_URL as string) || '/api/v1'

interface UseNotificationStreamOptions {
  onMessage: (data: unknown) => void
  enabled?: boolean
}

/**
 * Subscribes to the backend SSE notification stream and invokes
 * onMessage for every event. Reconnects automatically if the connection drops.
 */
export function useNotificationStream({ onMessage, enabled = true }: UseNotificationStreamOptions) {
  const handlerRef = useRef(onMessage)
  handlerRef.current = onMessage

  useEffect(() => {
    if (!enabled) return
    const token = getAccessToken()
    if (!token) return

    let cancelled = false
    let es: EventSource | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null

    const connect = () => {
      if (cancelled) return
      // EventSource cannot send Authorization header, so include token in query
      const url = `${API_BASE}/notifications/stream?token=${encodeURIComponent(token)}`
      es = new EventSource(url, { withCredentials: true })
      es.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data)
          handlerRef.current(data)
        } catch { /* ignore */ }
      }
      es.onerror = () => {
        es?.close()
        es = null
        if (!cancelled) retryTimer = setTimeout(connect, 5000)
      }
    }

    connect()

    return () => {
      cancelled = true
      if (retryTimer) clearTimeout(retryTimer)
      es?.close()
    }
  }, [enabled])
}
