import { useEffect, useState } from 'react'
import { Outlet, useNavigate, useParams } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { CreateTaskModal } from '../tasks/CreateTaskModal'
import { CreateProjectModal } from '../projects/CreateProjectModal'
import { useWorkspace } from '../../context/WorkspaceContext'

const COLLAPSE_KEY = 'tl_sidebar_collapsed'

export function AppShell() {
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [createProjectOpen, setCreateProjectOpen] = useState(false)
  const [collapsed, setCollapsed] = useState<boolean>(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const navigate = useNavigate()
  const params = useParams()
  const { currentOrg, currentProject, projects } = useWorkspace()

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
  }, [collapsed])

  const handleCreate = () => {
    if (currentProject || params.projectId) setCreateTaskOpen(true)
    else setCreateProjectOpen(true)
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        onCreateProject={() => setCreateProjectOpen(true)}
      />
      <div className="app-content">
        <TopBar
          onCreate={handleCreate}
          onToggleSidebar={() => setCollapsed((v) => !v)}
          sidebarCollapsed={collapsed}
        />
        <main className="app-main">
          <Outlet />
        </main>
      </div>

      {createTaskOpen && currentOrg && (currentProject || projects[0]) && (
        <CreateTaskModal
          open={createTaskOpen}
          onClose={() => setCreateTaskOpen(false)}
          orgId={currentOrg.id}
          projectId={(currentProject ?? projects[0]).id}
          onCreated={(t) => {
            setCreateTaskOpen(false)
            navigate(`/organizations/${currentOrg.id}/projects/${t.projectId}/board`)
          }}
        />
      )}
      {createProjectOpen && currentOrg && (
        <CreateProjectModal
          open={createProjectOpen}
          onClose={() => setCreateProjectOpen(false)}
          orgId={currentOrg.id}
          onCreated={(p) => {
            setCreateProjectOpen(false)
            navigate(`/organizations/${currentOrg.id}/projects/${p.id}/board`)
          }}
        />
      )}
    </div>
  )
}
