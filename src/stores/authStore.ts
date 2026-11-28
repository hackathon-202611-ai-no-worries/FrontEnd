import { create } from 'zustand'
import type { Professor } from '@/types/api'

interface AuthState {
  accessToken: string | null
  professor: Professor | null
  isAuthenticated: boolean
  login: (token: string, professor?: Professor) => void
  logout: () => void
  setProfessor: (p: Professor) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: localStorage.getItem('accessToken'),
  professor: null,
  isAuthenticated: !!localStorage.getItem('accessToken'),

  login: (token, professor) => {
    localStorage.setItem('accessToken', token)
    set({ accessToken: token, isAuthenticated: true, professor: professor ?? null })
  },

  logout: () => {
    localStorage.removeItem('accessToken')
    set({ accessToken: null, isAuthenticated: false, professor: null })
  },

  setProfessor: (p) => set({ professor: p }),
}))
