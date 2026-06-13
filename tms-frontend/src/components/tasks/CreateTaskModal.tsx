import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { createTask } from '../../api/tasks'
import { useToast } from '../../context/ToastContext'
import type { Task, TaskPriority, TaskStatus } from '../../types'

interface Props {
  open: boolean
  onClose: () => void
  orgId: string
  projectId: string
  initialStatus?: TaskStatus
  onCreated?: (t: Task) => void
}

export function CreateTaskModal({ open, onClose, orgId, projectId, initialStatus = 'TODO', onCreated }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [status, setStatus] = useState<TaskStatus>(initialStatus)
  const [dueDate, setDueDate] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    try {
      const t = await createTask(orgId, projectId, {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      })
      toast.success('Task created')
      onCreated?.(t)
      setTitle(''); setDescription(''); setPriority('MEDIUM'); setStatus(initialStatus); setDueDate('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create task')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create task">
      <form onSubmit={submit} data-testid="create-task-form">
        <div className="field">
          <label htmlFor="task-title">Summary</label>
          <input id="task-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus data-testid="task-title-input" />
        </div>
        <div className="field">
          <label htmlFor="task-desc">Description</label>
          <textarea id="task-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} data-testid="task-desc-input" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div className="field">
            <label htmlFor="task-status">Status</label>
            <select id="task-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} data-testid="task-status-select">
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="DONE">Done</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="task-priority">Priority</label>
            <select id="task-priority" className="select" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} data-testid="task-priority-select">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="task-due">Due date <span className="tl-muted" style={{ fontWeight: 400, fontSize: 11 }}>(optional)</span></label>
            <input id="task-due" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} data-testid="task-due-input" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose} data-testid="task-cancel">Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy} data-testid="task-submit">
            {busy ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
