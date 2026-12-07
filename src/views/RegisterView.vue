<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/http'

const auth = useAuthStore()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请填写用户名和密码'
    return
  }
  if (password.value.length < 6) {
    error.value = '密码至少 6 位'
    return
  }
  if (password.value !== confirm.value) {
    error.value = '两次输入的密码不一致'
    return
  }
  loading.value = true
  try {
    await auth.register(username.value.trim(), password.value, email.value.trim() || undefined)
    await router.replace('/')
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="panel">
      <div class="brand">
        <span class="mark">AI</span>
        <div>
          <h1>创建账号</h1>
          <p>注册 Sihaoran AI</p>
        </div>
      </div>

      <form class="form" @submit.prevent="onSubmit">
        <label>
          <span>用户名</span>
          <input v-model="username" autocomplete="username" placeholder="字母/数字，建议英文" />
        </label>
        <label>
          <span>邮箱（可选）</span>
          <input v-model="email" type="email" autocomplete="email" placeholder="name@example.com" />
        </label>
        <label>
          <span>密码</span>
          <input
            v-model="password"
            type="password"
            autocomplete="new-password"
            placeholder="至少 6 位"
          />
        </label>
        <label>
          <span>确认密码</span>
          <input
            v-model="confirm"
            type="password"
            autocomplete="new-password"
            placeholder="再次输入密码"
          />
        </label>
        <p v-if="error" class="error">{{ error }}</p>
        <button type="submit" :disabled="loading">
          {{ loading ? '注册中…' : '注册并登录' }}
        </button>
      </form>

      <p class="foot">
        已有账号？
        <RouterLink to="/login">去登录</RouterLink>
      </p>
      <p class="icp">
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">粤ICP备2026199170号</a>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(ellipse 80% 60% at 10% 20%, rgba(45, 212, 191, 0.22), transparent 55%),
    radial-gradient(ellipse 70% 50% at 90% 80%, rgba(14, 116, 144, 0.18), transparent 50%),
    linear-gradient(160deg, #ecfeff 0%, #f8fafc 45%, #e2e8f0 100%);
}

.panel {
  width: min(420px, 100%);
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-radius: 22px;
  padding: 32px 28px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.1);
  animation: enter 0.45s ease both;
}

@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.brand {
  display: flex;
  gap: 14px;
  align-items: center;
  margin-bottom: 28px;
}

.mark {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #ecfdf5;
  background: linear-gradient(145deg, #0f766e, #155e75);
}

.brand h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.55rem;
  color: var(--ink);
}

.brand p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 0.9rem;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  color: #475569;
}

input {
  border: 1px solid rgba(15, 23, 42, 0.12);
  border-radius: 12px;
  padding: 12px 14px;
  font: inherit;
  background: #fff;
  color: var(--ink);
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

input:focus {
  border-color: rgba(15, 118, 110, 0.45);
  box-shadow: 0 0 0 3px rgba(45, 212, 191, 0.2);
}

button[type='submit'] {
  margin-top: 6px;
  border: none;
  border-radius: 12px;
  padding: 12px 16px;
  font: inherit;
  font-weight: 700;
  color: #ecfdf5;
  background: linear-gradient(135deg, #0f766e, #0e7490);
  cursor: pointer;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

button[type='submit']:hover:not(:disabled) {
  transform: translateY(-1px);
}

button[type='submit']:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error {
  margin: 0;
  color: #be123c;
  font-size: 0.88rem;
}

.foot {
  margin: 22px 0 0;
  text-align: center;
  color: var(--muted);
  font-size: 0.88rem;
}

.foot a {
  color: #0f766e;
  text-decoration: none;
  font-weight: 600;
}

.icp {
  margin: 14px 0 0;
  text-align: center;
  font-size: 0.75rem;
}

.icp a {
  color: var(--muted);
  text-decoration: none;
  font-weight: 500;
}

.icp a:hover {
  text-decoration: underline;
}

.foot a:hover {
  text-decoration: underline;
}
</style>
