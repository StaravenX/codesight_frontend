import { client } from './client'
import type { ArticleFeedItem, SearchResponse } from '@/types/api'

export interface SearchOptions {
  keyword?: string
  q?: string
  tagId?: string | number
  cursor?: string
  after?: string
  size?: number
}

export const searchApi = {
  search: async (params: SearchOptions): Promise<SearchResponse> => {
    const query = (params.q || params.keyword || '').trim()
    const cursorVal = params.after || params.cursor
    const res = await client.get<any>('/v1/search', {
      params: {
        q: query,
        size: params.size || 20,
        ...(cursorVal ? { after: cursorVal } : {}),
      },
    }) as any

    return {
      items: res?.items || [],
      total: res?.total ?? (res?.items?.length || 0),
      nextCursor: res?.nextCursor || res?.after,
      hasMore: !!res?.hasMore,
    }
  },

  getRelated: (id: string | number) =>
    client.get<ArticleFeedItem[]>(`/v1/articles/${id}/related`) as unknown as Promise<ArticleFeedItem[]>,
}
