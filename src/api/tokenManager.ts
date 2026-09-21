import axios from 'axios'
import { useAuthStore } from '@/store/authStore'
import type { Result, TokenInfo } from '@/types/api'

// 全局单例刷新 Promise，防止并发请求击穿导致 Token 轮转冲突
let refreshingPromise: Promise<TokenInfo> | null = null
let autoRefreshTimer: ReturnType<typeof setTimeout> | null = null
let isListenerBound = false

/**
 * 校验 Access Token 是否已经过期或即将过期
 * @param expiresAtStr 过期时间 ISO 字符串
 * @param bufferSeconds 预留缓冲时间（默认 120 秒，即过期前 2 分钟）
 */
export const isTokenExpiringSoon = (expiresAtStr?: string, bufferSeconds = 120): boolean => {
  if (!expiresAtStr) return true
  const expiresAt = new Date(expiresAtStr).getTime()
  if (isNaN(expiresAt)) return false
  return Date.now() + bufferSeconds * 1000 >= expiresAt
}

/**
 * 取消当前定时刷新任务
 */
export const cancelAutoRefresh = () => {
  if (autoRefreshTimer) {
    clearTimeout(autoRefreshTimer)
    autoRefreshTimer = null
  }
}

/**
 * 使用 Refresh Token 刷新令牌对（单例防并发）
 */
export const refreshTokens = async (): Promise<TokenInfo> => {
  if (refreshingPromise) {
    return refreshingPromise
  }

  const authStore = useAuthStore.getState()
  const refreshToken = authStore.token?.refreshToken

  if (!refreshToken) {
    authStore.clearAuth()
    throw new Error('未登录或无刷新令牌')
  }

  refreshingPromise = (async () => {
    try {
      const response = await axios.post<Result<TokenInfo>>('/api/v1/auth/token/refresh', {
        refreshToken,
      })

      const result = response.data
      if (!result || result.code !== 'SUCCESS' || !result.data?.accessToken) {
        throw new Error(result?.message || '令牌刷新失败')
      }

      const newTokens = result.data
      authStore.setToken(newTokens)
      scheduleAutoRefresh(newTokens)
      return newTokens
    } catch (error) {
      // 刷新失败表明 Refresh Token 已过期或被撤销，清空登录状态
      authStore.clearAuth()
      throw error
    } finally {
      refreshingPromise = null
    }
  })()

  return refreshingPromise
}

/**
 * 确保获取一个有效的 Access Token
 * 若当前令牌临近过期（30秒内），将主动平滑刷新
 */
export const ensureValidAccessToken = async (): Promise<string | null> => {
  const authStore = useAuthStore.getState()
  const token = authStore.token
  if (!token?.accessToken) {
    return null
  }

  if (isTokenExpiringSoon(token.accessTokenExpiresAt, 30)) {
    try {
      const refreshed = await refreshTokens()
      return refreshed.accessToken
    } catch {
      return null
    }
  }

  return token.accessToken
}

/**
 * 安排下一次静默主动刷新
 * 在 Access Token 过期前 2 分钟自动发起请求
 */
export const scheduleAutoRefresh = (token?: TokenInfo | null) => {
  cancelAutoRefresh()

  const currentToken = token || useAuthStore.getState().token
  if (!currentToken?.accessToken || !currentToken?.refreshToken) {
    return
  }

  const expiresAt = new Date(currentToken.accessTokenExpiresAt).getTime()
  if (isNaN(expiresAt)) return

  // 提前 2 分钟（120秒）刷新
  const refreshTime = expiresAt - 120 * 1000
  const delay = refreshTime - Date.now()

  if (delay <= 0) {
    // 已经进入刷新窗口，延迟 500ms 刷新
    autoRefreshTimer = setTimeout(() => {
      refreshTokens().catch(() => {})
    }, 500)
  } else {
    // 设置定时器静默刷新
    autoRefreshTimer = setTimeout(() => {
      refreshTokens().catch(() => {})
    }, delay)
  }
}

/**
 * 监听浏览器可见性与焦点，唤醒时自动检测并恢复有效令牌
 */
export const initTokenManager = () => {
  if (typeof window === 'undefined' || isListenerBound) return
  isListenerBound = true

  const handleWakeup = () => {
    const token = useAuthStore.getState().token
    if (token?.accessToken && isTokenExpiringSoon(token.accessTokenExpiresAt, 120)) {
      refreshTokens().catch(() => {})
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      handleWakeup()
    }
  })
  window.addEventListener('focus', handleWakeup)

  // 初始加载调度一次
  scheduleAutoRefresh()
}

// 订阅 Store 状态变更，单向解耦并保证 Token 更新时自动刷新调度生效
useAuthStore.subscribe((state, prevState) => {
  if (state.token !== prevState.token) {
    if (state.token) {
      scheduleAutoRefresh(state.token)
    } else {
      cancelAutoRefresh()
    }
  }
})

// 自动初始化浏览器事件监听
if (typeof window !== 'undefined') {
  initTokenManager()
}
