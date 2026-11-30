<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { Message } from '@/types'
import MessageItem from './MessageItem.vue'

const props = defineProps<{
  messages: Message[]
  loading?: boolean
}>()

const scroller = ref<HTMLElement | null>(null)

async function scrollToBottom(force = false) {
  await nextTick()
  const el = scroller.value
  if (!el) return
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120
  if (force || nearBottom) {
    el.scrollTop = el.scrollHeight
  }
}

watch(
  () => props.messages.map((m) => m.content + String(m.streaming)).join('|'),
  () => scrollToBottom(),
)

watch(
  () => props.messages.length,
  () => scrollToBottom(true),
)
</script>

<template>
  <div ref="scroller" class="message-list">
    <div v-if="loading" class="empty">加载消息中…</div>
    <div v-else-if="!messages.length" class="empty welcome">
      <h2>开始一段新对话</h2>
      <p>接入智谱 GLM 等 OpenAI 兼容模型，支持流式回复与会话落库。</p>
    </div>
    <MessageItem v-for="msg in messages" :key="msg.id" :message="msg" />
  </div>
</template>

<style scoped>
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 24px 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.empty {
  margin: auto;
  text-align: center;
  color: var(--muted);
  max-width: 420px;
}

.welcome h2 {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 1.6rem;
  color: var(--ink);
  font-weight: 650;
}

.welcome p {
  margin: 0;
  line-height: 1.6;
  font-size: 0.95rem;
}
</style>
