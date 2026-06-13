import { apiRequest } from './client'
import type { Activity, Paginated, Project, ProjectMember, ProjectRole } from '../types'

export const listProjects = (orgId: string) =>
  apiRequest<Paginated<Project>>(`/organizations/${orgId}/projects`)

export const getProject = (orgId: string, projectId: string) =>
  apiRequest<Project>(`/organizations/${orgId}/projects/${projectId}`)

export const createProject = (orgId: string, data: { name: string; description?: string }) =>
  apiRequest<Project>(`/organizations/${orgId}/projects`, { method: 'POST', body: JSON.stringify(data) })

export const updateProject = (orgId: string, projectId: string, data: Partial<{ name: string; description: string }>) =>
  apiRequest<Project>(`/organizations/${orgId}/projects/${projectId}`, { method: 'PATCH', body: JSON.stringify(data) })

export const deleteProject = (orgId: string, projectId: string) =>
  apiRequest<null>(`/organizations/${orgId}/projects/${projectId}`, { method: 'DELETE' })

export const archiveProject = (orgId: string, projectId: string) =>
  apiRequest<Project>(`/organizations/${orgId}/projects/${projectId}/archive`, { method: 'PATCH' })

export const unarchiveProject = (orgId: string, projectId: string) =>
  apiRequest<Project>(`/organizations/${orgId}/projects/${projectId}/unarchive`, { method: 'PATCH' })

export const listProjectMembers = (orgId: string, projectId: string) =>
  apiRequest<Paginated<ProjectMember>>(`/organizations/${orgId}/projects/${projectId}/members`)

export const addProjectMember = (orgId: string, projectId: string, data: { userId: string; role?: ProjectRole }) =>
  apiRequest<ProjectMember>(`/organizations/${orgId}/projects/${projectId}/members`, {
    method: 'POST', body: JSON.stringify(data),
  })

export const updateProjectMember = (orgId: string, projectId: string, userId: string, role: ProjectRole) =>
  apiRequest<ProjectMember>(`/organizations/${orgId}/projects/${projectId}/members/${userId}`, {
    method: 'PATCH', body: JSON.stringify({ role }),
  })

export const removeProjectMember = (orgId: string, projectId: string, userId: string) =>
  apiRequest<null>(`/organizations/${orgId}/projects/${projectId}/members/${userId}`, { method: 'DELETE' })

export const listProjectActivities = (orgId: string, projectId: string) =>
  apiRequest<Paginated<Activity>>(`/organizations/${orgId}/projects/${projectId}/activities`)
