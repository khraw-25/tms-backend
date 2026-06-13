import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Modal } from '../../components/ui/Modal'
import { addOrgMember, listOrgMembers, removeOrgMember, updateOrgMember } from '../../api/organizations'
import { useToast } from '../../context/ToastContext'
import type { OrgMember, OrgRole } from '../../types'

export function MembersPage() {
  const { organizationId = '' } = useParams()
  const toast = useToast()
  const [members, setMembers] = useState<OrgMember[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<OrgRole>('MEMBER')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const r = await listOrgMembers(organizationId)
      setMembers(r.members ?? [])
    } catch (err) { toast.error((err as Error).message) } finally { setLoading(false) }
  }
  useEffect(() => { if (organizationId) load() }, [organizationId])

  const onInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await addOrgMember(organizationId, { email, role })
      toast.success('Member added')
      setOpen(false); setEmail(''); setRole('MEMBER')
      load()
    } catch (err) { toast.error((err as Error).message) } finally { setBusy(false) }
  }

  const onRoleChange = async (userId: string, newRole: OrgRole) => {
    try {
      await updateOrgMember(organizationId, userId, newRole)
      setMembers((arr) => arr.map((m) => m.userId === userId ? { ...m, role: newRole } : m))
      toast.success('Role updated')
    } catch (err) { toast.error((err as Error).message) }
  }

  const onRemove = async (userId: string) => {
    if (!confirm('Remove this member?')) return
    try {
      await removeOrgMember(organizationId, userId)
      setMembers((arr) => arr.filter((m) => m.userId !== userId))
      toast.success('Member removed')
    } catch (err) { toast.error((err as Error).message) }
  }

  return (
    <div data-testid="members-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>People</span></div>
          <h1>People</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)} data-testid="invite-btn">
          <Plus size={14} strokeWidth={2.5} /> Add member
        </button>
      </div>

      {loading ? <div className="spinner-page"><div className="spinner" /></div> : (
        <div className="card" style={{ padding: '8px 16px' }}>
          {members.map((m) => (
            <div key={m.id} className="member-row" data-testid={`member-${m.userId}`}>
              <Avatar src={m.user.avatarUrl} name={`${m.user.firstName} ${m.user.lastName}`} size="md" />
              <div className="info">
                <span className="name">{m.user.firstName} {m.user.lastName} <span className="tl-muted" style={{ fontWeight: 400 }}>@{m.user.username}</span></span>
                <span className="email">{m.user.email}</span>
              </div>
              <select className="select" value={m.role} onChange={(e) => onRoleChange(m.userId, e.target.value as OrgRole)} disabled={m.role === 'OWNER'} data-testid={`role-${m.userId}`}>
                <option value="OWNER">Owner</option>
                <option value="ADMIN">Admin</option>
                <option value="MEMBER">Member</option>
              </select>
              {m.role !== 'OWNER' && (
                <button className="btn btn-ghost btn-sm" onClick={() => onRemove(m.userId)} aria-label="Remove" data-testid={`remove-${m.userId}`}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
          {members.length === 0 && <p className="tl-muted" style={{ padding: 16 }}>No members yet.</p>}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add member">
        <form onSubmit={onInvite} data-testid="invite-form">
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="invite-email" />
            <span className="hint">The person must already have a TeamLab account.</span>
          </div>
          <div className="field">
            <label>Role</label>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value as OrgRole)} data-testid="invite-role">
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy} data-testid="invite-submit">{busy ? 'Adding...' : 'Add'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
