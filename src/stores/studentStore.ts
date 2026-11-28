import { create } from 'zustand'

interface StudentState {
  anonToken: string | null
  sessionId: string | null
  sessionTitle: string | null
  nickname: string | null
  isJoined: boolean
  join: (token: string, sessionId: string, title: string, nickname: string) => void
  leave: () => void
}

export const useStudentStore = create<StudentState>((set) => ({
  anonToken: localStorage.getItem('anonToken'),
  sessionId: localStorage.getItem('studentSessionId'),
  sessionTitle: localStorage.getItem('studentSessionTitle'),
  nickname: localStorage.getItem('studentNickname'),
  isJoined: !!localStorage.getItem('anonToken'),

  join: (token, sessionId, title, nickname) => {
    localStorage.setItem('anonToken', token)
    localStorage.setItem('studentSessionId', sessionId)
    localStorage.setItem('studentSessionTitle', title)
    localStorage.setItem('studentNickname', nickname)
    set({ anonToken: token, sessionId, sessionTitle: title, nickname, isJoined: true })
  },

  leave: () => {
    localStorage.removeItem('anonToken')
    localStorage.removeItem('studentSessionId')
    localStorage.removeItem('studentSessionTitle')
    localStorage.removeItem('studentNickname')
    set({ anonToken: null, sessionId: null, sessionTitle: null, nickname: null, isJoined: false })
  },
}))
