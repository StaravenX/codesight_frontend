import { create } from 'zustand'
import type { TokenInfo, UserProfile } from '@/types/api'

interface AuthState {
  user: UserProfile | null
  token: TokenInfo | null
  isLoginModalOpen: boolean
  setAuth: (user: UserProfile, token: TokenInfo) => void
  setToken: (token: TokenInfo) => void
  updateProfile: (profile: Partial<UserProfile>) => void
  clearAuth: () => void
  openLoginModal: () => void
  closeLoginModal: () => void
}

const STORAGE_KEY_USER = 'cs_auth_user'
const STORAGE_KEY_TOKEN = 'cs_auth_token'

const loadInitialUser = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const loadInitialToken = (): TokenInfo | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TOKEN)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: loadInitialUser(),
  token: loadInitialToken(),
  isLoginModalOpen: false,

  setAuth: (user, token) => {
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user))
    localStorage.setItem(STORAGE_KEY_TOKEN, JSON.stringify(token))
    set({ user, token })
  },

  setToken: (token) => {
    localStorage.setItem(STORAGE_KEY_TOKEN, JSON.stringify(token))
    set({ token })
  },

  updateProfile: (profile) => {
    set((state) => {
      if (!state.user) return state
      const updated = { ...state.user, ...profile }
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated))
      return { user: updated }
    })
  },

  clearAuth: () => {
    localStorage.removeItem(STORAGE_KEY_USER)
    localStorage.removeItem(STORAGE_KEY_TOKEN)
    set({ user: null, token: null })
  },

  openLoginModal: () => set({ isLoginModalOpen: true }),
  closeLoginModal: () => set({ isLoginModalOpen: false }),
}))
