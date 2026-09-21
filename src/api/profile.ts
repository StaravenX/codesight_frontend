import { client } from './client'
import { relationApi } from './relation'
import { useAuthStore } from '@/store/authStore'
import type { AuthorCard, UserProfile } from '@/types/api'

export const profileApi = {
  getMe: () =>
    client.get<UserProfile>('/v1/profile/me') as unknown as Promise<UserProfile>,

  getAuthorCard: async (authorId: string | number): Promise<AuthorCard> => {
    const idStr = String(authorId)
    const token = useAuthStore.getState().token?.accessToken

    // 并行拉取创作者名片基础资料与强一致的关注关系状态
    const cardPromise = client.get<any>(`/v1/profile/authors/${authorId}/`) as unknown as Promise<any>
    const relationPromise = token
      ? relationApi.getRelationStatus(authorId).catch(() => null)
      : Promise.resolve(null)

    const [data, relStatus] = await Promise.all([cardPromise, relationPromise])

    const isFollowing =
      relStatus?.following !== undefined
        ? Boolean(relStatus.following)
        : Boolean(data?.followed ?? data?.isFollowed ?? data?.isFollowing ?? false)

    return {
      ...data,
      id: String(data?.id ?? idStr),
      authorId: String(data?.id ?? idStr),
      viewCount: data?.viewsReceived ?? data?.viewCount ?? 0,
      viewsReceived: data?.viewsReceived ?? data?.viewCount ?? 0,
      likeCount: data?.likesReceived ?? data?.likeCount ?? 0,
      likesReceived: data?.likesReceived ?? data?.likeCount ?? 0,
      followerCount: data?.followerCount ?? 0,
      followingCount: data?.followingCount ?? 0,
      isFollowed: isFollowing,
      isFollowing,
    }
  },

  patchProfile: (data: Partial<UserProfile>) =>
    client.patch<UserProfile>('/v1/profile', data) as unknown as Promise<UserProfile>,

  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return client.post<UserProfile>('/v1/profile/avatar', formData) as unknown as Promise<UserProfile>
  },
}
