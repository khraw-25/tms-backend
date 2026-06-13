import { apiRequest } from './client'
import type { User } from '../types'

export const getMe = () => apiRequest<User>('/users/me')

export const updateProfile = (data: Partial<Pick<User, 'username' | 'firstName' | 'lastName' | 'bio' | 'headline' | 'skills'>>) =>
  apiRequest<User>('/users/me', { method: 'PATCH', body: JSON.stringify(data) })

export const changePassword = (currentPassword: string, newPassword: string) =>
  apiRequest<null>('/users/change-password', {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  })

export const uploadAvatar = (file: File) => {
  const fd = new FormData()
  fd.append('avatar', file)
  return apiRequest<{ avatarUrl: string }>('/users/avatar', { method: 'PATCH', body: fd })
}
