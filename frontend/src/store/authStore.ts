import { create } from 'zustand'
import type { User } from '../api/types'
import { login as apiLogin, register as apiRegister, getMe, refreshTokens } from '../api/auth'
import { registerTokenRefreshCallback } from '../api/client'

interface AuthState {
  user: User | null
  token: string | null
  setToken: (token: string) => void
  login: (username: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
  bootstrap: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => {
  // Keep store token in sync when the axios interceptor silently refreshes it.
  registerTokenRefreshCallback((token) => set({ token }))

  return {
    user: null,
    token: localStorage.getItem('token'),

    setToken: (token) => {
      localStorage.setItem('token', token)
      set({ token })
    },

    login: async (username, password) => {
      const { access_token, refresh_token } = await apiLogin(username, password)
      localStorage.setItem('token', access_token)
      localStorage.setItem('refresh_token', refresh_token)
      const user = await getMe()
      set({ token: access_token, user })
    },

    register: async (username, email, password) => {
      await apiRegister(username, email, password)
      const { access_token, refresh_token } = await apiLogin(username, password)
      localStorage.setItem('token', access_token)
      localStorage.setItem('refresh_token', refresh_token)
      const user = await getMe()
      set({ token: access_token, user })
    },

    logout: () => {
      localStorage.removeItem('token')
      localStorage.removeItem('refresh_token')
      set({ token: null, user: null })
    },

    bootstrap: async () => {
      const token = localStorage.getItem('token')
      const storedRefresh = localStorage.getItem('refresh_token')
      if (!token && !storedRefresh) return

      // If access token is missing but refresh token exists, refresh proactively.
      if (!token && storedRefresh) {
        try {
          const { access_token, refresh_token } = await refreshTokens(storedRefresh)
          localStorage.setItem('token', access_token)
          localStorage.setItem('refresh_token', refresh_token)
          set({ token: access_token })
        } catch {
          localStorage.removeItem('refresh_token')
          return
        }
      }

      try {
        // The 401 interceptor handles expired access tokens automatically.
        const user = await getMe()
        set({ user, token: localStorage.getItem('token') })
      } catch {
        localStorage.removeItem('token')
        localStorage.removeItem('refresh_token')
        set({ token: null, user: null })
      }
    },
  }
})
