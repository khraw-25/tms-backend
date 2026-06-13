import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { listProjects } from '../../api/projects'
import { listTasks } from '../../api/tasks'
import { useToast } from '../../context/ToastContext'
import type { Task, TaskStatus } from '../../types'

interface DayTasks { date: Date; tasks: Task[]; otherMonth: boolean; isToday: boolean }

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarPage() {
  const { organizationId = '' } = useParams()
  const toast = useToast()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<Task[]>([])
  const [cursor, setCursor] = useState(new Date())
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all')

  useEffect(() => {
    if (!organizationId) return
    (async () => {
      try {
        const ps = await listProjects(organizationId)
        const all = await Promise.all((ps.projects ?? []).map((p) => listTasks(organizationId, p.id).catch(() => ({ tasks: [] }))))
        setTasks(all.flatMap((r) => r.tasks ?? []))
      } catch (err) { toast.error((err as Error).message) }
    })()
  }, [organizationId, toast])

  const month = cursor.getMonth()
  const year = cursor.getFullYear()

  const days = useMemo<DayTasks[]>(() => {
    const firstOfMonth = new Date(year, month, 1)
    const startOffset = firstOfMonth.getDay()
    const start = new Date(year, month, 1 - startOffset)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const out: DayTasks[] = []

    const filtered = tasks.filter((t) => statusFilter === 'all' || t.status === statusFilter)

    for (let i = 0; i < 42; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      d.setHours(0, 0, 0, 0)
      const dayTasks = filtered.filter((t) => {
        if (!t.dueDate) return false
        const td = new Date(t.dueDate)
        return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth() && td.getDate() === d.getDate()
      })
      out.push({
        date: d,
        tasks: dayTasks,
        otherMonth: d.getMonth() !== month,
        isToday: d.getTime() === today.getTime(),
      })
    }
    return out
  }, [year, month, tasks, statusFilter])

  return (
    <div data-testid="calendar-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>Calendar</span></div>
          <h1>Calendar</h1>
        </div>
      </div>

      <div className="filters-bar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | TaskStatus)} data-testid="filter-status">
          <option value="all">All statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
        </select>
        <span className="tl-muted" style={{ fontSize: 13 }}>{tasks.filter((t) => t.dueDate).length} task{tasks.filter((t) => t.dueDate).length === 1 ? '' : 's'} with due dates</span>
      </div>

      <div className="calendar">
        <div className="calendar-header">
          <h3>{cursor.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date(year, month - 1, 1))} data-testid="cal-prev">
              <ChevronLeft size={16} />
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setCursor(new Date())} data-testid="cal-today">Today</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date(year, month + 1, 1))} data-testid="cal-next">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {DOW.map((d) => <div key={d} className="calendar-dow">{d}</div>)}
          {days.map((d) => (
            <div key={d.date.toISOString()} className={`calendar-day ${d.otherMonth ? 'other-month' : ''} ${d.isToday ? 'today' : ''}`}>
              <span className="day-number">{d.date.getDate()}</span>
              {d.tasks.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className={`calendar-task status-${t.status}`}
                  onClick={() => navigate(`/organizations/${organizationId}/projects/${t.projectId}/board`)}
                  title={t.title}
                  data-testid={`cal-task-${t.id}`}
                >
                  {t.title}
                </div>
              ))}
              {d.tasks.length > 4 && (
                <div className="tl-muted" style={{ fontSize: 10, padding: '0 4px' }}>+{d.tasks.length - 4} more</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
