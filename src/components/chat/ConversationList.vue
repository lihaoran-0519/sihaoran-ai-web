<script setup lang="ts">
import type { Conversation } from '@/types'

defineProps<{
  items: Conversation[]
  activeId: number | null
  loading?: boolean
}>()

const emit = defineEmits<{
  select: [id: number]
  remove: [id: number]
}>()

function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  if (sameDay) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}
</script>

<template>
  <div class="conv-list">
    <div v-if="loading" class="hint">加载会话中…</div>
    <div v-else-if="!items.length" class="hint">还没有对话，点上方新建开始</div>
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="conv-item"
      :class="{ active: item.id === activeId }"
      @click="emit('select', item.id)"
    >
      <div class="conv-main">
        <span class="title">{{ item.title || '新对话' }}</span>
        <span class="time">{{ formatTime(item.updatedAt) }}</span>
      </div>
      <button
        type="button"
        class="delete"
        title="删除会话"
        @click.stop="emit('remove', item.id)"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"
          />
        </svg>
      </button>
    </button>
  </div>
</template>

<style scoped>
.conv-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  overflow-y: auto;
  flex: 1;
}

.hint {
  color: var(--sidebar-muted);
  font-size: 0.85rem;
  padding: 16px 12px;
  line-height: 1.5;
}

.conv-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  border: none;
  background: transparent;
  color: var(--sidebar-text);
  border-radius: 10px;
  padding: 10px 10px 10px 12px;
  cursor: pointer;
  text-align: left;
  transition: background 0.18s ease;
}

.conv-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.conv-item.active {
  background: rgba(45, 212, 191, 0.14);
}

.conv-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.92rem;
}

.time {
  font-size: 0.75rem;
  color: var(--sidebar-muted);
}

.delete {
  opacity: 0;
  border: none;
  background: transparent;
  color: var(--sidebar-muted);
  padding: 4px;
  border-radius: 6px;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.conv-item:hover .delete,
.conv-item.active .delete {
  opacity: 1;
}

.delete:hover {
  color: #fb7185;
  background: rgba(251, 113, 133, 0.12);
}
</style>
