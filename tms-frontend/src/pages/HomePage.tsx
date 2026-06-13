import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar, CheckCircle2, Clock, FolderKanban } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWorkspace } from '../context/WorkspaceContext'
import { listTasks } from '../api/tasks'
import { PriorityIcon } from '../components/ui/PriorityIcon'
import type { Task } from '../types'

export function HomePage() {
  const { user } = useAuth()
  const { organizations, projects, currentOrg } = useWorkspace()
  const [tasks, setTasks] = useState<Task[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    if (!currentOrg || projects.length === 0) { setTasks([]); return }
    Promise.all(projects.slice(0, 5).map((p) => listTasks(currentOrg.id, p.id).catch(() => ({ tasks: [] }))))
      .then((results) => {
        const all = results.flatMap((r) => r.tasks ?? [])
        const mine = all.filter((t) => t.assigneeId === user?.id && t.status !== 'DONE')
        setTasks(mine.slice(0, 8))
      })
  }, [currentOrg?.id, projects.length, user?.id])

  return (
    <div data-testid="home-page">
      <div className="page-header">
        <div>
          <h1>Good day, {user?.firstName ?? 'there'}</h1>
          <p className="tl-muted" style={{ marginTop: 4 }}>Here is what's happening across your workspace.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.4 }}>Workspaces</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{organizations.length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.4 }}>Projects</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{projects.length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.4 }}>Your open tasks</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{tasks.length}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3>Assigned to you</h3>
            <CheckCircle2 size={16} className="tl-muted" />
          </div>
          {tasks.length === 0 ? (
            <p className="tl-muted">No tasks assigned to you. Enjoy the calm.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {tasks.map((t) => {
                const proj = projects.find((p) => p.id === t.projectId)
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => currentOrg && proj && navigate(`/organizations/${currentOrg.id}/projects/${proj.id}/board`)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: '1px solid var(--color-border-soft)', borderRadius: 4, background: 'var(--color-surface)', cursor: 'pointer', textAlign: 'left' }}
                  >
                    <PriorityIcon priority={t.priority} />
                    <span style={{ flex: 1, fontSize: 14 }} className="tl-truncate">{t.title}</span>
                    <span className={`status-pill status-${t.status}`}>{t.status.replace('_', ' ')}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3>Projects</h3>
            <FolderKanban size={16} className="tl-muted" />
          </div>
          {projects.length === 0 ? (
            <p className="tl-muted">No projects in this workspace yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {projects.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link to={currentOrg ? `/organizations/${currentOrg.id}/projects/${p.id}/board` : '#'}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 4 }}>
                    <FolderKanban size={14} className="tl-muted" />
                    <span className="tl-truncate">{p.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 20, marginTop: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Clock size={24} className="tl-muted" />
        <div style={{ flex: 1 }}>
          <strong>Tip:</strong> Use the <kbd style={{ padding: '2px 6px', background: 'var(--color-bg-alt)', borderRadius: 4, fontSize: 12 }}>Create</kbd> button in the top bar to quickly add a project or task.
        </div>
        <Calendar size={20} className="tl-muted" />
      </div>
    </div>
  )
}
