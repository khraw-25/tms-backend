import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FolderKanban, Plus, Settings } from 'lucide-react'
import { listProjects } from '../../api/projects'
import { CreateProjectModal } from '../../components/projects/CreateProjectModal'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Project } from '../../types'

export function ProjectsPage() {
  const { organizationId = '' } = useParams()
  const { setCurrentOrgId, setCurrentProjectId, reloadProjects } = useWorkspace()
  const navigate = useNavigate()
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!organizationId) return
    setCurrentOrgId(organizationId)
    setLoading(true)
    listProjects(organizationId)
      .then((r) => setProjects(r.projects ?? []))
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoading(false))
  }, [organizationId, setCurrentOrgId, toast])

  return (
    <div data-testid="projects-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>Projects</span></div>
          <h1>Projects</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)} data-testid="create-project-btn">
          <Plus size={14} strokeWidth={2.5} /> Create project
        </button>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : projects.length === 0 ? (
        <div className="empty">
          <FolderKanban size={48} />
          <h3>No projects yet</h3>
          <p>Create your first project to start organizing tasks.</p>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setOpen(true)}>
            <Plus size={14} strokeWidth={2.5} /> Create project
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {projects.map((p) => (
            <div
              key={p.id}
              className="entity-card"
              onClick={() => { setCurrentProjectId(p.id); navigate(`/organizations/${organizationId}/projects/${p.id}/board`) }}
              data-testid={`project-card-${p.id}`}
            >
              <div className="entity-card-head">
                <div className="project-key" style={{ width: 32, height: 32, fontSize: 13 }}>
                  {p.name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="entity-card-title tl-truncate">{p.name}</div>
                  {p.isArchived && <span className="badge">Archived</span>}
                </div>
              </div>
              <div className="entity-card-desc">{p.description || 'No description'}</div>
              <div className="entity-card-foot">
                <span>Updated {new Date(p.updatedAt).toLocaleDateString()}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label="Project settings"
                  onClick={(e) => { e.stopPropagation(); navigate(`/organizations/${organizationId}/projects/${p.id}/settings`) }}
                  data-testid={`project-settings-${p.id}`}
                >
                  <Settings size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateProjectModal
        open={open}
        onClose={() => setOpen(false)}
        orgId={organizationId}
        onCreated={async (p) => {
          await reloadProjects()
          setProjects((arr) => [p, ...arr])
          setOpen(false)
          navigate(`/organizations/${organizationId}/projects/${p.id}/board`)
        }}
      />
    </div>
  )
}
