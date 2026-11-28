import type { ApiResponse } from '@/types/api'

const BASE = '/api/v1'

class ApiClient {
  private getProfessorToken(): string | null {
    return localStorage.getItem('accessToken')
  }

  private getStudentToken(): string | null {
    return localStorage.getItem('anonToken')
  }

  private getToken(): string | null {
    return this.getProfessorToken() || this.getStudentToken()
  }

  private async request<T>(path: string, options: RequestInit = {}, tokenOverride?: string | null): Promise<T> {
    const token = tokenOverride !== undefined ? tokenOverride : this.getToken()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch(`${BASE}${path}`, { ...options, headers })

    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: { code: 'UNKNOWN', message: res.statusText } }))
      throw new ApiRequestError(res.status, body.error?.code ?? 'UNKNOWN', body.error?.message ?? res.statusText)
    }

    if (res.status === 204) return undefined as T

    const json = await res.json() as ApiResponse<T>
    return json.data
  }

  get<T>(path: string) {
    return this.request<T>(path)
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' })
  }

  async downloadPdf(path: string, filename: string): Promise<void> {
    const token = this.getToken()
    const headers: Record<string, string> = {}
    if (token) headers['Authorization'] = `Bearer ${token}`

    const res = await fetch(`${BASE}${path}`, { headers })
    if (!res.ok) {
      throw new ApiRequestError(res.status, 'DOWNLOAD_FAILED', `PDF 다운로드 실패 (${res.status})`)
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  postAsStudent<T>(path: string, body?: unknown) {
    const token = this.getStudentToken()
    return this.request<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }, token)
  }

  deleteAsStudent<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' }, this.getStudentToken())
  }
}

export class ApiRequestError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export const api = new ApiClient()
