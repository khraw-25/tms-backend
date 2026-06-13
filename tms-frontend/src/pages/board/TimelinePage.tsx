import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Kanban, List as ListIcon } from 'lucide-react'
import { getProject } from '../../api/projects'
import { listTasks } from '../../api/tasks'
import { useToast } from '../../context/ToastContext'
import type { Project, Task } from '../../types'

const DAY_WIDTH = 40

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
function diffDays(a: Date, b: Date) { return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000) }

export function TimelinePage() {
  const { organizationId = '', projectId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    (async () => {
      try {
        const [p, t] = await Promise.all([
          getProject(organizationId, projectId),
          listTasks(organizationId, projectId),
        ])
        setProject(p)
        setTasks(t.tasks ?? [])
      } catch (err) { toast.error((err as Error).message) }
    })()
  }, [organizationId, projectId, toast])

  const { rangeStart, rangeEnd, days } = useMemo(() => {
    const today = startOfDay(new Date())
    let earliest = today
    let latest = new Date(today)
    latest.setDate(latest.getDate() + 30)

    tasks.forEach((t) => {
      const created = startOfDay(new Date(t.createdAt))
      const due = t.dueDate ? startOfDay(new Date(t.dueDate)) : null
      if (created < earliest) earliest = created
      if (due && due > latest) latest = due
    })

    // Pad
    earliest = new Date(earliest); earliest.setDate(earliest.getDate() - 2)
    latest = new Date(latest); latest.setDate(latest.getDate() + 2)

    const dayCount = diffDays(latest, earliest) + 1
    const arr: Date[] = []
    for (let i = 0; i < dayCount; i++) {
      const d = new Date(earliest)
      d.setDate(earliest.getDate() + i)
      arr.push(d)
    }
    return { rangeStart: earliest, rangeEnd: latest, days: arr }
  }, [tasks])

  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [tasks]
  )

  return (
    <div data-testid="timeline-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <Link to="/organizations">Workspaces</Link><span>/</span>
            <Link to={`/organizations/${organizationId}/projects`}>Projects</Link><span>/</span>
            <span>{project?.name ?? 'Project'}</span>
          </div>
          <h1>{project?.name ?? 'Timeline'} · Gantt</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/board`)}><Kanban size={14} /> Board</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/list`)}><ListIcon size={14} /> List</button>
        </div>
      </div>

      <div className="gantt">
        <div className="gantt-header" style={{ width: 240 + days.length * DAY_WIDTH }}>
          <div className="gantt-header-tasks">Task</div>
          <div className="gantt-header-dates">
            {days.map((d) => {
              const weekend = d.getDay() === 0 || d.getDay() === 6
              const first = d.getDate() === 1
              return (
                <div key={d.toISOString()} className={`gantt-date ${weekend ? 'weekend' : ''}`} style={{ width: DAY_WIDTH }}>
                  {first ? d.toLocaleString('default', { month: 'short' }) : d.getDate()}
                </div>
              )
            })}
          </div>
        </div>

        {sortedTasks.length === 0 ? (
          <div className="empty"><h3>No tasks yet</h3><p>Tasks will appear here as you create them.</p></div>
        ) : sortedTasks.map((t) => {
          const start = startOfDay(new Date(t.createdAt))
          const end = t.dueDate ? startOfDay(new Date(t.dueDate)) : start
          const left = Math.max(0, diffDays(start, rangeStart)) * DAY_WIDTH
          const width = Math.max(1, diffDays(end, start) + 1) * DAY_WIDTH - 4
          return (
            <div key={t.id} className="gantt-row" style={{ width: 240 + days.length * DAY_WIDTH }} data-testid={`gantt-row-${t.id}`}>
              <div className="gantt-row-title" title={t.title}>
                <span className={`status-pill status-${t.status}`} style={{ fontSize: 10 }}>{t.status.charAt(0)}</span>
                <span className="tl-truncate">{t.title}</span>
              </div>
              <div className="gantt-row-track">
                <div
                  className={`gantt-bar status-${t.status}`}
                  style={{ left, width }}
                  title={`${start.toLocaleDateString()} → ${end.toLocaleDateString()}`}
                >
                  {t.title}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <p className="tl-muted" style={{ fontSize: 12, marginTop: 8 }}>
        Bars span from task creation date to due date. Set a due date on tasks to extend the bar.
      </p>
    </div>
  )
}
