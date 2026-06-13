import { ChevronsUp, ChevronUp, Equal, ChevronDown, ChevronsDown } from 'lucide-react'
import type { TaskPriority } from '../../types'

const map: Record<TaskPriority, { color: string; label: string }> = {
  HIGH: { color: 'var(--color-danger)', label: 'High' },
  MEDIUM: { color: 'var(--color-warning)', label: 'Medium' },
  LOW: { color: 'var(--color-success)', label: 'Low' },
}

export function PriorityIcon({ priority, size = 14, withLabel = false }: { priority: TaskPriority; size?: number; withLabel?: boolean }) {
  const { color, label } = map[priority]
  const Icon = priority === 'HIGH' ? ChevronsUp : priority === 'MEDIUM' ? Equal : ChevronsDown
  return (
    <span className="priority-icon" style={{ color, gap: 4 }} title={`Priority: ${label}`}>
      <Icon size={size} strokeWidth={3} />
      {withLabel && <span style={{ fontSize: 12 }}>{label}</span>}
    </span>
  )
}

export { ChevronUp, ChevronDown }
