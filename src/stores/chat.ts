import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as chatApi from '@/api/chat'
import type { Conversation, LlmModel, Message } from '@/types'
import { useAuthStore } from '@/stores/auth'

const MODEL_KEY = 'sihaoran_ai_model'

function nowIso() {
  return new Date().toISOString()
}

function readStoredModel(): string {
  try {
    return localStorage.getItem(MODEL_KEY) || ''
  } catch {
    return ''
  }
}

export const useChatStore = defineStore('chat', () => {
  const conversations = ref<Conversation[]>([])
  const messages = ref<Message[]>([])
  const activeId = ref<number | null>(null)
  const loadingList = ref(false)
  const loadingMessages = ref(false)
  const streaming = ref(false)
  const error = ref('')
  const models = ref<LlmModel[]>([])
  const selectedModel = ref(readStoredModel())
  const loadingModels = ref(false)
  let abortController: AbortController | null = null

  const activeConversation = computed(() =>
    conversations.value.find((c) => c.id === activeId.value) || null,
  )

  const selectedModelMeta = computed(
    () => models.value.find((m) => m.id === selectedModel.value) || null,
  )

  function setSelectedModel(modelId: string) {
    selectedModel.value = modelId
    try {
      localStorage.setItem(MODEL_KEY, modelId)
    } catch {
      /* ignore */
    }
  }

  async function loadModels() {
    loadingModels.value = true
    try {
      const list = await chatApi.listModels()
      models.value = list
      if (!list.length) {
        selectedModel.value = ''
        return
      }
      const exists = list.some((m) => m.id === selectedModel.value)
      if (!exists) {
        const preferred = list.find((m) => m.isDefault) || list[0]
        setSelectedModel(preferred.id)
      }
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      loadingModels.value = false
    }
  }

  async function loadConversations() {
    loadingList.value = true
    error.value = ''
    try {
      conversations.value = await chatApi.listConversations()
      if (!activeId.value && conversations.value.length) {
        await selectConversation(conversations.value[0].id)
      }
    } catch (e) {
      error.value = (e as Error).message
    } finally {
      loadingList.value = false
    }
  }

  async function selectConversation(id: number) {
    if (streaming.value) {
      abortController?.abort()
      streaming.value = false
    }
    activeId.value = id
    loadingMessages.value = true
    error.value = ''
    try {
      messages.value = await chatApi.listMessages(id)
    } catch (e) {
      messages.value = []
      error.value = (e as Error).message
    } finally {
      loadingMessages.value = false
    }
  }

  async function createConversation() {
    error.value = ''
    try {
      const conv = await chatApi.createConversation()
      conversations.value = [conv, ...conversations.value]
      activeId.value = conv.id
      messages.value = []
      return conv
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  async function removeConversation(id: number) {
    error.value = ''
    try {
      await chatApi.deleteConversation(id)
      conversations.value = conversations.value.filter((c) => c.id !== id)
      if (activeId.value === id) {
        activeId.value = null
        messages.value = []
        if (conversations.value.length) {
          await selectConversation(conversations.value[0].id)
        }
      }
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  async function sendMessage(content: string) {
    const text = content.trim()
    if (!text || streaming.value) return

    error.value = ''
    let conversationId = activeId.value
    if (!conversationId) {
      const conv = await createConversation()
      conversationId = conv.id
    }

    const userMsg: Message = {
      id: `local-u-${Date.now()}`,
      conversationId,
      role: 'user',
      content: text,
      createdAt: nowIso(),
    }
    messages.value.push(userMsg)

    const assistantMsg: Message = {
      id: `local-a-${Date.now()}`,
      conversationId,
      role: 'assistant',
      content: '',
      createdAt: nowIso(),
      streaming: true,
    }
    messages.value.push(assistantMsg)
    streaming.value = true
    abortController = new AbortController()

    // 首条消息时用用户内容更新标题（乐观）
    const conv = conversations.value.find((c) => c.id === conversationId)
    if (conv && (conv.title === '新对话' || !conv.title)) {
      conv.title = text.slice(0, 30) || '新对话'
      conv.updatedAt = nowIso()
    }

    const auth = useAuthStore()
    let finished = false
    await chatApi.streamChat(
      conversationId,
      text,
      {
        onMeta(meta) {
          if (meta.userMessageId) userMsg.id = meta.userMessageId
        },
        onToken(token) {
          assistantMsg.content += token
        },
        onDone(finalMsg) {
          finished = true
          assistantMsg.streaming = false
          if (finalMsg?.id) assistantMsg.id = finalMsg.id
          if (finalMsg?.content) assistantMsg.content = finalMsg.content
          streaming.value = false
          if (conv) conv.updatedAt = nowIso()
          conversations.value = [
            ...conversations.value.filter((c) => c.id === conversationId),
            ...conversations.value.filter((c) => c.id !== conversationId),
          ]
          if (
            finalMsg?.tokenRemaining != null ||
            finalMsg?.tokenQuota != null ||
            finalMsg?.tokenUsed != null
          ) {
            auth.patchQuota({
              tokenRemaining: finalMsg.tokenRemaining,
              tokenQuota: finalMsg.tokenQuota,
              tokenUsed: finalMsg.tokenUsed,
            })
          } else {
            void auth.refreshProfile()
          }
        },
        onError(err) {
          finished = true
          assistantMsg.streaming = false
          if (!assistantMsg.content) {
            assistantMsg.content = `抱歉，请求失败：${err.message}`
          }
          streaming.value = false
          error.value = err.message
          if (err.message.includes('额度')) {
            void auth.refreshProfile()
          }
        },
      },
      abortController.signal,
      selectedModel.value || undefined,
    )

    // 无论流是否正常结束，都与服务端对齐一次，避免卡在「正在生成」
    if (conversationId) {
      try {
        const latest = await chatApi.listMessages(conversationId)
        if (latest.length) {
          messages.value = latest
        } else if (!finished && !assistantMsg.content) {
          assistantMsg.content = '回复已生成，请刷新后查看'
        }
      } catch {
        /* ignore */
      }
    }
    assistantMsg.streaming = false
    streaming.value = false
    void auth.refreshProfile()
  }

  function stopStreaming() {
    abortController?.abort()
    streaming.value = false
    const last = messages.value[messages.value.length - 1]
    if (last?.streaming) last.streaming = false
  }

  function reset() {
    stopStreaming()
    conversations.value = []
    messages.value = []
    activeId.value = null
    error.value = ''
  }

  return {
    conversations,
    messages,
    activeId,
    loadingList,
    loadingMessages,
    streaming,
    error,
    models,
    selectedModel,
    loadingModels,
    activeConversation,
    selectedModelMeta,
    setSelectedModel,
    loadModels,
    loadConversations,
    selectConversation,
    createConversation,
    removeConversation,
    sendMessage,
    stopStreaming,
    reset,
  }
})
