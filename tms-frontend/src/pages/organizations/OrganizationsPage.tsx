import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Settings, Users } from 'lucide-react'
import { listOrganizations } from '../../api/organizations'
import { Modal } from '../../components/ui/Modal'
import { createOrganization } from '../../api/organizations'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Organization } from '../../types'

export function OrganizationsPage() {
  const { setCurrentOrgId, reloadOrganizations } = useWorkspace()
  const navigate = useNavigate()
  const toast = useToast()
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const r = await listOrganizations()
      setOrgs(r.organizations ?? [])
    } catch (err) {
      toast.error((err as Error).message)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const o = await createOrganization({ name: name.trim(), description: description.trim() || undefined })
      await reloadOrganizations()
      setCurrentOrgId(o.id)
      toast.success('Workspace created')
      setOpen(false)
      setName(''); setDescription('')
      navigate(`/organizations/${o.id}/projects`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <div data-testid="organizations-page">
      <div className="page-header">
        <h1>Workspaces</h1>
        <button className="btn btn-primary" onClick={() => setOpen(true)} data-testid="create-org-btn">
          <Plus size={14} strokeWidth={2.5} /> Create workspace
        </button>
      </div>

      {loading ? (
        <div className="spinner-page"><div className="spinner" /></div>
      ) : orgs.length === 0 ? (
        <div className="empty">
          <Users size={48} />
          <h3>No workspaces yet</h3>
          <p>Create a workspace to start organizing your projects and team.</p>
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setOpen(true)}>
            <Plus size={14} strokeWidth={2.5} /> Create workspace
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {orgs.map((org) => (
            <div
              key={org.id}
              className="entity-card"
              onClick={() => { setCurrentOrgId(org.id); navigate(`/organizations/${org.id}/projects`) }}
              data-testid={`org-card-${org.id}`}
            >
              <div className="entity-card-head">
                <div className="ws-avatar" style={{ width: 40, height: 40, background: 'var(--color-primary)', color: '#fff', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                  {org.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="entity-card-title tl-truncate">{org.name}</div>
                  {org.role && <span className="badge badge-primary" style={{ marginTop: 4 }}>{org.role}</span>}
                </div>
              </div>
              <div className="entity-card-desc">{org.description || 'No description'}</div>
              <div className="entity-card-foot">
                <span>Created {new Date(org.createdAt).toLocaleDateString()}</span>
                <Link
                  to={`/organizations/${org.id}/settings`}
                  onClick={(e) => e.stopPropagation()}
                  className="btn btn-ghost btn-sm"
                  aria-label="Workspace settings"
                >
                  <Settings size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create workspace">
        <form onSubmit={submit} data-testid="create-org-form">
          <div className="field">
            <label htmlFor="org-name">Name</label>
            <input id="org-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus data-testid="org-name-input" />
          </div>
          <div className="field">
            <label htmlFor="org-desc">Description</label>
            <textarea id="org-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} data-testid="org-desc-input" />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="org-submit-btn">
              {busy ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
