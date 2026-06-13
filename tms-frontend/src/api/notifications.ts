import { apiRequest } from './client'
import type { NotificationItem, Paginated } from '../types'

interface NotificationsResponse extends Paginated<NotificationItem> {
  unread?: number
}

export const listNotifications = (params?: { page?: number; limit?: number }) => {
  const qs = new URLSearchParams()
  if (params?.page) qs.set('page', String(params.page))
  if (params?.limit) qs.set('limit', String(params.limit))
  const q = qs.toString() ? `?${qs}` : ''
  return apiRequest<NotificationsResponse>(`/notifications${q}`)
}

export const markRead = (id: string) =>
  apiRequest<null>(`/notifications/${id}/read`, { method: 'PATCH' })

export const markAllRead = () =>
  apiRequest<null>('/notifications/read-all', { method: 'PATCH' })
