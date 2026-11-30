import type { LoginResult, User } from '@/types'
import { request } from './http'

export function login(username: string, password: string) {
  return request<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function register(username: string, password: string, email?: string) {
  return request<LoginResult>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, email }),
  })
}

export function fetchMe() {
  return request<User>('/auth/me')
}
