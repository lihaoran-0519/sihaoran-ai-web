import type { ApiEnvelope, Conversation, LlmModel, Message } from '@/types'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/utils/storage'
import { getApiBase, request } from './http'

interface BackendMessage {
  id: number
  role: string
  content: string
  createdAt: string
}

function normalizeRole(role: string): Message['role'] {
  const lower = role.toLowerCase()
  if (lower === 'assistant' || lower === 'system' || lower === 'user') {
    return lower
  }
  return 'assistant'
}

function toMessage(raw: BackendMessage, conversationId: number): Message {
  return {
    id: raw.id,
    conversationId,
    role: normalizeRole(raw.role),
    content: raw.content,
    createdAt: raw.createdAt,
  }
}

export function listConversations() {
  return request<Conversation[]>('/conversations')
}

export function createConversation(title?: string) {
  return request<Conversation>('/conversations', {
    method: 'POST',
    body: JSON.stringify({ title: title || '新对话' }),
  })
}

export function deleteConversation(id: number) {
  return request<void>(`/conversations/${id}`, { method: 'DELETE' })
}

export function renameConversation(id: number, title: string) {
  return request<Conversation>(`/conversations/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ title }),
  })
}

export async function listMessages(conversationId: number) {
  const list = await request<BackendMessage[]>(`/conversations/${conversationId}/messages`)
  return list.map((m) => toMessage(m, conversationId))
}

export function listModels() {
  return request<LlmModel[]>('/models')
}

export interface ChatDonePayload extends Partial<Message> {
  tokenUsedDelta?: number
  tokenQuota?: number
  tokenUsed?: number
  tokenRemaining?: number
}

export interface ChatStreamHandlers {
  onToken: (token: string) => void
  onMeta?: (meta: { conversationId: number; userMessageId: number }) => void
  onDone?: (message?: ChatDonePayload) => void
  onError?: (error: Error) => void
}

async function ensureAccessToken(): Promise<string | null> {
  let token = getAccessToken()
  if (token) return token

  const refreshToken = getRefreshToken()
  if (!refreshToken) return null

  try {
    const res = await fetch(`${getApiBase()}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as ApiEnvelope<{
      accessToken: string
      refreshToken: string
    }>
    if (body.code !== 0 || !body.data) return null
    setTokens(body.data.accessToken, body.data.refreshToken)
    return body.data.accessToken
  } catch {
    return null
  }
}

/**
 * 对接后端 SseEmitter 命名事件：
 * event: meta|delta|done|error
 * data: {...}
 */
export async function streamChat(
  conversationId: number,
  content: string,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal,
  model?: string,
): Promise<void> {
  const token = await ensureAccessToken()
  if (!token) {
    clearTokens()
    handlers.onError?.(new Error('未登录或登录已过期'))
    return
  }

  let res: Response
  try {
    res = await fetch(`${getApiBase()}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ conversationId, content, model }),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    handlers.onError?.(err as Error)
    return
  }

  if (!res.ok || !res.body) {
    let message = `聊天请求失败 (${res.status})`
    try {
      const body = await res.json()
      if (body?.message) message = body.message
    } catch {
      /* ignore */
    }
    handlers.onError?.(new Error(message))
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let eventName = 'message'

  const dispatch = (event: string, data: string) => {
    if (!data || data === '[DONE]') {
      if (data === '[DONE]') handlers.onDone?.()
      return
    }

    let json: Record<string, unknown>
    try {
      json = JSON.parse(data) as Record<string, unknown>
    } catch {
      if (event === 'delta' || event === 'message') handlers.onToken(data)
      return
    }

    switch (event) {
      case 'meta':
        handlers.onMeta?.({
          conversationId: Number(json.conversationId),
          userMessageId: Number(json.userMessageId),
        })
        break
      case 'delta':
      case 'message': {
        const tokenText = String(json.content ?? json.delta ?? '')
        if (tokenText) handlers.onToken(tokenText)
        break
      }
      case 'done':
        handlers.onDone?.({
          id: (json.assistantMessageId as number | string) ?? undefined,
          content: typeof json.content === 'string' ? json.content : undefined,
          role: 'assistant',
          tokenUsedDelta:
            json.tokenUsedDelta != null ? Number(json.tokenUsedDelta) : undefined,
          tokenQuota: json.tokenQuota != null ? Number(json.tokenQuota) : undefined,
          tokenUsed: json.tokenUsed != null ? Number(json.tokenUsed) : undefined,
          tokenRemaining:
            json.tokenRemaining != null ? Number(json.tokenRemaining) : undefined,
        })
        break
      case 'error':
        handlers.onError?.(new Error(String(json.message || json.error || '生成失败')))
        break
      default: {
        if (json.error || json.message) {
          handlers.onError?.(new Error(String(json.message || json.error)))
        } else {
          const tokenText = String(json.content ?? json.delta ?? '')
          if (tokenText) handlers.onToken(tokenText)
        }
      }
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      // SSE 事件以空行分隔
      const chunks = buffer.split(/\r?\n\r?\n/)
      buffer = chunks.pop() || ''

      for (const chunk of chunks) {
        eventName = 'message'
        const lines = chunk.split(/\r?\n/)
        const dataLines: string[] = []

        for (const line of lines) {
          if (!line || line.startsWith(':')) continue
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim()
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trimStart())
          }
        }

        if (dataLines.length) {
          dispatch(eventName, dataLines.join('\n'))
          if (eventName === 'done' || eventName === 'error') return
        }
      }
    }
    handlers.onDone?.()
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    handlers.onError?.(err as Error)
  }
}
