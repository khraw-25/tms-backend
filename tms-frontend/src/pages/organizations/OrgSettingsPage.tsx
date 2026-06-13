import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Camera, Trash2 } from 'lucide-react'
import { deleteOrganization, getOrganization, leaveOrganization, updateOrganization, uploadOrgLogo } from '../../api/organizations'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useToast } from '../../context/ToastContext'
import type { Organization } from '../../types'

export function OrgSettingsPage() {
  const { organizationId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { reloadOrganizations } = useWorkspace()
  const [org, setOrg] = useState<Organization | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (!organizationId) return
    getOrganization(organizationId)
      .then((o) => { setOrg(o); setName(o.name); setDescription(o.description ?? '') })
      .catch((err) => toast.error(err.message))
  }, [organizationId, toast])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const o = await updateOrganization(organizationId, { name, description })
      setOrg(o)
      await reloadOrganizations()
      toast.success('Workspace updated')
    } catch (err) { toast.error((err as Error).message) } finally { setBusy(false) }
  }

  const onLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      await uploadOrgLogo(organizationId, f)
      const o = await getOrganization(organizationId)
      setOrg(o)
      await reloadOrganizations()
      toast.success('Logo updated')
    } catch (err) { toast.error((err as Error).message) }
  }

  const handleLeave = async () => {
    if (!confirm('Leave this workspace?')) return
    try {
      await leaveOrganization(organizationId)
      await reloadOrganizations()
      toast.success('Left workspace')
      navigate('/organizations')
    } catch (err) { toast.error((err as Error).message) }
  }

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await deleteOrganization(organizationId, password)
      await reloadOrganizations()
      toast.success('Workspace deleted')
      navigate('/organizations')
    } catch (err) { toast.error((err as Error).message) }
  }

  if (!org) return <div className="spinner-page"><div className="spinner" /></div>

  return (
    <div data-testid="org-settings-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>Settings</span></div>
          <h1>Workspace settings</h1>
        </div>
      </div>

      <form className="card" style={{ padding: 24, maxWidth: 640, marginBottom: 16 }} onSubmit={save} data-testid="org-settings-form">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
          <div className="ws-avatar" style={{ width: 64, height: 64, borderRadius: 8, background: org.logoUrl ? 'transparent' : 'var(--color-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700, overflow: 'hidden' }}>
            {org.logoUrl ? <img src={org.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : org.name.charAt(0).toUpperCase()}
          </div>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <Camera size={14} /> Change logo
            <input type="file" accept="image/*" onChange={onLogoChange} style={{ display: 'none' }} />
          </label>
        </div>

        <div className="field">
          <label>Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required data-testid="settings-name" />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} data-testid="settings-desc" />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy} data-testid="settings-save">{busy ? 'Saving...' : 'Save changes'}</button>
      </form>

      <div className="card" style={{ padding: 24, maxWidth: 640, border: '1px solid var(--color-danger-soft)' }}>
        <h3 style={{ color: 'var(--color-danger)', marginBottom: 8 }}>Danger zone</h3>
        <p className="tl-muted" style={{ fontSize: 13, marginBottom: 12 }}>These actions cannot be undone.</p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleLeave} data-testid="leave-org-btn">Leave workspace</button>
          {!deleteOpen ? (
            <button className="btn btn-danger" onClick={() => setDeleteOpen(true)} data-testid="delete-org-btn">
              <Trash2 size={14} /> Delete workspace
            </button>
          ) : (
            <form onSubmit={handleDelete} style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
              <input className="input" type="password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} required data-testid="delete-password" />
              <button type="submit" className="btn btn-danger" data-testid="delete-confirm">Confirm delete</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setDeleteOpen(false); setPassword('') }}>Cancel</button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
