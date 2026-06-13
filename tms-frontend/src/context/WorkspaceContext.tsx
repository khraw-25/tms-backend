import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listOrganizations } from '../api/organizations'
import { listProjects } from '../api/projects'
import type { Organization, Project } from '../types'
import { useAuth } from './AuthContext'

interface WorkspaceContextValue {
  organizations: Organization[]
  projects: Project[]
  currentOrg: Organization | null
  currentProject: Project | null
  setCurrentOrgId: (id: string | null) => void
  setCurrentProjectId: (id: string | null) => void
  reloadOrganizations: () => Promise<void>
  reloadProjects: () => Promise<void>
  loading: boolean
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined)

const STORAGE_ORG = 'tl_orgid'
const STORAGE_PROJECT = 'tl_projectid'

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [currentOrgId, _setCurrentOrgId] = useState<string | null>(() => localStorage.getItem(STORAGE_ORG))
  const [currentProjectId, _setCurrentProjectId] = useState<string | null>(() => localStorage.getItem(STORAGE_PROJECT))
  const [loading, setLoading] = useState(true)

  const setCurrentOrgId = useCallback((id: string | null) => {
    _setCurrentOrgId(id)
    if (id) localStorage.setItem(STORAGE_ORG, id)
    else localStorage.removeItem(STORAGE_ORG)
    // reset project when org changes
    _setCurrentProjectId(null)
    localStorage.removeItem(STORAGE_PROJECT)
  }, [])

  const setCurrentProjectId = useCallback((id: string | null) => {
    _setCurrentProjectId(id)
    if (id) localStorage.setItem(STORAGE_PROJECT, id)
    else localStorage.removeItem(STORAGE_PROJECT)
  }, [])

  const reloadOrganizations = useCallback(async () => {
    if (!user) { setOrganizations([]); return }
    try {
      const res = await listOrganizations()
      const list = res.organizations ?? []
      setOrganizations(list)
      // ensure currentOrgId is valid
      if (currentOrgId && !list.find((o) => o.id === currentOrgId)) {
        setCurrentOrgId(list[0]?.id ?? null)
      } else if (!currentOrgId && list.length > 0) {
        setCurrentOrgId(list[0].id)
      }
    } catch {
      setOrganizations([])
    }
  }, [user, currentOrgId, setCurrentOrgId])

  const reloadProjects = useCallback(async () => {
    if (!currentOrgId) { setProjects([]); return }
    try {
      const res = await listProjects(currentOrgId)
      const list = res.projects ?? []
      setProjects(list)
      if (currentProjectId && !list.find((p) => p.id === currentProjectId)) {
        setCurrentProjectId(null)
      }
    } catch {
      setProjects([])
    }
  }, [currentOrgId, currentProjectId, setCurrentProjectId])

  useEffect(() => {
    if (user?.isEmailVerified) {
      setLoading(true)
      reloadOrganizations().finally(() => setLoading(false))
    } else {
      setOrganizations([])
      setProjects([])
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.isEmailVerified])

  useEffect(() => {
    if (currentOrgId) reloadProjects()
    else setProjects([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentOrgId])

  const currentOrg = useMemo(
    () => organizations.find((o) => o.id === currentOrgId) ?? null,
    [organizations, currentOrgId]
  )
  const currentProject = useMemo(
    () => projects.find((p) => p.id === currentProjectId) ?? null,
    [projects, currentProjectId]
  )

  const value = useMemo(() => ({
    organizations, projects, currentOrg, currentProject,
    setCurrentOrgId, setCurrentProjectId,
    reloadOrganizations, reloadProjects, loading,
  }), [organizations, projects, currentOrg, currentProject, setCurrentOrgId, setCurrentProjectId, reloadOrganizations, reloadProjects, loading])

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider')
  return ctx
}
