import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, ThumbsUp, MessageSquare, Check, ThumbsDown } from 'lucide-react'
import type { ArticleFeedItem } from '@/types/api'
import { formatNumber, formatRelativeTime } from '@/utils/format'
import { articleApi } from '@/api/article'
import { useAuthStore } from '@/store/authStore'

interface ArticleCardProps {
  article: ArticleFeedItem
  showDislike?: boolean
  showAuthor?: boolean
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  showDislike = true,
  showAuthor = true,
}) => {
  const { user, openLoginModal } = useAuthStore()

  const [isLiked, setIsLiked] = useState(article.isLiked ?? false)
  const [likeCount, setLikeCount] = useState(article.likeCount)
  const [disliked, setDisliked] = useState(false)

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!user) {
      openLoginModal()
      return
    }

    const nextState = !isLiked
    setIsLiked(nextState)
    setLikeCount((prev) => (nextState ? prev + 1 : Math.max(0, prev - 1)))

    try {
      await articleApi.toggleLike(article.id, nextState)
    } catch {
      setIsLiked(!nextState)
      setLikeCount((prev) => (!nextState ? prev + 1 : Math.max(0, prev - 1)))
    }
  }

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!user) {
      openLoginModal()
      return
    }
    setDisliked(true)
    try {
      await articleApi.dislike(article.id)
    } catch {}
  }

  const handleUndoDislike = (e: React.MouseEvent) => {
    e.stopPropagation()
    setDisliked(false)
  }

  if (disliked) {
    return (
      <div className="border-b border-gray-100 bg-gray-50/80 px-5 py-3 text-xs text-gray-500 flex items-center justify-between animate-in fade-in duration-200">
        <span className="flex items-center gap-1.5 font-medium">
          <Check size={14} className="text-emerald-500" />
          已标记不感兴趣，下次刷新将不再推荐此类内容
        </span>
        <button
          type="button"
          onClick={handleUndoDislike}
          className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
        >
          撤销
        </button>
      </div>
    )
  }

  return (
    <article
      onClick={() => window.open(`/article/${article.id}`, '_blank')}
      className="group cursor-pointer border-b border-gray-100 bg-white px-5 py-4 transition hover:bg-gray-50/70"
    >
      <div className="flex items-start justify-between gap-5">
        {/* 左侧主体内容区 */}
        <div className="flex-1 min-w-0">
          {/* 1. 标题 */}
          <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition line-clamp-1 mb-1.5">
            {article.title}
          </h2>

          {/* 2. 正文摘要 */}
          <p className="text-xs text-gray-500 line-clamp-1 mb-3 leading-relaxed">
            {article.summary || '暂无内容摘要'}
          </p>

          {/* 3. 底部信息栏与操作指标 */}
          <div className="flex items-center text-xs text-gray-400 gap-2.5">
            {showAuthor ? (
              <>
                <Link
                  to={`/user/${article.authorId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-gray-600 hover:text-blue-600 font-medium transition"
                >
                  {article.authorName || `极客_${article.authorId}`}
                </Link>
                <span className="text-gray-300">|</span>
              </>
            ) : article.publishTime ? (
              <>
                <span className="text-gray-500 font-normal">
                  {formatRelativeTime(article.publishTime)}
                </span>
                <span className="text-gray-300">|</span>
              </>
            ) : null}

            <span className="flex items-center gap-1 hover:text-gray-600 transition">
              <Eye size={13} />
              <span>{formatNumber(article.viewCount)}</span>
            </span>

            <button
              type="button"
              onClick={handleLike}
              className={`flex items-center gap-1 transition ${
                isLiked ? 'text-blue-600 font-semibold' : 'hover:text-blue-600'
              }`}
            >
              <ThumbsUp size={13} className={isLiked ? 'fill-blue-600 text-blue-600' : ''} />
              <span>{formatNumber(likeCount)}</span>
            </button>

            {article.commentCount > 0 && (
              <span className="flex items-center gap-1 hover:text-gray-600 transition">
                <MessageSquare size={13} />
                <span>{formatNumber(article.commentCount)}</span>
              </span>
            )}

            {/* 不感兴趣操作入口 */}
            {showDislike !== false && (
              <button
                type="button"
                onClick={handleDislike}
                className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-red-500 transition ml-1"
                title="对本篇内容不感兴趣"
              >
                <ThumbsDown size={11} />
              </button>
            )}

            {/* 右侧技术标签徽章 */}
            {article.tags && article.tags.length > 0 && (
              <div className="ml-auto flex items-center gap-2">
                {article.tags.slice(0, 3).map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/?tagId=${tag.id}&tagName=${encodeURIComponent(tag.name)}`}
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-md bg-gray-100/80 px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition"
                  >
                    {tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 右侧文章封面缩略图 */}
        {article.coverUrl && (
          <img
            src={article.coverUrl}
            alt={article.title}
            referrerPolicy="no-referrer"
            className="w-[120px] h-[80px] rounded object-cover shrink-0 border border-gray-100 shadow-2xs"
          />
        )}
      </div>
    </article>
  )
}
