import { client } from './client'
import type { StoragePresignResponse } from '@/types/api'

export interface StoragePresignPayload {
  postId: string
  scene: 'article_image' | 'article_content'
  contentType: string
  ext?: string
}

export const storageApi = {
  presign: (payload: StoragePresignPayload) =>
    client.post<StoragePresignResponse>('/v1/storage/presign', payload) as unknown as Promise<StoragePresignResponse>,

  uploadToOss: async (putUrl: string, file: File, headers: Record<string, string> = {}) => {
    const res = await fetch(putUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'image/png',
        ...headers,
      },
      body: file,
    })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`文件直传 OSS 失败 (${res.status} ${res.statusText}): ${errText}`)
    }
    // 返回可访问的 URL（去掉 query 参数部分）
    const cleanUrl = putUrl.split('?')[0]
    return cleanUrl
  },
}
