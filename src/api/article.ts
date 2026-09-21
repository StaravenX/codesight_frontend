import { client } from './client'
import type { ArticleDetail, ArticleFeedPage } from '@/types/api'

export interface FeedQueryOptions {
  categoryId?: string | number
  tagId?: string | number
  authorId?: string | number
  cursor?: string
  size?: number
  sortBy?: 'RECOMMENDED' | 'NEWEST' | 'FOLLOWING'
}

export interface ArticleCreatePayload {
  title: string
  contentMd: string
  categoryId: string | number
  tagIds?: (string | number)[]
  coverUrl?: string
  summary?: string
  isDraft?: boolean
}

export interface ArticlePatchPayload {
  title?: string
  contentMd?: string
  categoryId?: string | number
  tagIds?: (string | number)[]
  coverUrl?: string
  summary?: string
  isDraft?: boolean
  status?: 'draft' | 'published' | 'offline' | 'deleted' | 'DRAFT' | 'PUBLISHED' | 'OFFLINE' | 'DELETED'
  visible?: 'public' | 'private' | 'PUBLIC' | 'PRIVATE'
  isTop?: boolean
}

export const articleApi = {
  getFeed: (params: FeedQueryOptions = {}) =>
    client.get<ArticleFeedPage>('/v1/articles/feed', {
      params: {
        size: 20,
        sortBy: 'RECOMMENDED',
        ...params,
      },
    }) as unknown as Promise<ArticleFeedPage>,

  getDetail: (id: string | number) =>
    client.get<ArticleDetail>(`/v1/articles/detail/${id}`) as unknown as Promise<ArticleDetail>,

  toggleLike: (id: string | number, isLike: boolean) =>
    client.post<boolean>(`/v1/articles/${id}/like`, null, {
      params: { isLike },
    }) as unknown as Promise<boolean>,

  toggleFavorite: (id: string | number, isFavorite: boolean) =>
    client.post<boolean>(`/v1/articles/${id}/favorite`, null, {
      params: { isFavorite },
    }) as unknown as Promise<boolean>,

  createArticle: (payload: ArticleCreatePayload) =>
    client.post<{ id: string; status: string }>('/v1/articles/create', payload) as unknown as Promise<{ id: string; status: string }>,

  updateArticle: (id: string | number, payload: ArticlePatchPayload) => {
    const body: Record<string, any> = { ...payload }
    if (body.status) {
      body.status = String(body.status).toLowerCase()
    }
    if (body.visible) {
      body.visible = String(body.visible).toLowerCase()
    }
    return client.patch<{ id: string; status: string }>(`/v1/articles/update/${id}`, body) as unknown as Promise<{
      id: string
      status: string
    }>
  },

  deleteArticle: (id: string | number) =>
    articleApi.updateArticle(id, { status: 'deleted' }),

  toggleVisibility: (id: string | number, visible: 'public' | 'private' | 'PUBLIC' | 'PRIVATE') =>
    articleApi.updateArticle(id, { visible: String(visible).toLowerCase() as any }),

  toggleTop: (id: string | number, isTop: boolean) =>
    articleApi.updateArticle(id, { isTop }),

  dislike: (id: string | number) =>
    client.post(`/v1/articles/${id}/dislike`),
}
