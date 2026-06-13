import { useEffect, useState } from 'react'
import { Calendar, MessageSquare, Trash2 } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Avatar } from '../ui/Avatar'
import { PriorityIcon } from '../ui/PriorityIcon'
import { Attachments } from './Attachments'
import { MentionTextarea, CommentText } from '../ui/MentionTextarea'
import { deleteTask, getTask, updateTask, updateTaskStatus } from '../../api/tasks'
import { createComment, deleteComment, listTaskComments } from '../../api/comments'
import { listProjectMembers } from '../../api/projects'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import type { ProjectMember, Task, TaskComment, TaskPriority, TaskStatus } from '../../types'

interface Props {
  open: boolean
  taskId: string | null
  onClose: () => void
  onChanged?: () => void
}

const STATUS_OPTS: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'DONE', label: 'Done' },
]

export function TaskDetailModal({ open, taskId, onClose, onChanged }: Props) {
  const [task, setTask] = useState<Task | null>(null)
  const [comments, setComments] = useState<TaskComment[]>([])
  const [members, setMembers] = useState<ProjectMember[]>([])
  const [editingDesc, setEditingDesc] = useState(false)
  const [descDraft, setDescDraft] = useState('')
  const [commentDraft, setCommentDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()
  const { user } = useAuth()
  const { currentOrg } = useWorkspace()

  useEffect(() => {
    if (!open || !taskId) return
    setLoading(true)
    Promise.all([getTask(taskId), listTaskComments(taskId)])
      .then(([t, c]) => {
        setTask(t)
        setComments(c.comments ?? [])
        setDescDraft(t.description ?? '')
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false))
  }, [open, taskId, toast])

  // Load project members for @mentions
  useEffect(() => {
    if (!task || !currentOrg) return
    listProjectMembers(currentOrg.id, task.projectId)
      .then((r) => setMembers(r.members ?? []))
      .catch(() => { /* silent — mentions still work without member list */ })
  }, [task, currentOrg])

  if (!open) return null

  const saveDescription = async () => {
    if (!task) return
    try {
      const t = await updateTask(task.id, { description: descDraft })
      setTask(t)
      setEditingDesc(false)
      toast.success('Description updated')
      onChanged?.()
    } catch (err) { toast.error((err as Error).message) }
  }

  const changeStatus = async (status: TaskStatus) => {
    if (!task) return
    try {
      const t = await updateTaskStatus(task.id, status)
      setTask(t)
      toast.success('Status updated')
      onChanged?.()
    } catch (err) { toast.error((err as Error).message) }
  }

  const changePriority = async (priority: TaskPriority) => {
    if (!task) return
    try {
      const t = await updateTask(task.id, { priority })
      setTask(t)
      toast.success('Priority updated')
      onChanged?.()
    } catch (err) { toast.error((err as Error).message) }
  }

  const addComment = async () => {
    if (!task || !commentDraft.trim()) return
    try {
      const c = await createComment(task.id, commentDraft.trim())
      setComments((arr) => [...arr, c])
      setCommentDraft('')
    } catch (err) { toast.error((err as Error).message) }
  }

  const removeComment = async (id: string) => {
    try {
      await deleteComment(id)
      setComments((arr) => arr.filter((c) => c.id !== id))
    } catch (err) { toast.error((err as Error).message) }
  }

  const handleDelete = async () => {
    if (!task) return
    if (!confirm('Delete this task? This cannot be undone.')) return
    try {
      await deleteTask(task.id)
      toast.success('Task deleted')
      onChanged?.()
      onClose()
    } catch (err) { toast.error((err as Error).message) }
  }

  const titleNode = task ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontFamily: 'monospace', color: 'var(--color-text-muted)', fontSize: 12 }}>
        #{task.id.slice(0, 8)}
      </span>
      <span style={{ fontSize: 18, fontWeight: 600 }}>{task.title}</span>
    </div>
  ) : 'Loading...'

  return (
    <Modal open={open} onClose={onClose} title={typeof titleNode === 'string' ? titleNode : ''} size="lg">
      {loading || !task ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : (
        <>
          {/* Use custom title bar since we are showing rich title above */}
          <div style={{ marginTop: -8, marginBottom: 16 }}>{titleNode}</div>

          <div className="issue-modal-grid">
            <div>
              <div className="issue-section">
                <div className="issue-section-title">Description</div>
                {editingDesc ? (
                  <>
                    <textarea className="textarea" value={descDraft} onChange={(e) => setDescDraft(e.target.value)} rows={6} data-testid="task-desc-edit" />
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button className="btn btn-primary btn-sm" onClick={saveDescription} data-testid="task-desc-save">Save</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setEditingDesc(false); setDescDraft(task.description ?? '') }}>Cancel</button>
                    </div>
                  </>
                ) : (
                  <div
                    onClick={() => setEditingDesc(true)}
                    style={{ minHeight: 60, padding: 12, borderRadius: 4, background: 'var(--color-surface-hover)', cursor: 'text', whiteSpace: 'pre-wrap' }}
                    data-testid="task-desc-view"
                  >
                    {task.description || <span className="tl-muted">Click to add a description...</span>}
                  </div>
                )}
              </div>

              <div className="issue-section">
                <Attachments taskId={task.id} />
              </div>

              <div className="issue-section">
                <div className="issue-section-title">
                  <MessageSquare size={12} style={{ display: 'inline', marginRight: 4 }} />
                  Comments ({comments.length})
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  <Avatar src={user?.avatarUrl} name={`${user?.firstName} ${user?.lastName}`} size="sm" />
                  <div style={{ flex: 1 }}>
                    <MentionTextarea
                      value={commentDraft}
                      onChange={setCommentDraft}
                      members={members}
                      placeholder="Add a comment... Use @ to mention a teammate."
                      rows={2}
                      testid="comment-input"
                    />
                    <div style={{ marginTop: 8 }}>
                      <button className="btn btn-primary btn-sm" onClick={addComment} disabled={!commentDraft.trim()} data-testid="comment-submit">Save</button>
                    </div>
                  </div>
                </div>

                {comments.map((c) => (
                  <div key={c.id} className="comment" data-testid={`comment-${c.id}`}>
                    <Avatar src={c.author?.avatarUrl} name={`${c.author?.firstName ?? ''} ${c.author?.lastName ?? ''}`} size="sm" />
                    <div className="comment-body">
                      <div className="comment-head">
                        <span className="author">{c.author?.firstName} {c.author?.lastName}</span>
                        <span className="time">{new Date(c.createdAt).toLocaleString()}</span>
                        {c.authorId === user?.id && (
                          <button className="btn btn-ghost btn-sm" onClick={() => removeComment(c.id)} aria-label="Delete comment">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <div className="comment-content"><CommentText content={c.content} /></div>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <p className="tl-muted" style={{ fontSize: 13 }}>No comments yet.</p>}
              </div>
            </div>

            <div>
              <div className="issue-details" data-testid="task-details-panel">
                <div className="detail-row">
                  <span className="key">Status</span>
                  <select className="select" value={task.status} onChange={(e) => changeStatus(e.target.value as TaskStatus)} data-testid="task-status-select">
                    {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="detail-row">
                  <span className="key">Priority</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <PriorityIcon priority={task.priority} />
                    <select className="select" value={task.priority} onChange={(e) => changePriority(e.target.value as TaskPriority)} data-testid="task-priority-detail">
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                </div>
                <div className="detail-row">
                  <span className="key">Assignee</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {task.assignee ? (
                      <>
                        <Avatar src={task.assignee.avatarUrl} name={`${task.assignee.firstName} ${task.assignee.lastName}`} size="sm" />
                        <span>{task.assignee.firstName} {task.assignee.lastName}</span>
                      </>
                    ) : <span className="tl-muted">Unassigned</span>}
                  </div>
                </div>
                <div className="detail-row">
                  <span className="key">Reporter</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {task.createdBy && <Avatar src={task.createdBy.avatarUrl} name={`${task.createdBy.firstName} ${task.createdBy.lastName}`} size="sm" />}
                    <span>{task.createdBy?.firstName} {task.createdBy?.lastName}</span>
                  </div>
                </div>
                <div className="detail-row">
                  <span className="key">Due date</span>
                  <span>
                    <Calendar size={12} style={{ marginRight: 4, verticalAlign: -1 }} />
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : <span className="tl-muted">None</span>}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="key">Created</span>
                  <span>{new Date(task.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <button
                className="btn btn-ghost"
                style={{ marginTop: 16, color: 'var(--color-danger)' }}
                onClick={handleDelete}
                data-testid="task-delete-btn"
              >
                <Trash2 size={14} /> Delete task
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
