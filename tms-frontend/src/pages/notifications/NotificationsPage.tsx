import { useEffect, useState } from 'react'
import { Bell, BellOff, CheckCheck } from 'lucide-react'
import { listNotifications, markAllRead, markRead } from '../../api/notifications'
import { useToast } from '../../context/ToastContext'
import type { NotificationItem } from '../../types'

export function NotificationsPage() {
  const toast = useToast()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const load = async (p: number) => {
    setLoading(true)
    try {
      const r = await listNotifications({ page: p, limit: 20 })
      setItems(r.notifications ?? [])
      setTotalPages(r.pagination?.totalPages ?? 1)
    } catch (err) { toast.error((err as Error).message) } finally { setLoading(false) }
  }
  useEffect(() => { load(page) }, [page])

  const onRead = async (id: string) => {
    try { await markRead(id); setItems((arr) => arr.map((n) => n.id === id ? { ...n, isRead: true } : n)) } catch { /* ignore */ }
  }
  const onReadAll = async () => {
    try {
      await markAllRead()
      setItems((arr) => arr.map((n) => ({ ...n, isRead: true })))
      toast.success('All notifications marked as read')
    } catch (err) { toast.error((err as Error).message) }
  }

  return (
    <div data-testid="notifications-page">
      <div className="page-header">
        <h1>Notifications</h1>
        <button className="btn btn-secondary" onClick={onReadAll} data-testid="read-all-btn">
          <CheckCheck size={14} /> Mark all as read
        </button>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : items.length === 0 ? (
        <div className="empty">
          <BellOff size={48} />
          <h3>You're all caught up</h3>
          <p>New notifications will appear here.</p>
        </div>
      ) : (
        <>
          <div className="card" style={{ overflow: 'hidden' }}>
            {items.map((n) => (
              <div
                key={n.id}
                className={`notif-item ${n.isRead ? '' : 'unread'}`}
                onClick={() => !n.isRead && onRead(n.id)}
                data-testid={`notif-${n.id}`}
              >
                <div className="notif-icon"><Bell size={16} /></div>
                <div className="notif-body">
                  <div className="notif-title">{n.title}</div>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">{new Date(n.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          )}
        </>
      )}
    </div>
  )
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  const nums: number[] = []
  for (let i = 1; i <= totalPages; i++) nums.push(i)
  return (
    <div className="pagination" data-testid="pagination">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1}>‹</button>
      {nums.map((n) => (
        <button key={n} onClick={() => onChange(n)} className={n === page ? 'active' : ''}>{n}</button>
      ))}
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages}>›</button>
    </div>
  )
}
