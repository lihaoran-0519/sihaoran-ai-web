export type UserRole = 'USER' | 'SUPER_ADMIN'

export interface User {
  id: number
  username: string
  email?: string | null
  role?: UserRole | string
  tokenQuota?: number
  tokenUsed?: number
  tokenRemaining?: number
}

export interface AdminUser {
  id: number
  username: string
  email?: string | null
  role: string
  status: number
  tokenQuota: number
  tokenUsed: number
  tokenRemaining: number
  createdAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  tokenType?: string
  expiresInSeconds?: number
}

export interface LoginResult extends AuthTokens {
  user: User
}

export interface LlmModel {
  id: string
  name: string
  provider: string
  providerLabel: string
  isDefault?: boolean
}

export interface Conversation {
  id: number
  title: string
  updatedAt: string
  createdAt: string
}

export type MessageRole = 'user' | 'assistant' | 'system' | 'USER' | 'ASSISTANT' | 'SYSTEM'

export interface Message {
  id: number | string
  conversationId?: number
  role: MessageRole
  content: string
  createdAt: string
  streaming?: boolean
}

/** 后端统一响应包装 */
export interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}

export interface ApiErrorBody {
  message?: string
  code?: string | number
}
