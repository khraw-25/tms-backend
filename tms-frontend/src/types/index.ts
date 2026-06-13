export interface User {
  id: string
  email: string
  username: string
  firstName: string
  lastName: string
  avatarUrl?: string | null
  bio?: string | null
  headline?: string | null
  skills?: string[]
  isEmailVerified: boolean
  twoFactorEnabled: boolean
  createdAt: string
}

export interface AuthUser extends Partial<User> {
  id: string
  email: string
  username: string
}

export interface Session {
  id: string
  deviceName?: string | null
  ipaddress?: string | null
  current?: boolean
  createdAt: string
  lastUsedAt?: string | null
}

export type OrgRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export interface Organization {
  id: string
  name: string
  description?: string | null
  logoUrl?: string | null
  ownerId: string
  role?: OrgRole
  createdAt: string
  updatedAt?: string
  memberCount?: number
}

export interface OrgMember {
  id: string
  userId: string
  organizationId: string
  role: OrgRole
  joinedAt: string
  user: Pick<User, 'id' | 'username' | 'email' | 'firstName' | 'lastName' | 'avatarUrl'>
}

export type ProjectRole = 'ADMIN' | 'MEMBER'

export interface Project {
  id: string
  name: string
  description?: string | null
  organizationId: string
  createdById: string
  isArchived: boolean
  createdAt: string
  updatedAt: string
  role?: ProjectRole
}

export interface ProjectMember {
  id: string
  userId: string
  projectId: string
  role: ProjectRole
  user: Pick<User, 'id' | 'username' | 'email' | 'firstName' | 'lastName' | 'avatarUrl'>
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'

export interface Task {
  id: string
  title: string
  description?: string | null
  status: TaskStatus
  priority: TaskPriority
  projectId: string
  assigneeId?: string | null
  assignedById?: string | null
  createdById: string
  dueDate?: string | null
  completedAt?: string | null
  position?: number | null
  isArchived: boolean
  createdAt: string
  updatedAt: string
  assignee?: Pick<User, 'id' | 'username' | 'firstName' | 'lastName' | 'avatarUrl'> | null
  createdBy?: Pick<User, 'id' | 'username' | 'firstName' | 'lastName' | 'avatarUrl'> | null
}

export interface TaskComment {
  id: string
  taskId: string
  authorId: string
  content: string
  createdAt: string
  updatedAt: string
  author?: Pick<User, 'id' | 'username' | 'firstName' | 'lastName' | 'avatarUrl'>
}

export interface NotificationItem {
  id: string
  userId: string
  type: string
  title: string
  message: string
  entityId?: string | null
  entityType?: string | null
  isRead: boolean
  createdAt: string
}

export interface Activity {
  id: string
  actorId: string
  organizationId?: string | null
  projectId?: string | null
  taskId?: string | null
  type: string
  metadata?: Record<string, unknown> | null
  createdAt: string
  actor?: Pick<User, 'id' | 'username' | 'firstName' | 'lastName' | 'avatarUrl'>
}

export interface ApiResponse<T> {
  success: boolean
  statusCode: number
  message: string
  data: T
}

export interface ApiError {
  success: false
  message: string
  errors?: Array<{ field?: string; message: string }> | string | null
}

export interface Paginated<T> {
  organizations?: T[]
  projects?: T[]
  tasks?: T[]
  members?: T[]
  notifications?: T[]
  activities?: T[]
  comments?: T[]
  pagination?: {
    total: number
    page: number
    limit: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}
