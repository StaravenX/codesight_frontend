import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { profileApi } from '@/api/profile'
import { relationApi } from '@/api/relation'
import { useAuthStore } from '@/store/authStore'
import type { AuthorCard } from '@/types/api'
import { formatNumber } from '@/utils/format'

interface AuthorProfileCardProps {
  authorId: string | number
}

export const AuthorProfileCard: React.FC<AuthorProfileCardProps> = ({ authorId }) => {
  const { user, openLoginModal } = useAuthStore()
  const [author, setAuthor] = useState<AuthorCard | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)

  useEffect(() => {
    if (!authorId) return
    profileApi
      .getAuthorCard(authorId)
      .then((data) => {
        setAuthor(data)
        setIsFollowing(data.isFollowing ?? false)
      })
      .catch(() => setAuthor(null))
  }, [authorId, user])

  if (!author) return null

  const targetId = author ? (author.id || author.authorId || String(authorId)) : String(authorId)
  const isSelf = Boolean(user?.id && targetId && String(user.id) === String(targetId))

  const handleFollow = async () => {
    if (!user) {
      openLoginModal()
      return
    }
    if (!targetId || isSelf) return

    const next = !isFollowing
    setIsFollowing(next)
    setAuthor((prev) =>
      prev ? { ...prev, followerCount: prev.followerCount + (next ? 1 : -1) } : null
    )

    try {
      if (next) {
        await relationApi.follow(targetId)
      } else {
        await relationApi.unfollow(targetId)
      }
    } catch {
      setIsFollowing(!next)
      setAuthor((prev) =>
        prev ? { ...prev, followerCount: prev.followerCount + (!next ? 1 : -1) } : null
      )
    }
  }

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-2xs mb-4">
      <div className="flex items-center gap-3">
        <Link to={`/user/${targetId}`}>
          <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-xs overflow-hidden">
            <span>{author.nickname ? author.nickname.slice(0, 1).toUpperCase() : '极'}</span>
            {author.avatar && (
              <img
                src={author.avatar}
                alt={author.nickname}
                className="absolute inset-0 h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            )}
          </div>
        </Link>
        <div className="overflow-hidden flex-1">
          <Link
            to={`/user/${targetId}`}
            className="text-sm font-bold text-gray-900 hover:text-blue-600 transition truncate block"
          >
            {author.nickname}
          </Link>
          <p className="text-xs text-gray-500 truncate">
            {author.jobTitle || '全栈架构师'} {author.company ? `@ ${author.company}` : ''}
          </p>
        </div>
      </div>

      {author.bio && (
        <p className="mt-2.5 text-xs text-gray-500 line-clamp-2 leading-relaxed">
          {author.bio}
        </p>
      )}

      {/* 创作者数据指标 */}
      <div className="mt-3.5 grid grid-cols-3 divide-x divide-gray-100 rounded-lg bg-gray-50/70 py-2 text-center text-xs">
        <div>
          <span className="block font-bold text-gray-800">{formatNumber(author.likeCount)}</span>
          <span className="text-[11px] text-gray-400">获赞总数</span>
        </div>
        <div>
          <span className="block font-bold text-gray-800">{formatNumber(author.viewCount)}</span>
          <span className="text-[11px] text-gray-400">文章阅读</span>
        </div>
        <div>
          <span className="block font-bold text-gray-800">{formatNumber(author.followerCount)}</span>
          <span className="text-[11px] text-gray-400">关注读者</span>
        </div>
      </div>

      {isSelf ? (
        <Link
          to={`/user/${targetId}`}
          className="mt-3.5 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition"
        >
          <span>进入我的主页</span>
        </Link>
      ) : (
        <button
          onClick={handleFollow}
          className={`mt-3.5 w-full rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
            isFollowing
              ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              : 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
          }`}
        >
          {isFollowing ? '已关注' : '+ 关注作者'}
        </button>
      )}
    </div>
  )
}
