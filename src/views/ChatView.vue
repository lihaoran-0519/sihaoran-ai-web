<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useChatStore } from '@/stores/chat'
import ConversationList from '@/components/chat/ConversationList.vue'
import MessageList from '@/components/chat/MessageList.vue'
import ChatInput from '@/components/chat/ChatInput.vue'

const auth = useAuthStore()
const chat = useChatStore()
const router = useRouter()
const sidebarOpen = ref(false)
const inputRef = ref<InstanceType<typeof ChatInput> | null>(null)

onMounted(async () => {
  await Promise.all([chat.loadConversations(), chat.loadModels(), auth.refreshProfile()])
  inputRef.value?.focus()
})

async function onNewChat() {
  await chat.createConversation()
  sidebarOpen.value = false
  inputRef.value?.focus()
}

async function onSelect(id: number) {
  await chat.selectConversation(id)
  sidebarOpen.value = false
  inputRef.value?.focus()
}

async function onRemove(id: number) {
  if (!confirm('确定删除这个会话吗？')) return
  await chat.removeConversation(id)
}

async function onSend(content: string) {
  await chat.sendMessage(content)
}

function onLogout() {
  chat.reset()
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="chat-layout">
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="side-top">
        <div class="logo">
          <span class="mark">AI</span>
          <div>
            <strong>Sihaoran</strong>
            <small>模型对话</small>
          </div>
        </div>
        <button type="button" class="new-btn" @click="onNewChat">新建对话</button>
      </div>

      <ConversationList
        :items="chat.conversations"
        :active-id="chat.activeId"
        :loading="chat.loadingList"
        @select="onSelect"
        @remove="onRemove"
      />

      <div class="side-foot">
        <div class="user-block">
          <div class="user">
            <span class="dot" />
            <span class="name">{{ auth.user?.username || '用户' }}</span>
          </div>
          <div class="quota" title="剩余 Token / 总额度">
            剩余 {{ auth.tokenRemaining.toLocaleString() }}
            <span v-if="auth.user?.tokenQuota != null">
              / {{ Number(auth.user.tokenQuota).toLocaleString() }}
            </span>
          </div>
          <RouterLink v-if="auth.isSuperAdmin" class="admin-link" to="/admin">账号管理</RouterLink>
        </div>
        <button type="button" class="ghost" @click="onLogout">退出</button>
      </div>
    </aside>

    <div v-if="sidebarOpen" class="backdrop" @click="sidebarOpen = false" />

    <main class="main">
      <header class="topbar">
        <button type="button" class="menu" aria-label="打开会话列表" @click="sidebarOpen = true">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="currentColor" d="M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h16v2H4v-2z" />
          </svg>
        </button>
        <h1>{{ chat.activeConversation?.title || '新对话' }}</h1>
        <a class="portal" href="https://sihaoran.cn/" target="_blank" rel="noreferrer">门户</a>
      </header>

      <p v-if="chat.error" class="banner">{{ chat.error }}</p>

      <MessageList :messages="chat.messages" :loading="chat.loadingMessages" />
      <ChatInput
        ref="inputRef"
        :disabled="chat.loadingMessages"
        :streaming="chat.streaming"
        :models="chat.models"
        :model-id="chat.selectedModel"
        :models-loading="chat.loadingModels"
        @update:model-id="chat.setSelectedModel"
        @send="onSend"
        @stop="chat.stopStreaming()"
      />
    </main>
  </div>
</template>

<style scoped>
.chat-layout {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 280px 1fr;
  background:
    radial-gradient(ellipse 70% 50% at 85% 0%, rgba(45, 212, 191, 0.12), transparent 55%),
    linear-gradient(180deg, #f1f5f9 0%, #e8eef3 100%);
}

.sidebar {
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), transparent 40%),
    #0f172a;
  color: #e2e8f0;
  --sidebar-text: #e2e8f0;
  --sidebar-muted: #94a3b8;
  border-right: 1px solid rgba(148, 163, 184, 0.12);
  z-index: 20;
}

.side-top {
  padding: 18px 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mark {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 0.75rem;
  font-weight: 800;
  background: linear-gradient(145deg, #14b8a6, #0e7490);
  color: #ecfdf5;
}

.logo strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1rem;
}

.logo small {
  color: var(--sidebar-muted);
  font-size: 0.75rem;
}

.new-btn {
  border: 1px dashed rgba(148, 163, 184, 0.35);
  background: rgba(255, 255, 255, 0.04);
  color: #ccfbf1;
  border-radius: 12px;
  padding: 10px 12px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.new-btn:hover {
  background: rgba(45, 212, 191, 0.12);
  border-color: rgba(45, 212, 191, 0.45);
}

.side-foot {
  margin-top: auto;
  padding: 12px 14px 16px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

.user-block {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.quota {
  font-size: 0.75rem;
  color: #94a3b8;
  padding-left: 16px;
}

.admin-link {
  padding-left: 16px;
  font-size: 0.78rem;
  color: #5eead4;
  text-decoration: none;
  font-weight: 600;
}

.admin-link:hover {
  text-decoration: underline;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #2dd4bf;
  box-shadow: 0 0 0 4px rgba(45, 212, 191, 0.15);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.88rem;
}

.ghost {
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  font: inherit;
  font-size: 0.85rem;
}

.ghost:hover {
  color: #fda4af;
}

.main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.topbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.05);
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(10px);
}

.topbar h1 {
  margin: 0;
  flex: 1;
  font-size: 1rem;
  font-weight: 650;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu {
  display: none;
  border: none;
  background: transparent;
  color: var(--ink);
  padding: 4px;
  cursor: pointer;
}

.portal {
  color: #0f766e;
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 600;
}

.portal:hover {
  text-decoration: underline;
}

.banner {
  margin: 0;
  padding: 10px 20px;
  background: #fff1f2;
  color: #9f1239;
  font-size: 0.88rem;
  border-bottom: 1px solid #fecdd3;
}

.backdrop {
  display: none;
}

@media (max-width: 860px) {
  .chat-layout {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: min(300px, 86vw);
    transform: translateX(-105%);
    transition: transform 0.22s ease;
  }

  .sidebar.open {
    transform: translateX(0);
  }

  .menu {
    display: grid;
  }

  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
    z-index: 15;
  }
}
</style>
