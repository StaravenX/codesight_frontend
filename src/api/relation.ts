import { client } from './client'
import type { FollowUserItem, RelationCursorPage } from '@/types/api'

export interface FollowListQuery {
  userId: string | number
  limit?: number
  cursor?: string
}

export const relationApi = {
  follow: (targetUserId: string | number) =>
    client.post(`/v1/relations/follow/do/${targetUserId}`),

  unfollow: (targetUserId: string | number) =>
    client.delete(`/v1/relations/follow/undo/${targetUserId}`),

  getRelationStatus: (targetUserId: string | number) =>
    client.get<{ following: boolean; followedBy: boolean }>(`/v1/relations/follow/status/${targetUserId}`) as unknown as Promise<{ following: boolean; followedBy: boolean }>,

  batchGetStatus: (targetUserIds: (string | number)[]) =>
    client.post<Record<string, boolean>>('/v1/relations/follow/batch-status', { targetUserIds }) as unknown as Promise<Record<string, boolean>>,

  listFollowing: (params: FollowListQuery) =>
    client.get<RelationCursorPage<FollowUserItem>>('/v1/relations/following', {
      params,
    }) as unknown as Promise<RelationCursorPage<FollowUserItem>>,

  listFollowers: (params: FollowListQuery) =>
    client.get<RelationCursorPage<FollowUserItem>>('/v1/relations/followers', {
      params,
    }) as unknown as Promise<RelationCursorPage<FollowUserItem>>,
}
