import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import { archiveProject, deleteProject, getProject, unarchiveProject, updateProject } from '../../api/projects'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Project } from '../../types'

export function ProjectSettingsPage() {
  const { organizationId = '', projectId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { reloadProjects } = useWorkspace()
  const [project, setProject] = useState<Project | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      try {
        const p = await getProject(organizationId, projectId)
        setProject(p)
        setName(p.name)
        setDescription(p.description ?? '')
      } catch (err) { toast.error((err as Error).message) }
    })()
  }, [organizationId, projectId, toast])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const p = await updateProject(organizationId, projectId, { name, description })
      setProject(p)
      await reloadProjects()
      toast.success('Project updated')
    } catch (err) { toast.error((err as Error).message) } finally { setBusy(false) }
  }

  const handleArchive = async () => {
    if (!project) return
    try {
      const p = project.isArchived
        ? await unarchiveProject(organizationId, projectId)
        : await archiveProject(organizationId, projectId)
      setProject(p)
      await reloadProjects()
      toast.success(p.isArchived ? 'Project archived' : 'Project unarchived')
    } catch (err) { toast.error((err as Error).message) }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this project and all its tasks? This cannot be undone.')) return
    try {
      await deleteProject(organizationId, projectId)
      await reloadProjects()
      toast.success('Project deleted')
      navigate(`/organizations/${organizationId}/projects`)
    } catch (err) { toast.error((err as Error).message) }
  }

  if (!project) return <div className="spinner-page"><div className="spinner" /></div>

  return (
    <div data-testid="project-settings-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            <Link to="/organizations">Workspaces</Link><span>/</span>
            <Link to={`/organizations/${organizationId}/projects`}>Projects</Link><span>/</span>
            <span>{project.name}</span><span>/</span><span>Settings</span>
          </div>
          <h1>Project settings</h1>
        </div>
      </div>

      <form className="card" style={{ padding: 24, maxWidth: 640, marginBottom: 16 }} onSubmit={save} data-testid="project-settings-form">
        <div className="field">
          <label>Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required data-testid="project-name" />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} data-testid="project-description" />
        </div>
        <div className="field">
          <label>Created</label>
          <div className="tl-muted">{new Date(project.createdAt).toLocaleString()}</div>
        </div>
        <div className="field">
          <label>Last updated</label>
          <div className="tl-muted">{new Date(project.updatedAt).toLocaleString()}</div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy} data-testid="project-save">{busy ? 'Saving...' : 'Save changes'}</button>
      </form>

      <div className="card" style={{ padding: 24, maxWidth: 640, border: '1px solid var(--color-danger-soft)' }}>
        <h3 style={{ color: 'var(--color-danger)', marginBottom: 8 }}>Danger zone</h3>
        <p className="tl-muted" style={{ fontSize: 13, marginBottom: 12 }}>
          {project.isArchived ? 'This project is archived. Unarchive to allow new tasks.' : 'Archive hides the project from active views. You can restore it later.'}
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleArchive} data-testid="project-archive">
            {project.isArchived ? <><ArchiveRestore size={14} /> Unarchive project</> : <><Archive size={14} /> Archive project</>}
          </button>
          <button className="btn btn-danger" onClick={handleDelete} data-testid="project-delete">
            <Trash2 size={14} /> Delete project
          </button>
        </div>
      </div>
    </div>
  )
}
