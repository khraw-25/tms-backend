import { useState } from 'react'
import { Avatar } from '../ui/Avatar'
import { PriorityIcon } from '../ui/PriorityIcon'
import type { Task, TaskStatus } from '../../types'
import { updateTask, updateTaskStatus } from '../../api/tasks'
import { useToast } from '../../context/ToastContext'

interface Props {
  tasks: Task[]
  onTaskClick: (taskId: string) => void
  onChanged?: () => void
}

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'TODO', label: 'To Do' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'DONE', label: 'Done' },
]

interface DragState {
  taskId: string
  fromStatus: TaskStatus
  fromIndex: number
}

export function KanbanBoard({ tasks, onTaskClick, onChanged }: Props) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [dragOver, setDragOver] = useState<{ status: TaskStatus; index: number } | null>(null)
  const toast = useToast()

  // sort each column by position ascending (falls back to createdAt)
  const sortFn = (a: Task, b: Task) => {
    const pa = a.position ?? Number.MAX_SAFE_INTEGER
    const pb = b.position ?? Number.MAX_SAFE_INTEGER
    if (pa !== pb) return pa - pb
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  }
  const columns: Record<TaskStatus, Task[]> = {
    TODO: tasks.filter((t) => t.status === 'TODO').sort(sortFn),
    IN_PROGRESS: tasks.filter((t) => t.status === 'IN_PROGRESS').sort(sortFn),
    DONE: tasks.filter((t) => t.status === 'DONE').sort(sortFn),
  }

  const handleDrop = async (toStatus: TaskStatus, toIndex: number) => {
    if (!drag) return
    const { taskId, fromStatus } = drag
    setDrag(null)
    setDragOver(null)

    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    // Compute new position: midpoint between neighbours in target column
    const target = columns[toStatus].filter((t) => t.id !== taskId)
    const prev = target[toIndex - 1]
    const next = target[toIndex]
    const prevPos = prev?.position ?? 0
    const nextPos = next?.position ?? prevPos + 2000
    const newPosition = prev && next ? (prevPos + nextPos) / 2 : next ? nextPos - 1000 : prevPos + 1000

    try {
      if (fromStatus !== toStatus) {
        await updateTaskStatus(taskId, toStatus)
      }
      await updateTask(taskId, { position: newPosition })
      onChanged?.()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="board" data-testid="kanban-board">
      {COLUMNS.map((col) => {
        const colTasks = columns[col.status]
        return (
          <div
            key={col.status}
            className={`kanban-column ${dragOver?.status === col.status ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver({ status: col.status, index: colTasks.length }) }}
            onDragLeave={(e) => {
              if (e.currentTarget === e.target) setDragOver(null)
            }}
            onDrop={() => handleDrop(col.status, dragOver?.index ?? colTasks.length)}
            data-testid={`column-${col.status}`}
          >
            <div className="kanban-column-header">
              <span>{col.label}</span>
              <span className="kanban-column-count">{colTasks.length}</span>
            </div>
            <div className="kanban-cards">
              {colTasks.map((t, idx) => (
                <div key={t.id}>
                  {/* drop slot before each card */}
                  <div
                    style={{
                      height: dragOver?.status === col.status && dragOver.index === idx ? 6 : 2,
                      background: dragOver?.status === col.status && dragOver.index === idx ? 'var(--color-primary)' : 'transparent',
                      borderRadius: 2,
                      margin: '2px 0',
                      transition: 'height 80ms ease, background 80ms ease',
                    }}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver({ status: col.status, index: idx }) }}
                    onDrop={(e) => { e.stopPropagation(); handleDrop(col.status, idx) }}
                  />
                  <div
                    className={`issue-card ${drag?.taskId === t.id ? 'dragging' : ''}`}
                    draggable
                    onDragStart={() => setDrag({ taskId: t.id, fromStatus: col.status, fromIndex: idx })}
                    onDragEnd={() => { setDrag(null); setDragOver(null) }}
                    onClick={() => onTaskClick(t.id)}
                    data-testid={`issue-card-${t.id}`}
                  >
                    <div className="title">{t.title}</div>
                    <div className="meta">
                      <div className="meta-left">
                        <PriorityIcon priority={t.priority} />
                        <span className="issue-id">#{t.id.slice(0, 6)}</span>
                      </div>
                      <div className="meta-right">
                        {t.assignee && (
                          <Avatar
                            src={t.assignee.avatarUrl}
                            name={`${t.assignee.firstName} ${t.assignee.lastName}`}
                            size="sm"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {/* final drop slot */}
              <div
                style={{ flex: 1, minHeight: 24 }}
                onDragOver={(e) => { e.preventDefault(); setDragOver({ status: col.status, index: colTasks.length }) }}
                onDrop={() => handleDrop(col.status, colTasks.length)}
              />
              {colTasks.length === 0 && (
                <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--color-text-muted)' }}>
                  No tasks
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
