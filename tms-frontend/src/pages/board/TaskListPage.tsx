import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Kanban, List as ListIcon, Plus } from 'lucide-react'
import { listTasks } from '../../api/tasks'
import { getProject } from '../../api/projects'
import { CreateTaskModal } from '../../components/tasks/CreateTaskModal'
import { TaskDetailModal } from '../../components/tasks/TaskDetailModal'
import { Avatar } from '../../components/ui/Avatar'
import { PriorityIcon } from '../../components/ui/PriorityIcon'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Project, Task } from '../../types'

export function TaskListPage() {
  const { organizationId = '', projectId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { setCurrentOrgId, setCurrentProjectId } = useWorkspace()
  const [tasks, setTasks] = useState<Task[]>([])
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, list] = await Promise.all([
        getProject(organizationId, projectId),
        listTasks(organizationId, projectId),
      ])
      setProject(p)
      setTasks(list.tasks ?? [])
    } catch (err) { toast.error((err as Error).message) } finally { setLoading(false) }
  }, [organizationId, projectId, toast])

  useEffect(() => {
    setCurrentOrgId(organizationId)
    setCurrentProjectId(projectId)
    load()
  }, [organizationId, projectId, setCurrentOrgId, setCurrentProjectId, load])

  return (
    <div data-testid="list-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <Link to="/organizations">Workspaces</Link><span>/</span>
            <Link to={`/organizations/${organizationId}/projects`}>Projects</Link><span>/</span>
            <span>{project?.name ?? 'Project'}</span>
          </div>
          <h1>{project?.name ?? 'List'}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" disabled><ListIcon size={14} /> List</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/organizations/${organizationId}/projects/${projectId}/board`)}><Kanban size={14} /> Board</button>
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={14} strokeWidth={2.5} /> Create task</button>
        </div>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : (
        <div className="task-list" data-testid="task-list">
          <div className="task-list-row header">
            <span>ID</span>
            <span>Summary</span>
            <span>Status</span>
            <span>Priority</span>
            <span className="col-due">Due</span>
            <span>Assignee</span>
          </div>
          {tasks.map((t) => (
            <div key={t.id} className="task-list-row" onClick={() => setDetailId(t.id)} data-testid={`task-row-${t.id}`}>
              <span style={{ fontFamily: 'monospace', color: 'var(--color-text-muted)' }}>#{t.id.slice(0, 6)}</span>
              <span className="tl-truncate">{t.title}</span>
              <span><span className={`status-pill status-${t.status}`}>{t.status.replace('_', ' ')}</span></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><PriorityIcon priority={t.priority} withLabel /></span>
              <span className="col-due">{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}</span>
              <span>{t.assignee ? <Avatar src={t.assignee.avatarUrl} name={`${t.assignee.firstName} ${t.assignee.lastName}`} size="sm" /> : '—'}</span>
            </div>
          ))}
          {tasks.length === 0 && <div className="empty"><h3>No tasks yet</h3><p>Create your first task to get started.</p></div>}
        </div>
      )}

      <CreateTaskModal open={createOpen} onClose={() => setCreateOpen(false)} orgId={organizationId} projectId={projectId} onCreated={() => { setCreateOpen(false); load() }} />
      <TaskDetailModal open={!!detailId} taskId={detailId} onClose={() => setDetailId(null)} onChanged={load} />
    </div>
  )
}
