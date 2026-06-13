import { apiRequest } from './client'
import type { Activity, Organization, OrgMember, OrgRole, Paginated } from '../types'

export const listOrganizations = () =>
  apiRequest<Paginated<Organization>>('/organizations')

export const getOrganization = (id: string) =>
  apiRequest<Organization>(`/organizations/${id}`)

export const createOrganization = (data: { name: string; description?: string }) =>
  apiRequest<Organization>('/organizations', { method: 'POST', body: JSON.stringify(data) })

export const updateOrganization = (id: string, data: Partial<{ name: string; description: string }>) =>
  apiRequest<Organization>(`/organizations/${id}`, { method: 'PATCH', body: JSON.stringify(data) })

export const deleteOrganization = (id: string, password: string) =>
  apiRequest<null>(`/organizations/${id}`, { method: 'DELETE', body: JSON.stringify({ password }) })

export const leaveOrganization = (id: string) =>
  apiRequest<null>(`/organizations/${id}/leave`, { method: 'POST', body: JSON.stringify({}) })

export const transferOwnership = (id: string, newOwnerId: string, password: string) =>
  apiRequest<null>(`/organizations/${id}/transfer-ownership`, {
    method: 'POST', body: JSON.stringify({ newOwnerId, password }),
  })

export const uploadOrgLogo = (id: string, file: File) => {
  const fd = new FormData()
  fd.append('logo', file)
  return apiRequest<{ logoUrl: string }>(`/organizations/${id}/logo`, { method: 'PATCH', body: fd })
}

export const listOrgMembers = (id: string) =>
  apiRequest<Paginated<OrgMember>>(`/organizations/${id}/members`)

export const addOrgMember = (id: string, data: { email: string; role?: OrgRole }) =>
  apiRequest<OrgMember>(`/organizations/${id}/members`, { method: 'POST', body: JSON.stringify(data) })

export const updateOrgMember = (id: string, userId: string, role: OrgRole) =>
  apiRequest<OrgMember>(`/organizations/${id}/members/${userId}`, { method: 'PATCH', body: JSON.stringify({ role }) })

export const removeOrgMember = (id: string, userId: string) =>
  apiRequest<null>(`/organizations/${id}/members/${userId}`, { method: 'DELETE' })

export const listOrgActivities = (id: string) =>
  apiRequest<Paginated<Activity>>(`/organizations/${id}/activities`)
