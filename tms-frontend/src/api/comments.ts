import { apiRequest } from './client'
import type { Paginated, TaskComment } from '../types'

export const listTaskComments = (taskId: string) =>
  apiRequest<Paginated<TaskComment>>(`/tasks/${taskId}/comments`)

export const createComment = (taskId: string, content: string) =>
  apiRequest<TaskComment>(`/tasks/${taskId}/comments`, {
    method: 'POST', body: JSON.stringify({ content }),
  })

export const updateComment = (commentId: string, content: string) =>
  apiRequest<TaskComment>(`/comments/${commentId}`, {
    method: 'PATCH', body: JSON.stringify({ content }),
  })

export const deleteComment = (commentId: string) =>
  apiRequest<null>(`/comments/${commentId}`, { method: 'DELETE' })
