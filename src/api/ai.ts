import { fetchEventSource } from '@microsoft/fetch-event-source'
import { client } from './client'
import { ensureValidAccessToken } from './tokenManager'
import type { AiChatPayload, SuggestQuestionsResponse } from '@/types/api'

export const aiApi = {
  suggestQuestions: (payload: {
    chatHistory?: Array<{ role: string; content: string }>
    articleContext?: {
      title?: string
      summary?: string
      tags?: string[]
      content?: string
    }
  }) =>
    client.post<SuggestQuestionsResponse>('/v1/ai/chat/suggest-questions', payload, {
      timeout: 60000,
    }) as unknown as Promise<SuggestQuestionsResponse>,

  streamChat: async (
    payload: AiChatPayload,
    callbacks: {
      onChunk: (text: string) => void
      onError?: (err: Error) => void
      onClose?: () => void
    },
    signal?: AbortSignal
  ) => {
    const token = await ensureValidAccessToken()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    await fetchEventSource('/api/v1/ai/chat/stream', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal,
      openWhenHidden: true,
      async onopen(res) {
        if (res.ok && res.headers.get('content-type')?.includes('text/event-stream')) {
          return
        }
        if (res.status === 401) {
          throw new Error('未授权，请先登录账号')
        }
        if (res.status === 429) {
          throw new Error('提问过于频繁，请稍候再试')
        }
        let errMsg = `服务响应异常 (${res.status})`
        try {
          const json = await res.json()
          if (json?.message) errMsg = json.message
        } catch {
          // ignore
        }
        throw new Error(errMsg)
      },
      onmessage(ev) {
        if (!ev.data || ev.data === '[DONE]') return
        try {
          const json = JSON.parse(ev.data)
          const choice = json.choices?.[0]
          const delta = choice?.delta?.content ?? choice?.message?.content ?? ''
          if (delta) {
            callbacks.onChunk(delta)
          }
        } catch {
          // 处理非 JSON 纯文本流
          callbacks.onChunk(ev.data)
        }
      },
      onerror(err) {
        callbacks.onError?.(err instanceof Error ? err : new Error(String(err)))
        throw err
      },
      onclose() {
        callbacks.onClose?.()
      },
    })
  },

  streamRagChat: async (
    payload:
      | string
      | {
          question: string
          chatHistory?: Array<{ role: string; content: string }>
        },
    callbacks: {
      onChunk: (text: string) => void
      onError?: (err: Error) => void
      onClose?: () => void
    },
    signal?: AbortSignal
  ) => {
    const token = await ensureValidAccessToken()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const bodyObj = typeof payload === 'string' ? { question: payload } : payload

    await fetchEventSource('/api/v1/ai/chat/rag', {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
      signal,
      openWhenHidden: true,
      async onopen(res) {
        if (res.ok && res.headers.get('content-type')?.includes('text/event-stream')) {
          return
        }
        if (res.status === 401) {
          throw new Error('未授权，请先登录账号')
        }
        if (res.status === 429) {
          throw new Error('提问过于频繁，请稍候再试')
        }
        let errMsg = `服务响应异常 (${res.status})`
        try {
          const json = await res.json()
          if (json?.message) errMsg = json.message
        } catch {
          // ignore
        }
        throw new Error(errMsg)
      },
      onmessage(ev) {
        if (!ev.data || ev.data === '[DONE]') return
        try {
          const json = JSON.parse(ev.data)
          const choice = json.choices?.[0]
          const delta = choice?.delta?.content ?? choice?.message?.content ?? ''
          if (delta) {
            callbacks.onChunk(delta)
          }
        } catch {
          callbacks.onChunk(ev.data)
        }
      },
      onerror(err) {
        callbacks.onError?.(err instanceof Error ? err : new Error(String(err)))
        throw err
      },
      onclose() {
        callbacks.onClose?.()
      },
    })
  },
}
