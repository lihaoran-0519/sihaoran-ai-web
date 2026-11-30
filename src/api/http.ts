import type { ApiEnvelope, ApiErrorBody } from '@/types'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/utils/storage'

const API_BASE = import.meta.env.VITE_API_BASE || '/ai/api'

export class ApiError extends Error {
  status: number
  code?: string | number

  constructor(status: number, message: string, code?: string | number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

let refreshPromise: Promise<boolean> | null = null

function unwrap<T>(body: ApiEnvelope<T> | T): T {
  if (body && typeof body === 'object' && 'code' in body && 'data' in body) {
    const env = body as ApiEnvelope<T>
    if (env.code !== 0) {
      throw new ApiError(400, env.message || '请求失败', env.code)
    }
    return env.data
  }
  return body as T
}

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return false
    const body = (await res.json()) as ApiEnvelope<{
      accessToken: string
      refreshToken: string
    }>
    const data = unwrap(body)
    setTokens(data.accessToken, data.refreshToken)
    return true
  } catch {
    return false
  }
}

async function refreshOnce(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = tryRefreshToken().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getAccessToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401 && retry) {
    const ok = await refreshOnce()
    if (ok) {
      return request<T>(path, options, false)
    }
    clearTokens()
    if (!location.pathname.includes('/login')) {
      location.href = `${import.meta.env.BASE_URL}login`
    }
    throw new ApiError(401, '登录已过期，请重新登录')
  }

  if (!res.ok) {
    let message = `请求失败 (${res.status})`
    let code: string | number | undefined
    try {
      const body = (await res.json()) as ApiErrorBody
      if (body.message) message = body.message
      code = body.code
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message, code)
  }

  if (res.status === 204) {
    return undefined as T
  }

  const json = await res.json()
  return unwrap<T>(json)
}

export function getApiBase(): string {
  return API_BASE
}
