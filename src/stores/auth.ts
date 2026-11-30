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

  async function bootstrap() {
    if (!getAccessToken()) {
      user.value = null
      bootstrapped.value = true
      return
    }
    try {
      const me = await authApi.fetchMe()
      user.value = me
      setStoredUser(me)
    } catch {
      clearTokens()
      user.value = null
    } finally {
      bootstrapped.value = true
    }
  }

  async function login(username: string, password: string) {
    const result = await authApi.login(username, password)
    setTokens(result.accessToken, result.refreshToken)
    user.value = result.user
    setStoredUser(result.user)
  }

  async function register(username: string, password: string, email?: string) {
    const result = await authApi.register(username, password, email)
    setTokens(result.accessToken, result.refreshToken)
    user.value = result.user
    setStoredUser(result.user)
  }

  function logout() {
    clearTokens()
    user.value = null
  }

  return {
    user,
    bootstrapped,
    isLoggedIn,
    bootstrap,
    login,
    register,
    logout,
  }
})
