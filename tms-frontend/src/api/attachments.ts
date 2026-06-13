import { apiRequest } from './client'

export interface Attachment {
  id: string
  fileName: string
  fileUrl: string
  fileType: string
  fileSize: number
  taskId?: string | null
  commentId?: string | null
  uploadedById: string
  createdAt: string
}

export const listTaskAttachments = (taskId: string) =>
  apiRequest<{ attachments: Attachment[] }>(`/tasks/${taskId}/attachments`)

export const uploadTaskAttachments = (taskId: string, files: File[]) => {
  const fd = new FormData()
  files.forEach((f) => fd.append('files', f))
  return apiRequest<Attachment[]>(`/tasks/${taskId}/attachments`, {
    method: 'POST',
    body: fd,
  })
}

export const deleteTaskAttachment = (taskId: string, fileId: string) =>
  apiRequest<null>(`/tasks/${taskId}/attachments/${fileId}`, { method: 'DELETE' })
