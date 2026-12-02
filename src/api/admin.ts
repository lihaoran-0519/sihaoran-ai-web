import type { AdminUser } from '@/types'
import { request } from './http'

export function listUsers() {
  return request<AdminUser[]>('/admin/users')
}

export function updateUserQuota(id: number, tokenQuota: number) {
  return request<AdminUser>(`/admin/users/${id}/quota`, {
    method: 'PATCH',
    body: JSON.stringify({ tokenQuota }),
  })
}

export function updateUserStatus(id: number, status: 0 | 1) {
  return request<AdminUser>(`/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
