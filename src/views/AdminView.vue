<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as adminApi from '@/api/admin'
import type { AdminUser } from '@/types'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const users = ref<AdminUser[]>([])
const loading = ref(false)
const error = ref('')
const savingId = ref<number | null>(null)
const editingId = ref<number | null>(null)
const draftQuota = ref('')

onMounted(loadUsers)

async function loadUsers() {
  loading.value = true
  error.value = ''
  try {
    users.value = await adminApi.listUsers()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

function startEdit(row: AdminUser) {
  editingId.value = row.id
  draftQuota.value = String(row.tokenQuota)
}

function cancelEdit() {
  editingId.value = null
  draftQuota.value = ''
}

async function saveQuota(row: AdminUser) {
  const quota = Number(draftQuota.value)
  if (!Number.isFinite(quota) || quota < 0) {
    error.value = '请输入有效的非负整数额度'
    return
  }
  if (quota < row.tokenUsed) {
    error.value = `总额度不能小于已用额度 (${row.tokenUsed})`
    return
  }
  savingId.value = row.id
  error.value = ''
  try {
    const updated = await adminApi.updateUserQuota(row.id, Math.floor(quota))
    users.value = users.value.map((u) => (u.id === row.id ? updated : u))
    if (auth.user?.id === row.id) {
      auth.patchQuota({
        tokenQuota: updated.tokenQuota,
        tokenUsed: updated.tokenUsed,
        tokenRemaining: updated.tokenRemaining,
      })
    }
    cancelEdit()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    savingId.value = null
  }
}

async function toggleStatus(row: AdminUser) {
  if (auth.user?.id === row.id && row.status === 1) {
    error.value = '不能禁用自己的账号'
    return
  }
  const next = row.status === 1 ? 0 : 1
  savingId.value = row.id
  error.value = ''
  try {
    const updated = await adminApi.updateUserStatus(row.id, next)
    users.value = users.value.map((u) => (u.id === row.id ? updated : u))
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    savingId.value = null
  }
}

function formatTime(value: string) {
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}
</script>

<template>
  <div class="admin-page">
    <header class="bar">
      <div>
        <p class="eyebrow">SUPER ADMIN</p>
        <h1>账号与 Token 管理</h1>
      </div>
      <div class="actions">
        <button type="button" class="btn" :disabled="loading" @click="loadUsers">刷新</button>
        <RouterLink class="btn ghost" to="/">返回对话</RouterLink>
      </div>
    </header>

    <p v-if="error" class="banner">{{ error }}</p>
    <p v-if="loading" class="hint">加载中…</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>用户名</th>
            <th>角色</th>
            <th>状态</th>
            <th>已用</th>
            <th>总额度</th>
            <th>剩余</th>
            <th>注册时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in users" :key="row.id">
            <td>{{ row.id }}</td>
            <td>
              <strong>{{ row.username }}</strong>
              <small v-if="row.email">{{ row.email }}</small>
            </td>
            <td>
              <span class="tag" :class="{ admin: row.role === 'SUPER_ADMIN' }">{{ row.role }}</span>
            </td>
            <td>
              <span class="status" :class="{ on: row.status === 1 }">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </span>
            </td>
            <td>{{ Number(row.tokenUsed).toLocaleString() }}</td>
            <td>
              <template v-if="editingId === row.id">
                <input v-model="draftQuota" type="number" min="0" class="quota-input" />
              </template>
              <template v-else>
                {{ Number(row.tokenQuota).toLocaleString() }}
              </template>
            </td>
            <td>{{ Number(row.tokenRemaining).toLocaleString() }}</td>
            <td>{{ formatTime(row.createdAt) }}</td>
            <td class="ops">
              <template v-if="editingId === row.id">
                <button
                  type="button"
                  class="link"
                  :disabled="savingId === row.id"
                  @click="saveQuota(row)"
                >
                  保存
                </button>
                <button type="button" class="link muted" @click="cancelEdit">取消</button>
              </template>
              <template v-else>
                <button
                  type="button"
                  class="link"
                  :disabled="savingId === row.id"
                  @click="startEdit(row)"
                >
                  改额度
                </button>
                <button
                  type="button"
                  class="link"
                  :class="{ danger: row.status === 1 }"
                  :disabled="savingId === row.id"
                  @click="toggleStatus(row)"
                >
                  {{ row.status === 1 ? '禁用' : '启用' }}
                </button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="!loading && !users.length" class="hint">暂无用户</p>
    </div>
  </div>
</template>

<style scoped>
.admin-page {
  min-height: 100vh;
  padding: 28px 24px 48px;
  background:
    radial-gradient(ellipse 60% 40% at 10% 0%, rgba(20, 184, 166, 0.12), transparent 55%),
    linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%);
  color: #0f172a;
}

.bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0 0 4px;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  color: #0f766e;
  font-weight: 700;
}

h1 {
  margin: 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: 1.55rem;
}

.actions {
  display: flex;
  gap: 10px;
}

.btn {
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: #fff;
  color: #0f172a;
  border-radius: 10px;
  padding: 8px 14px;
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.btn.ghost {
  background: transparent;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.banner {
  margin: 0 0 12px;
  padding: 10px 14px;
  background: #fff1f2;
  color: #9f1239;
  border-radius: 10px;
  border: 1px solid #fecdd3;
}

.hint {
  color: #64748b;
}

.table-wrap {
  overflow: auto;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.04);
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 920px;
}

th,
td {
  padding: 12px 14px;
  text-align: left;
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
  font-size: 0.9rem;
  vertical-align: middle;
}

th {
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  background: rgba(248, 250, 252, 0.9);
}

td strong {
  display: block;
}

td small {
  color: #94a3b8;
}

.tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: #e2e8f0;
  font-size: 0.75rem;
  font-weight: 700;
}

.tag.admin {
  background: #ccfbf1;
  color: #0f766e;
}

.status {
  color: #b91c1c;
  font-weight: 600;
}

.status.on {
  color: #0f766e;
}

.quota-input {
  width: 120px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  font: inherit;
}

.ops {
  white-space: nowrap;
}

.link {
  border: none;
  background: transparent;
  color: #0f766e;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
  margin-right: 10px;
  padding: 0;
}

.link.muted {
  color: #64748b;
}

.link.danger {
  color: #be123c;
}

.link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 720px) {
  .bar {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
