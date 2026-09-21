import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/store/authStore'
import type { Result } from '@/types/api'
import { refreshTokens, ensureValidAccessToken } from './tokenManager'

export const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  transformResponse: [
    (data) => {
      if (typeof data === 'string' && data.trim().length > 0) {
        try {
          const trimmed = data.trim()
          if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
            const safeData = data.replace(/([:\s\[,])(\d{16,})([,\}\]\s])/g, '$1"$2"$3')
            return JSON.parse(safeData)
          }
          return JSON.parse(data)
        } catch {
          try {
            return JSON.parse(data)
          } catch {
            return data
          }
        }
      }
      return data
    },
  ],
})

// 请求拦截器：注入 Bearer 令牌与适配 FormData（过期前主动无感刷新）
client.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const isPublicApi = config.url?.startsWith('/v1/categories') || (config as any).skipAuth
  if (!isPublicApi) {
    const validToken = await ensureValidAccessToken()
    if (validToken) {
      if (config.headers?.set) {
        config.headers.set('Authorization', `Bearer ${validToken}`)
      } else {
        config.headers.Authorization = `Bearer ${validToken}`
      }
    }
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

// 响应拦截器：统一解包与 401 单例令牌刷新
client.interceptors.response.use(
  (response) => {
    const data = response.data as Result<unknown>
    if (data && typeof data === 'object' && 'code' in data) {
      if (data.code === 'SUCCESS') {
        return data.data as any
      }
      return Promise.reject(new Error(data.message || '请求处理失败'))
    }
    return response.data
  },
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }
    const status = error.response?.status

    // 401 令牌刷新处理
    if (status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const newTokens = await refreshTokens()
        if (originalRequest.headers) {
          if (typeof (originalRequest.headers as any).set === 'function') {
            (originalRequest.headers as any).set('Authorization', `Bearer ${newTokens.accessToken}`)
          } else {
            originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`
          }
        }
        return client(originalRequest)
      } catch {
        // 刷新失败，针对只读 GET 请求去掉凭证以访客身份再尝试一次
        if (originalRequest.method?.toUpperCase() === 'GET' || !originalRequest.method) {
          if (originalRequest.headers) {
            delete (originalRequest.headers as any).Authorization
          }
          return client(originalRequest)
        }
        return Promise.reject(new Error('未登录或登录已过期'))
      }
    }

    const message =
      error.response?.data?.message ||
      (status === 401 ? '未登录或登录已过期' : error.message) ||
      '网络请求异常'
    return Promise.reject(new Error(message))
  }
)
