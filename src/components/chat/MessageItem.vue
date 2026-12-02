<script setup lang="ts">
import { computed } from 'vue'
import type { Message } from '@/types'
import { renderMarkdown } from '@/utils/markdown'

const props = defineProps<{
  message: Message
}>()

const roleClass = computed(() => String(props.message.role).toLowerCase())

const isUser = computed(() => roleClass.value === 'user')

const html = computed(() => {
  if (isUser.value) return ''
  return renderMarkdown(props.message.content)
})
</script>

<template>
  <div class="msg" :class="roleClass">
    <div class="avatar" aria-hidden="true">
      <span v-if="isUser">我</span>
      <span v-else>AI</span>
    </div>
    <div class="bubble">
      <div v-if="isUser" class="plain">{{ message.content }}</div>
      <div
        v-else-if="message.content"
        class="markdown"
        v-html="html"
      />
      <div v-else-if="message.streaming" class="thinking">正在生成…</div>
      <span v-if="message.streaming && message.content" class="cursor" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.msg {
  display: flex;
  gap: 12px;
  padding: 4px 0;
  animation: rise 0.28s ease both;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.msg.user .avatar {
  background: #134e4a;
  color: #99f6e4;
}

.msg.assistant .avatar {
  background: linear-gradient(145deg, #0f766e, #115e59);
  color: #ecfdf5;
}

.bubble {
  flex: 1;
  min-width: 0;
  position: relative;
  padding: 12px 14px;
  border-radius: 14px;
  line-height: 1.65;
  font-size: 0.95rem;
}

.msg.user .bubble {
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  color: var(--ink);
}

.msg.assistant .bubble {
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(15, 118, 110, 0.08);
  backdrop-filter: blur(8px);
  color: var(--ink);
}

.plain {
  white-space: pre-wrap;
  word-break: break-word;
}

.markdown :deep(p) {
  margin: 0 0 0.75em;
}

.markdown :deep(p:last-child) {
  margin-bottom: 0;
}

.markdown :deep(ul),
.markdown :deep(ol) {
  margin: 0.4em 0 0.8em;
  padding-left: 1.4em;
}

.markdown :deep(pre.code-block) {
  margin: 0.75em 0;
  padding: 12px 14px;
  border-radius: 10px;
  overflow-x: auto;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 0.85rem;
}

.markdown :deep(code) {
  font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, monospace;
  font-size: 0.88em;
}

.markdown :deep(:not(pre) > code) {
  background: rgba(15, 118, 110, 0.1);
  padding: 0.12em 0.4em;
  border-radius: 4px;
}

.markdown :deep(a) {
  color: #0f766e;
}

.thinking {
  color: #64748b;
  font-size: 0.9rem;
}

.cursor {
  display: inline-block;
  width: 7px;
  height: 1.05em;
  margin-left: 2px;
  vertical-align: text-bottom;
  background: #0f766e;
  animation: blink 1s steps(1) infinite;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}
</style>
