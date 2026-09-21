import React, { useState } from 'react'
import { ThumbsUp, ThumbsDown, Bookmark, MessageSquare, Share2, Check } from 'lucide-react'
import { articleApi } from '@/api/article'
import { useAuthStore } from '@/store/authStore'
import { formatNumber } from '@/utils/format'

interface ActionFloatingProps {
  articleId: string
  initialLikeCount: number
  initialIsLiked: boolean
  initialFavoriteCount: number
  initialIsFavorited: boolean
  commentCount: number
}

export const ActionFloating: React.FC<ActionFloatingProps> = ({
  articleId,
  initialLikeCount,
  initialIsLiked,
  initialFavoriteCount,
  initialIsFavorited,
  commentCount,
}) => {
  const { user, openLoginModal } = useAuthStore()

  const [isLiked, setIsLiked] = useState(initialIsLiked)
  const [likeCount, setLikeCount] = useState(initialLikeCount)

  const [isFavorited, setIsFavorited] = useState(initialIsFavorited)
  const [favoriteCount, setFavoriteCount] = useState(initialFavoriteCount)

  const [isDisliked, setIsDisliked] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleToggleLike = async () => {
    if (!user) {
      openLoginModal()
      return
    }

    const next = !isLiked
    setIsLiked(next)
    setLikeCount((c) => (next ? c + 1 : Math.max(0, c - 1)))

    try {
      await articleApi.toggleLike(articleId, next)
    } catch {
      setIsLiked(!next)
      setLikeCount((c) => (!next ? c + 1 : Math.max(0, c - 1)))
    }
  }

  const handleToggleFavorite = async () => {
    if (!user) {
      openLoginModal()
      return
    }

    const next = !isFavorited
    setIsFavorited(next)
    setFavoriteCount((c) => (next ? c + 1 : Math.max(0, c - 1)))

    try {
      await articleApi.toggleFavorite(articleId, next)
    } catch {
      setIsFavorited(!next)
      setFavoriteCount((c) => (!next ? c + 1 : Math.max(0, c - 1)))
    }
  }

  const handleDislike = async () => {
    if (!user) {
      openLoginModal()
      return
    }
    const next = !isDisliked
    setIsDisliked(next)
    try {
      if (next) {
        await articleApi.dislike(articleId)
      }
    } catch {
      setIsDisliked(!next)
    }
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-4 items-center">
      {/* 点赞 */}
      <button
        type="button"
        onClick={handleToggleLike}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105 active:scale-95 ${
          isLiked ? 'text-blue-600 shadow-blue-500/20' : 'text-gray-500 hover:text-blue-600'
        }`}
        title="点赞"
      >
        <ThumbsUp size={18} className={isLiked ? 'fill-blue-600' : ''} />
        {likeCount > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-xs ${
              isLiked ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {formatNumber(likeCount)}
          </span>
        )}
      </button>

      {/* 收藏 */}
      <button
        type="button"
        onClick={handleToggleFavorite}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105 active:scale-95 ${
          isFavorited ? 'text-blue-600 shadow-blue-500/20' : 'text-gray-500 hover:text-blue-600'
        }`}
        title="收藏"
      >
        <Bookmark size={18} className={isFavorited ? 'fill-blue-600' : ''} />
        {favoriteCount > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-xs ${
              isFavorited ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {formatNumber(favoriteCount)}
          </span>
        )}
      </button>

      {/* 评论 */}
      <button
        type="button"
        onClick={() => {
          document.getElementById('comments-section')?.scrollIntoView({ behavior: 'smooth' })
        }}
        className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-500 shadow-md transition hover:scale-105 hover:text-blue-600 active:scale-95"
        title="直达评论"
      >
        <MessageSquare size={18} />
        {commentCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 shadow-xs">
            {formatNumber(commentCount)}
          </span>
        )}
      </button>

      {/* 不感兴趣 */}
      <button
        type="button"
        onClick={handleDislike}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition hover:scale-105 active:scale-95 ${
          isDisliked ? 'text-red-500 shadow-red-500/20' : 'text-gray-400 hover:text-red-500'
        }`}
        title={isDisliked ? '已标记不感兴趣' : '不感兴趣'}
      >
        <ThumbsDown size={18} className={isDisliked ? 'fill-red-500' : ''} />
      </button>

      {/* 分享 */}
      <button
        type="button"
        onClick={handleShare}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-500 shadow-md transition hover:scale-105 hover:text-blue-600 active:scale-95"
        title="复制分享链接"
      >
        {copied ? <Check size={18} className="text-emerald-500" /> : <Share2 size={18} />}
      </button>
    </div>
  )
}
