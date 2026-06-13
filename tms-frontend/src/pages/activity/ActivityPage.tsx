import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity as ActivityIcon } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { listOrgActivities } from '../../api/organizations'
import { useToast } from '../../context/ToastContext'
import type { Activity } from '../../types'

function describe(a: Activity): string {
  return a.type
    .toLowerCase()
    .replace(/_/g, ' ')
}

export function ActivityPage() {
  const { organizationId = '' } = useParams()
  const toast = useToast()
  const [items, setItems] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!organizationId) return
    setLoading(true)
    listOrgActivities(organizationId)
      .then((r) => setItems(r.activities ?? []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false))
  }, [organizationId, toast])

  return (
    <div data-testid="activity-page">
      <div className="page-header">
        <div>
          <div className="breadcrumb"><Link to="/organizations">Workspaces</Link><span>/</span><span>Activity</span></div>
          <h1>Activity</h1>
        </div>
      </div>

      {loading ? <div className="spinner-page"><div className="spinner" /></div> : (
        items.length === 0 ? (
          <div className="empty">
            <ActivityIcon size={48} />
            <h3>No activity yet</h3>
            <p>Once your team starts collaborating, you'll see it here.</p>
          </div>
        ) : (
          <div className="card" style={{ padding: '4px 20px' }}>
            {items.map((a) => (
              <div key={a.id} className="activity-item" data-testid={`activity-${a.id}`}>
                <Avatar src={a.actor?.avatarUrl} name={`${a.actor?.firstName ?? ''} ${a.actor?.lastName ?? ''}`} size="sm" />
                <div className="activity-body">
                  <span className="actor">{a.actor?.firstName} {a.actor?.lastName}</span>{' '}
                  <span className="tl-muted">{describe(a)}</span>
                  <div className="activity-time">{new Date(a.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}
