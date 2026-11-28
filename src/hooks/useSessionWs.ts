import { useEffect, useRef } from 'react'
import { wsClient } from '@/lib/ws'
import type { WsMessage } from '@/types/api'

export function useSessionWs(
  sessionId: string | undefined,
  token: string | null,
  onMessage: (msg: WsMessage) => void,
) {
  const handlerRef = useRef(onMessage)
  handlerRef.current = onMessage

  useEffect(() => {
    if (!sessionId || !token) return

    wsClient.connect(sessionId, token)
    const unsub = wsClient.subscribe((msg) => handlerRef.current(msg))

    return () => {
      unsub()
      wsClient.disconnect()
    }
  }, [sessionId, token])
}
