import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { GanttChartSquare, List as ListIcon, Kanban, Plus, Settings } from 'lucide-react'
import { listTasks } from '../../api/tasks'
import { getProject } from '../../api/projects'
import { KanbanBoard } from '../../components/tasks/KanbanBoard'
import { CreateTaskModal } from '../../components/tasks/CreateTaskModal'
import { TaskDetailModal } from '../../components/tasks/TaskDetailModal'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Project, Task, TaskPriority } from '../../types'

export function BoardPage() {
  const { organizationId = '', projectId = '' } = useParams()
  const { setCurrentOrgId, setCurrentProjectId } = useWorkspace()
  const navigate = useNavigate()
  const toast = useToast()
  const [tasks, setTasks] = useState<Task[]>([])
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all')
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'me'>('all')
  const [dueFilter, setDueFilter] = useState<'all' | 'overdue' | 'soon'>('all')

  const load = useCallback(async () => {
    if (!organizationId || !projectId) return
    setLoading(true)
    try {
      const [proj, list] = await Promise.all([
        getProject(organizationId, projectId),
        listTasks(organizationId, projectId),
      ])
      setProject(proj)
      setTasks(list.tasks ?? [])
    } catch (err) { toast.error((err as Error).message) } finally { setLoading(false) }
  }, [organizationId, projectId, toast])

  useEffect(() => {
    setCurrentOrgId(organizationId)
    setCurrentProjectId(projectId)
    load()
  }, [organizationId, projectId, setCurrentOrgId, setCurrentProjectId, load])

  const currentUserId = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('tl_user_id') ?? 'null') } catch { return null }
  }, [])

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (assigneeFilter === 'me' && t.assigneeId !== currentUserId) return false
      if (dueFilter === 'overdue') {
        if (!t.dueDate) return false
        if (new Date(t.dueDate) >= new Date()) return false
        if (t.status === 'DONE') return false
      }
      if (dueFilter === 'soon') {
        if (!t.dueDate) return false
        const diff = new Date(t.dueDate).getTime() - Date.now()
        if (diff < 0 || diff > 7 * 86400000) return false
      }
      return true
    })
  }, [tasks, priorityFilter, assigneeFilter, dueFilter, currentUserId])

  return (
    <div data-testid="board-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <Link to="/organizations">Workspaces</Link><span>/</span>
            <Link to={`/organizations/${organizationId}/projects`}>Projects</Link><span>/</span>
            <span>{project?.name ?? 'Project'}</span>
          </div>
          <h1>{project?.name ?? 'Board'}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/list`)} data-testid="view-list-btn">
            <ListIcon size={14} /> List
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/timeline`)} data-testid="view-timeline-btn">
            <GanttChartSquare size={14} /> Timeline
          </button>
          <button className="btn btn-secondary" data-testid="view-board-btn" disabled>
            <Kanban size={14} /> Board
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/settings`)} data-testid="project-settings-btn">
            <Settings size={14} />
          </button>
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)} data-testid="create-task-btn">
            <Plus size={14} strokeWidth={2.5} /> Create task
          </button>
        </div>
      </div>

      <div className="filters-bar">
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)} data-testid="filter-priority">
          <option value="all">All priorities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value as 'all' | 'me')} data-testid="filter-assignee">
          <option value="all">All assignees</option>
          <option value="me">Assigned to me</option>
        </select>
        <select value={dueFilter} onChange={(e) => setDueFilter(e.target.value as 'all' | 'overdue' | 'soon')} data-testid="filter-due">
          <option value="all">All due dates</option>
          <option value="overdue">Overdue</option>
          <option value="soon">Due this week</option>
        </select>
        {(priorityFilter !== 'all' || assigneeFilter !== 'all' || dueFilter !== 'all') && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setPriorityFilter('all'); setAssigneeFilter('all'); setDueFilter('all') }} data-testid="clear-filters">
            Clear filters
          </button>
        )}
        <span className="tl-muted" style={{ fontSize: 13, marginLeft: 'auto' }}>{filteredTasks.length} of {tasks.length} tasks</span>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : (
        <KanbanBoard
          tasks={filteredTasks}
          onTaskClick={(id) => setDetailId(id)}
          onChanged={load}
        />
      )}

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        orgId={organizationId}
        projectId={projectId}
        onCreated={() => { setCreateOpen(false); load() }}
      />

      <TaskDetailModal
        open={!!detailId}
        taskId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={load}
      />
    </div>
  )
}
