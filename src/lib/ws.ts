import type { WsMessage } from '@/types/api'

type WsHandler = (msg: WsMessage) => void

export class WsClient {
  private ws: WebSocket | null = null
  private handlers = new Set<WsHandler>()
  private pingInterval: ReturnType<typeof setInterval> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private sessionId: string | null = null
  private token: string | null = null
  private intentionalClose = false

  connect(sessionId: string, token: string) {
    this.sessionId = sessionId
    this.token = token
    this.intentionalClose = false
    this.doConnect()
  }

  private doConnect() {
    if (!this.sessionId || !this.token) return
    this.cleanup()

    const wsBase = import.meta.env.VITE_WS_URL
    if (wsBase) {
      this.ws = new WebSocket(`${wsBase}/ws/sessions/${this.sessionId}?token=${this.token}`)
    } else {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const host = window.location.host
      this.ws = new WebSocket(`${protocol}//${host}/ws/sessions/${this.sessionId}?token=${this.token}`)
    }

    this.ws.onopen = () => {
      this.pingInterval = setInterval(() => {
        this.ws?.send(JSON.stringify({ event: 'ping' }))
      }, 25000)
    }

    this.ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data) as WsMessage
        this.handlers.forEach((h) => h(msg))
      } catch {
        // ignore malformed messages
      }
    }

    this.ws.onclose = () => {
      this.clearPing()
      if (!this.intentionalClose) {
        this.reconnectTimer = setTimeout(() => this.doConnect(), 2000)
      }
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  disconnect() {
    this.intentionalClose = true
    this.cleanup()
    this.sessionId = null
    this.token = null
  }

  subscribe(handler: WsHandler) {
    this.handlers.add(handler)
    return () => { this.handlers.delete(handler) }
  }

  private cleanup() {
    this.clearPing()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.onclose = null
      this.ws.onerror = null
      this.ws.close()
      this.ws = null
    }
  }

  private clearPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
  }
}

export const wsClient = new WsClient()
