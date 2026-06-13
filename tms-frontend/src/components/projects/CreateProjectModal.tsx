import { useState } from 'react'
import { Modal } from '../ui/Modal'
import { createProject } from '../../api/projects'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Project } from '../../types'

interface Props {
  open: boolean
  onClose: () => void
  orgId: string
  onCreated?: (p: Project) => void
}

export function CreateProjectModal({ open, onClose, orgId, onCreated }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const { reloadProjects } = useWorkspace()
  const toast = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      const p = await createProject(orgId, { name: name.trim(), description: description.trim() || undefined })
      await reloadProjects()
      toast.success('Project created')
      onCreated?.(p)
      setName(''); setDescription('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create project')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create project">
      <form onSubmit={handleSubmit} data-testid="create-project-form">
        <div className="field">
          <label htmlFor="proj-name">Name</label>
          <input id="proj-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus data-testid="project-name-input" />
        </div>
        <div className="field">
          <label htmlFor="proj-desc">Description</label>
          <textarea id="proj-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} data-testid="project-desc-input" />
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose} data-testid="project-cancel">Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy} data-testid="project-submit">
            {busy ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
