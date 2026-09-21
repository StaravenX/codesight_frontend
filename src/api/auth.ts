import { client } from './client'
import type { AuthResponse, TokenInfo } from '@/types/api'

const getIdentifierType = (identifier: string): 'email' | 'phone' => {
  return identifier.includes('@') ? 'email' : 'phone'
}

export const authApi = {
  sendCode: (identifier: string, scene: 'login' | 'register' | 'reset_password' = 'login') =>
    client.post<{ expireSeconds: number }>('/v1/auth/send-code', {
      identifier,
      scene,
      type: getIdentifierType(identifier),
    }),

  loginByPassword: (identifier: string, password: string) =>
    client.post<AuthResponse>('/v1/auth/login/password', {
      type: getIdentifierType(identifier),
      identifier,
      password,
    }) as unknown as Promise<AuthResponse>,

  loginByCode: (identifier: string, code: string) =>
    client.post<AuthResponse>('/v1/auth/login/code', {
      type: getIdentifierType(identifier),
      identifier,
      code,
    }) as unknown as Promise<AuthResponse>,

  register: (identifier: string, code: string, password?: string) =>
    client.post<AuthResponse>('/v1/auth/register', {
      type: getIdentifierType(identifier),
      identifier,
      code,
      password,
      agreeTerms: true,
    }) as unknown as Promise<AuthResponse>,

  logout: (refreshToken: string) =>
    client.post('/v1/auth/logout', { refreshToken }),

  refreshToken: (refreshToken: string) =>
    client.post<TokenInfo>('/v1/auth/token/refresh', { refreshToken }) as unknown as Promise<TokenInfo>,

  resetPassword: (identifier: string, code: string, newPassword: string) =>
    client.post<void>('/v1/auth/password/reset', {
      identifierType: getIdentifierType(identifier),
      identifier,
      code,
      newPassword,
    }),
}
