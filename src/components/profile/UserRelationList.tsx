import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { relationApi } from '@/api/relation'
import { useAuthStore } from '@/store/authStore'
import type { FollowUserItem } from '@/types/api'
import { formatNumber } from '@/utils/format'
import { Users, Loader2, AlertCircle } from 'lucide-react'

interface UserRelationListProps {
  type: 'following' | 'followers'
  userId: string | number
  onFollowChange?: (targetUserId: string, isFollow: boolean) => void
}

export const UserRelationList: React.FC<UserRelationListProps> = ({ type, userId, onFollowChange }) => {
  const { user, openLoginModal } = useAuthStore()

  const [items, setItems] = useState<FollowUserItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | undefined>()
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const fetchList = useCallback(
    async (isLoadMore = false) => {
      if (!userId) return

      if (isLoadMore) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError('')
      }

      try {
        const query = {
          userId,
          limit: 20,
          cursor: isLoadMore ? nextCursor : undefined,
        }

        const res =
          type === 'following'
            ? await relationApi.listFollowing(query)
            : await relationApi.listFollowers(query)

        const list = res?.items || []
        if (isLoadMore) {
          setItems((prev) => [...prev, ...list])
        } else {
          setItems(list)
        }
        setNextCursor(res?.nextCursor)
        setHasMore(Boolean(res?.hasMore))
      } catch (err: any) {
        setError(err.message || '获取列表失败')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [type, userId, nextCursor]
  )

  useEffect(() => {
    fetchList(false)
  }, [type, userId])

  const handleToggleFollow = async (targetItem: FollowUserItem) => {
    if (!user) {
      openLoginModal()
      return
    }

    const targetId = String(targetItem.userId)
    const nextState = !targetItem.followedByMe

    // 乐观更新
    setItems((prev) =>
      prev.map((it) => (String(it.userId) === targetId ? { ...it, followedByMe: nextState } : it))
    )

    try {
      if (nextState) {
        await relationApi.follow(targetId)
      } else {
        await relationApi.unfollow(targetId)
      }
      onFollowChange?.(targetId, nextState)
    } catch {
      // 失败回滚
      setItems((prev) =>
        prev.map((it) => (String(it.userId) === targetId ? { ...it, followedByMe: !nextState } : it))
      )
    }
  }

  if (loading) {
    return (
      <div className="divide-y divide-gray-100 p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center justify-between py-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-gray-200" />
              <div className="space-y-2">
                <div className="h-4 w-28 rounded bg-gray-200" />
                <div className="h-3 w-40 rounded bg-gray-100" />
              </div>
            </div>
            <div className="h-8 w-20 rounded-lg bg-gray-200" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500">
        <AlertCircle size={32} className="text-red-400 mb-2" />
        <p className="text-sm">{error}</p>
        <button
          onClick={() => fetchList(false)}
          className="mt-3 rounded-lg bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 cursor-pointer"
        >
          重新拉取
        </button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center text-gray-400">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 text-gray-400 mb-3">
          <Users size={24} />
        </div>
        <p className="text-sm">{type === 'following' ? '暂无关注的人' : '暂无粉丝'}</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-gray-100">
      {items.map((it) => {
        const isSelf = user?.id === String(it.userId)
        return (
          <div
            key={it.userId}
            className="flex items-center justify-between p-4 sm:px-6 transition hover:bg-gray-50/60"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Link
                to={`/user/${it.userId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-sm font-bold text-white shadow-xs">
                  {it.nickname ? it.nickname.slice(0, 1).toUpperCase() : '极'}
                </div>
              </Link>
              <div className="min-w-0">
                <Link
                  to={`/user/${it.userId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-gray-900 hover:text-blue-600 transition truncate block"
                >
                  {it.nickname || `用户_${it.userId}`}
                </Link>
                <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                  <span>{formatNumber(it.followerCount || 0)} 粉丝</span>
                  <span>·</span>
                  <span>{formatNumber(it.followingCount || 0)} 关注</span>
                </div>
              </div>
            </div>

            {!isSelf && (
              <button
                onClick={() => handleToggleFollow(it)}
                className={`shrink-0 ml-4 rounded-lg px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  it.followedByMe
                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    : 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                }`}
              >
                {it.followedByMe ? '已关注' : '+ 关注'}
              </button>
            )}
          </div>
        )
      })}

      {/* 加载更多 */}
      <div className="p-4 text-center">
        {hasMore ? (
          <button
            onClick={() => fetchList(true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 transition cursor-pointer"
          >
            {loadingMore ? <Loader2 size={13} className="animate-spin" /> : null}
            {loadingMore ? '正在加载更多...' : '加载更多'}
          </button>
        ) : (
          items.length > 8 && <span className="text-xs text-gray-400">已展示全部用户</span>
        )}
      </div>
    </div>
  )
}
