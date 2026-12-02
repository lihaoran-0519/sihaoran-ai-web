import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth'
import type { User } from '@/types'
import {
  clearTokens,
  getAccessToken,
  getStoredUser,
  setStoredUser,
  setTokens,
} from '@/utils/storage'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(getStoredUser<User>())
  const bootstrapped = ref(false)

  const isLoggedIn = computed(() => !!user.value && !!getAccessToken())
  const isSuperAdmin = computed(() => user.value?.role === 'SUPER_ADMIN')
  const tokenRemaining = computed(() => {
    if (user.value?.tokenRemaining != null) return Number(user.value.tokenRemaining)
    const quota = Number(user.value?.tokenQuota ?? 0)
    const used = Number(user.value?.tokenUsed ?? 0)
    return Math.max(0, quota - used)
  })

  function applyUser(next: User) {
    user.value = next
    setStoredUser(next)
  }

  async function bootstrap() {
    if (!getAccessToken()) {
      user.value = null
      bootstrapped.value = true
      return
    }
    try {
      const me = await authApi.fetchMe()
      applyUser(me)
    } catch {
      clearTokens()
      user.value = null
    } finally {
      bootstrapped.value = true
    }
  }

  async function refreshProfile() {
    if (!getAccessToken()) return
    try {
      const me = await authApi.fetchMe()
      applyUser(me)
    } catch {
      /* ignore */
    }
  }

  function patchQuota(partial: {
    tokenQuota?: number
    tokenUsed?: number
    tokenRemaining?: number
  }) {
    if (!user.value) return
    applyUser({
      ...user.value,
      ...partial,
    })
  }

  async function login(username: string, password: string) {
    const result = await authApi.login(username, password)
    setTokens(result.accessToken, result.refreshToken)
    applyUser(result.user)
  }

  async function register(username: string, password: string, email?: string) {
    const result = await authApi.register(username, password, email)
    setTokens(result.accessToken, result.refreshToken)
    applyUser(result.user)
  }

  function logout() {
    clearTokens()
    user.value = null
  }

  return {
    user,
    bootstrapped,
    isLoggedIn,
    isSuperAdmin,
    tokenRemaining,
    bootstrap,
    refreshProfile,
    patchQuota,
    login,
    register,
    logout,
  }
})
