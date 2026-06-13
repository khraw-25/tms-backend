import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { listProjects } from '../../api/projects'
import { listTasks } from '../../api/tasks'
import { useToast } from '../../context/ToastContext'
import type { Project, Task, TaskPriority, TaskStatus } from '../../types'

const STATUS_COLORS: Record<TaskStatus, string> = {
  TODO: '#42526E',
  IN_PROGRESS: '#FF991F',
  DONE: '#00875A',
}
const PRIORITY_COLORS: Record<TaskPriority, string> = {
  HIGH: '#DE350B',
  MEDIUM: '#FF991F',
  LOW: '#00875A',
}

interface Slice { label: string; value: number; color: string }

function Donut({ slices, total, centerLabel }: { slices: Slice[]; total: number; centerLabel: string }) {
  const radius = 60
  const stroke = 18
  const circ = 2 * Math.PI * radius
  let offset = 0
  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg width={140} height={140} viewBox="0 0 140 140">
          <circle cx={70} cy={70} r={radius} fill="none" stroke="var(--color-bg-alt)" strokeWidth={stroke} />
          {total > 0 && slices.map((s, i) => {
            const dash = (s.value / total) * circ
            const seg = (
              <circle
                key={i}
                cx={70} cy={70} r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={-offset}
              />
            )
            offset += dash
            return seg
          })}
        </svg>
        <div className="center"><span className="num">{total}</span><span className="lbl">{centerLabel}</span></div>
      </div>
      <div className="legend">
        {slices.map((s) => (
          <div key={s.label} className="legend-row">
            <span className="legend-dot" style={{ background: s.color }} />
            <span style={{ flex: 1 }}>{s.label}</span>
            <span style={{ fontWeight: 600 }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ReportsPage() {
  const { organizationId = '' } = useParams()
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    if (!organizationId) return
    (async () => {
      try {
        const ps = await listProjects(organizationId)
        setProjects(ps.projects ?? [])
        const all = await Promise.all((ps.projects ?? []).map((p) => listTasks(organizationId, p.id).catch(() => ({ tasks: [] }))))
        setTasks(all.flatMap((r) => r.tasks ?? []))
      } catch (err) { toast.error((err as Error).message) }
    })()
  }, [organizationId, toast])

  const statusSlices: Slice[] = useMemo(() => {
    const counts = { TODO: 0, IN_PROGRESS: 0, DONE: 0 } as Record<TaskStatus, number>
    tasks.forEach((t) => { counts[t.status]++ })
    return [
      { label: 'To Do', value: counts.TODO, color: STATUS_COLORS.TODO },
      { label: 'In Progress', value: counts.IN_PROGRESS, color: STATUS_COLORS.IN_PROGRESS },
      { label: 'Done', value: counts.DONE, color: STATUS_COLORS.DONE },
    ]
  }, [tasks])

  const prioritySlices: Slice[] = useMemo(() => {
    const counts = { HIGH: 0, MEDIUM: 0, LOW: 0 } as Record<TaskPriority, number>
    tasks.forEach((t) => { counts[t.priority]++ })
    return [
      { label: 'High', value: counts.HIGH, color: PRIORITY_COLORS.HIGH },
      { label: 'Medium', value: counts.MEDIUM, color: PRIORITY_COLORS.MEDIUM },
      { label: 'Low', value: counts.LOW, color: PRIORITY_COLORS.LOW },
    ]
  }, [tasks])

  const tasksPerProject = useMemo(() => {
    const max = Math.max(1, ...projects.map((p) => tasks.filter((t) => t.projectId === p.id).length))
    return projects.map((p) => {
      const list = tasks.filter((t) => t.projectId === p.id)
      const done = list.filter((t) => t.status === 'DONE').length
      return { name: p.name, total: list.length, done, max }
    })
  }, [projects, tasks])

  return (
    <div data-testid="reports-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>Reports</span></div>
          <h1>Reports & analytics</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700 }}>Total tasks</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{tasks.length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700 }}>Completed</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4, color: 'var(--color-success)' }}>{tasks.filter((t) => t.status === 'DONE').length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700 }}>In progress</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4, color: 'var(--color-warning)' }}>{tasks.filter((t) => t.status === 'IN_PROGRESS').length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="tl-muted" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700 }}>Overdue</div>
          <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4, color: 'var(--color-danger)' }}>{tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE').length}</div>
        </div>
      </div>

      <div className="report-grid">
        <div className="card report-card">
          <h3>By status</h3>
          <Donut slices={statusSlices} total={tasks.length} centerLabel="Tasks" />
        </div>
        <div className="card report-card">
          <h3>By priority</h3>
          <Donut slices={prioritySlices} total={tasks.length} centerLabel="Tasks" />
        </div>
        <div className="card report-card" style={{ gridColumn: 'span 2', minWidth: 0 }}>
          <h3>Tasks per project</h3>
          {tasksPerProject.length === 0 ? <p className="tl-muted">No projects yet.</p> : (
            <div className="bar-chart">
              {tasksPerProject.map((row) => (
                <div key={row.name} className="bar-row">
                  <span className="tl-truncate" title={row.name}>{row.name}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(row.total / row.max) * 100}%` }} />
                  </div>
                  <span style={{ textAlign: 'right' }}>{row.done}/{row.total}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
