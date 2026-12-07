<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { LlmModel } from '@/types'

const props = defineProps<{
  disabled?: boolean
  streaming?: boolean
  models?: LlmModel[]
  modelId?: string
  modelsLoading?: boolean
}>()

const emit = defineEmits<{
  send: [content: string]
  stop: []
  'update:modelId': [value: string]
}>()

const text = ref('')
const textarea = ref<HTMLTextAreaElement | null>(null)

const modelValue = computed({
  get: () => props.modelId || '',
  set: (value: string) => emit('update:modelId', value),
})

function resize() {
  const el = textarea.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`
}

async function focus() {
  await nextTick()
  textarea.value?.focus()
}

function submit() {
  if (props.streaming) {
    emit('stop')
    return
  }
  const value = text.value.trim()
  if (!value || props.disabled) return
  emit('send', value)
  text.value = ''
  nextTick(resize)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submit()
  }
}

defineExpose({ focus })
</script>

<template>
  <div class="composer">
    <div class="toolbar">
      <label class="model-picker">
        <span>模型</span>
        <select
          v-model="modelValue"
          :disabled="streaming || modelsLoading || !(models && models.length)"
        >
          <option v-if="!models?.length" value="">
            {{ modelsLoading ? '加载模型中…' : '暂无可用模型' }}
          </option>
          <option v-for="m in models" :key="m.id" :value="m.id">
            {{ m.name }} · {{ m.providerLabel }}
          </option>
        </select>
      </label>
    </div>
    <div class="box">
      <textarea
        ref="textarea"
        v-model="text"
        rows="1"
        placeholder="输入消息，Enter 发送，Shift+Enter 换行"
        :disabled="disabled && !streaming"
        @input="resize"
        @keydown="onKeydown"
      />
      <button
        type="button"
        class="send"
        :class="{ stop: streaming }"
        :disabled="(!streaming && !text.trim()) || (disabled && !streaming)"
        @click="submit"
      >
        {{ streaming ? '停止' : '发送' }}
      </button>
    </div>
    <p class="tip">
      内容由大模型生成，请注意甄别。API Key 仅保存在服务端。
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">粤ICP备2026199170号</a>
    </p>
  </div>
</template>

<style scoped>
.composer {
  padding: 8px 20px 20px;
}

.toolbar {
  display: flex;
  justify-content: flex-start;
  margin: 0 2px 8px;
}

.model-picker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: #64748b;
}

.model-picker select {
  min-width: 220px;
  max-width: min(70vw, 360px);
  border: 1px solid rgba(15, 23, 42, 0.1);
  background: rgba(255, 255, 255, 0.92);
  border-radius: 10px;
  padding: 7px 10px;
  font: inherit;
  color: var(--ink);
  cursor: pointer;
}

.model-picker select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.box {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 16px;
  padding: 10px 10px 10px 14px;
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.box:focus-within {
  border-color: rgba(15, 118, 110, 0.35);
  box-shadow: 0 10px 30px rgba(15, 118, 110, 0.1);
}

textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  font: inherit;
  color: var(--ink);
  line-height: 1.5;
  max-height: 160px;
  padding: 6px 0;
}

textarea::placeholder {
  color: #94a3b8;
}

.send {
  border: none;
  border-radius: 12px;
  padding: 10px 16px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  background: #0f766e;
  color: #ecfdf5;
  transition: transform 0.15s ease, background 0.15s ease, opacity 0.15s ease;
}

.send:hover:not(:disabled) {
  background: #0d9488;
  transform: translateY(-1px);
}

.send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.send.stop {
  background: #be123c;
  color: #fff1f2;
}

.tip {
  margin: 10px 4px 0;
  font-size: 0.75rem;
  color: var(--muted);
  text-align: center;
}

.tip a {
  color: inherit;
  margin-left: 6px;
}
</style>
