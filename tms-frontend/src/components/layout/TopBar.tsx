import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, User as UserIcon } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { useAuth } from '../../context/AuthContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { listNotifications } from '../../api/notifications'
import { useNotificationStream } from '../../hooks/useNotificationStream'

interface Props {
  onCreate?: () => void
  onToggleSidebar?: () => void
  sidebarCollapsed?: boolean
}

export function TopBar({ onCreate, onToggleSidebar, sidebarCollapsed }: Props) {
  const { user, signOut } = useAuth()
  const { currentOrg } = useWorkspace()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const refresh = useCallback(async () => {
    try {
      const r = await listNotifications({ limit: 1 })
      // Backend now returns unread count directly
      const u = (r as { unread?: number }).unread
      if (typeof u === 'number') setUnread(u)
      else {
        // Fallback: count unread in current page
        const list = r.notifications ?? []
        setUnread(list.filter((n) => !n.isRead).length)
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (!user) return
    refresh()
    const t = setInterval(refresh, 60000)
    return () => clearInterval(t)
  }, [user?.id, refresh])

  // Real-time SSE
  useNotificationStream({
    enabled: !!user,
    onMessage: () => setUnread((n) => n + 1),
  })

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [menuOpen])

  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() || user.username : ''

  return (
    <header className="topbar">
      {onToggleSidebar && (
        <button
          type="button"
          className="topbar-iconbtn topbar-menu-btn"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          data-testid="topbar-menu-btn"
        >
          {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      )}
      <div className="topbar-search">
        <Search className="topbar-search-icon" size={16} />
        <input className="input" placeholder="Search..." data-testid="topbar-search" />
      </div>

      <div className="topbar-actions">
        {currentOrg && onCreate && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onCreate} data-testid="topbar-create-btn">
            <Plus size={14} strokeWidth={2.5} />
            <span className="hide-mobile">Create</span>
          </button>
        )}

        <button
          type="button"
          className="topbar-iconbtn"
          onClick={() => { setUnread(0); navigate('/notifications') }}
          aria-label="Notifications"
          data-testid="topbar-notifications-btn"
        >
          <Bell size={18} />
          {unread > 0 && <span className="topbar-badge">{unread > 9 ? '9+' : unread}</span>}
        </button>

        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="topbar-iconbtn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="User menu"
            data-testid="topbar-user-menu"
          >
            <Avatar src={user?.avatarUrl} name={fullName} size="sm" />
          </button>

          {menuOpen && (
            <div className="menu-dropdown" role="menu" data-testid="user-menu-dropdown">
              <div className="menu-header">Account</div>
              <div style={{ padding: '4px 10px 8px', display: 'flex', gap: 8, alignItems: 'center' }}>
                <Avatar src={user?.avatarUrl} name={fullName} size="md" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }} className="tl-truncate">{fullName}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }} className="tl-truncate">{user?.email}</div>
                </div>
              </div>
              <div className="menu-divider" />
              <button className="menu-item" onClick={() => { setMenuOpen(false); navigate('/profile') }} data-testid="menu-profile">
                <UserIcon size={16} /> Profile
              </button>
              {currentOrg && (
                <button className="menu-item" onClick={() => { setMenuOpen(false); navigate(`/organizations/${currentOrg.id}/settings`) }} data-testid="menu-org-settings">
                  <Settings size={16} /> Workspace settings
                </button>
              )}
              <div className="menu-divider" />
              <button className="menu-item" onClick={() => { setMenuOpen(false); signOut().then(() => navigate('/login')) }} data-testid="menu-logout">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
