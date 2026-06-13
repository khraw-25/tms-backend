import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Activity, BarChart3, Bell, Building2, CalendarDays, FolderKanban, GanttChartSquare, LayoutGrid, Plus, Settings, Users } from 'lucide-react'
import { useWorkspace } from '../../context/WorkspaceContext'

function projectKey(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 3)
    .join('')
    .toUpperCase() || 'P'
}

interface Props {
  onCreateProject?: () => void
  onNavigate?: () => void
  collapsed?: boolean
}

export function Sidebar({ onCreateProject, onNavigate, collapsed }: Props) {
  const { organizations, projects, currentOrg, currentProject, setCurrentProjectId } = useWorkspace()
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams<{ projectId?: string; organizationId?: string }>()

  const orgId = currentOrg?.id ?? params.organizationId
  const projectId = currentProject?.id ?? params.projectId

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`} data-testid="sidebar">
      <Link to="/" className="sidebar-brand" style={{ textDecoration: 'none' }} onClick={onNavigate} data-testid="sidebar-brand">
        <img src="/TeamLab_logo.png" alt="TeamLab" />
        <span className="brand-name">TeamLab</span>
      </Link>

      <div
        className="sidebar-workspace"
        onClick={() => { navigate('/organizations'); onNavigate?.() }}
        role="button"
        tabIndex={0}
        data-testid="sidebar-workspace"
      >
        <div className="ws-avatar">
          {currentOrg ? currentOrg.name.charAt(0).toUpperCase() : 'T'}
        </div>
        <div className="ws-info">
          <span className="name tl-truncate">{currentOrg?.name ?? 'No workspace'}</span>
          <span className="label">{organizations.length} workspace{organizations.length === 1 ? '' : 's'}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Your work" data-testid="nav-home">
          <LayoutGrid size={16} /> <span>Your work</span>
        </NavLink>
        <NavLink to="/organizations" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Workspaces" data-testid="nav-organizations">
          <Building2 size={16} /> <span>Workspaces</span>
        </NavLink>
        {orgId && (
          <>
            <NavLink to={`/organizations/${orgId}/projects`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Projects" data-testid="nav-projects">
              <FolderKanban size={16} /> <span>Projects</span>
            </NavLink>
            <NavLink to={`/organizations/${orgId}/calendar`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Calendar" data-testid="nav-calendar">
              <CalendarDays size={16} /> <span>Calendar</span>
            </NavLink>
            <NavLink to={`/organizations/${orgId}/reports`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Reports" data-testid="nav-reports">
              <BarChart3 size={16} /> <span>Reports</span>
            </NavLink>
            {projectId && (
              <NavLink to={`/organizations/${orgId}/projects/${projectId}/timeline`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Timeline" data-testid="nav-timeline">
                <GanttChartSquare size={16} /> <span>Timeline</span>
              </NavLink>
            )}
            <NavLink to={`/organizations/${orgId}/members`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="People" data-testid="nav-members">
              <Users size={16} /> <span>People</span>
            </NavLink>
            <NavLink to={`/organizations/${orgId}/activity`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Activity" data-testid="nav-activity">
              <Activity size={16} /> <span>Activity</span>
            </NavLink>
          </>
        )}
        <NavLink to="/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Notifications" data-testid="nav-notifications">
          <Bell size={16} /> <span>Notifications</span>
        </NavLink>
      </nav>

      {orgId && (
        <div className="sidebar-section">
          <div className="sidebar-section-title">
            <span>Projects</span>
            {onCreateProject && (
              <button type="button" onClick={onCreateProject} aria-label="Create project" data-testid="sidebar-create-project">
                <Plus size={14} />
              </button>
            )}
          </div>
          <div className="sidebar-projects">
            {projects.length === 0 && <div className="sidebar-empty">No projects yet</div>}
            {projects.map((p) => {
              const isActive = currentProject?.id === p.id || location.pathname.includes(`/projects/${p.id}`)
              return (
                <button
                  type="button"
                  key={p.id}
                  className={`sidebar-project ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentProjectId(p.id)
                    navigate(`/organizations/${orgId}/projects/${p.id}/board`)
                    onNavigate?.()
                  }}
                  data-testid={`sidebar-project-${p.id}`}
                  style={{ width: '100%', textAlign: 'left', border: 0, background: 'transparent' }}
                >
                  <span className="project-key">{projectKey(p.name)}</span>
                  <span className="tl-truncate">{p.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {orgId && (
        <div style={{ marginTop: 'auto', padding: '8px' }}>
          <NavLink to={`/organizations/${orgId}/settings`} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onNavigate} title="Settings" data-testid="nav-settings">
            <Settings size={16} /> <span>Settings</span>
          </NavLink>
        </div>
      )}
    </aside>
  )
}
