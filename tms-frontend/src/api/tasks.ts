import { apiRequest } from './client'
import type { Paginated, Task, TaskPriority, TaskStatus } from '../types'

export const listTasks = (orgId: string, projectId: string, params?: { status?: TaskStatus }) => {
  const q = params?.status ? `?status=${params.status}` : ''
  return apiRequest<Paginated<Task>>(`/organizations/${orgId}/projects/${projectId}/tasks${q}`)
}

export const getTask = (taskId: string) =>
  apiRequest<Task>(`/tasks/${taskId}`)

export const createTask = (orgId: string, projectId: string, data: {
  title: string; description?: string; priority?: TaskPriority; status?: TaskStatus; assigneeId?: string; dueDate?: string;
}) =>
  apiRequest<Task>(`/organizations/${orgId}/projects/${projectId}/tasks`, {
    method: 'POST', body: JSON.stringify(data),
  })

export const updateTask = (taskId: string, data: Partial<{
  title: string; description: string | null; priority: TaskPriority; assigneeId: string | null; dueDate: string | null; position: number;
}>) =>
  apiRequest<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(data) })

export const updateTaskStatus = (taskId: string, status: TaskStatus) =>
  apiRequest<Task>(`/tasks/${taskId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })

export const deleteTask = (taskId: string) =>
  apiRequest<null>(`/tasks/${taskId}`, { method: 'DELETE' })

export const archiveTask = (taskId: string) =>
  apiRequest<Task>(`/tasks/${taskId}/archive`, { method: 'PATCH' })
