import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { articleApi } from '@/api/article'
import { searchApi } from '@/api/search'
import { profileApi } from '@/api/profile'
import type { ArticleDetail as IArticleDetail, ArticleFeedItem, AuthorCard } from '@/types/api'
import { ActionFloating } from '@/components/article/ActionFloating'
import { ArticleToc } from '@/components/article/ArticleToc'
import { AuthorProfileCard } from '@/components/article/AuthorProfileCard'
import { AiCompanionDrawer } from '@/components/ai/AiCompanionDrawer'
import { MarkdownRenderer } from '@/components/common/MarkdownRenderer'
import { formatRelativeTime, formatDateTime, formatNumber } from '@/utils/format'
import { Clock, Eye, AlertCircle, ArrowLeft } from 'lucide-react'

export const ArticleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [article, setArticle] = useState<IArticleDetail | null>(null)
  const [author, setAuthor] = useState<AuthorCard | null>(null)
  const [relatedArticles, setRelatedArticles] = useState<ArticleFeedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setLoading(true)
    setError('')

    Promise.allSettled([articleApi.getDetail(id), searchApi.getRelated(id)])
      .then(([detailRes, relatedRes]) => {
        if (detailRes.status === 'fulfilled' && detailRes.value) {
          const detail = detailRes.value
          setArticle(detail)
          if (detail.authorId) {
            profileApi.getAuthorCard(detail.authorId).then(setAuthor).catch(() => {})
          }
        } else {
          const errMsg = detailRes.status === 'rejected' ? detailRes.reason?.message : '文章不存在或已被删除'
          setError(errMsg || '文章不存在或已被删除')
        }

        if (relatedRes.status === 'fulfilled' && relatedRes.value) {
          setRelatedArticles(relatedRes.value || [])
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 animate-pulse space-y-4">
        <div className="h-8 w-2/3 rounded bg-gray-200" />
        <div className="h-4 w-1/3 rounded bg-gray-200" />
        <div className="h-64 rounded-xl bg-gray-100" />
      </div>
    )
  }

  if (error || !article) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-center">
        <AlertCircle size={40} className="text-red-400 mb-3" />
        <h2 className="text-base font-bold text-gray-800 mb-2">{error || '加载文章失败'}</h2>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          <ArrowLeft size={14} /> 返回首页
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f4f5f5] pb-20 pt-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative flex justify-center gap-6 items-start">
          {/* 左侧悬浮交互条 */}
          <div className="hidden xl:block w-12 shrink-0 sticky top-28 z-20">
            <ActionFloating
              articleId={article.id}
              initialLikeCount={article.likeCount}
              initialIsLiked={article.isLiked}
              initialFavoriteCount={article.favoriteCount}
              initialIsFavorited={article.isFavorited}
              commentCount={article.commentCount}
            />
          </div>

          {/* 中间主阅读区 */}
          <main className="w-full max-w-[820px] rounded-xl border border-gray-100 bg-white p-6 sm:p-10 shadow-2xs">
            {/* 文章大标题 */}
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 leading-tight">
              {article.title}
            </h1>

            {/* 文章元信息（参考掘金截图：删除头像，单行纯净展示作者名、时间、阅读量与阅读时长） */}
            <div className="my-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500">
              <Link
                to={`/user/${article.authorId}`}
                className="font-bold text-gray-800 hover:text-blue-600 transition"
              >
                {author?.nickname || `极客创作者_${article.authorId}`}
              </Link>
              <span className="text-gray-400">
                {formatDateTime(article.publishTime) || formatRelativeTime(article.publishTime)}
              </span>
              <span className="flex items-center gap-1 text-gray-400">
                <Eye size={13} />
                <span>{formatNumber(article.viewCount)} 阅读</span>
              </span>
              <span className="flex items-center gap-1 text-gray-400">
                <Clock size={13} />
                <span>阅读 {article.readTimeMinutes || 3} 分钟</span>
              </span>
            </div>


            {/* 正文 Markdown 渲染 */}
            <MarkdownRenderer content={article.contentMd} />

            {/* 文章标签 */}
            {article.tags && article.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-5">
                <span className="text-xs text-gray-400">相关标签:</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/?tagId=${tag.id}&tagName=${encodeURIComponent(tag.name)}`}
                    className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100 transition cursor-pointer"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}

          </main>

          {/* 右侧：作者名片 + 目录树 + 相关推荐（参考掘金截图布局） */}
          <div className="hidden lg:block w-[280px] shrink-0 sticky top-20 space-y-4">
            <AuthorProfileCard authorId={article.authorId} />
            <ArticleToc toc={article.toc} />

            {/* 相关推荐卡片（移动至目录下方） */}
            {relatedArticles.length > 0 && (
              <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-2xs">
                <h3 className="text-xs font-bold text-gray-900 mb-3">相关推荐</h3>
                <div className="space-y-3">
                  {relatedArticles.slice(0, 5).map((item) => (
                    <Link
                      key={item.id}
                      to={`/article/${item.id}`}
                      className="group block transition"
                    >
                      <h4 className="text-xs font-medium text-gray-800 group-hover:text-blue-600 line-clamp-2 leading-relaxed transition">
                        {item.title}
                      </h4>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-gray-400">
                        <span>{formatNumber(item.viewCount || 0)} 阅读</span>
                        <span>·</span>
                        <span>{formatNumber(item.likeCount || 0)} 点赞</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI 伴读侧滑抽屉 */}
      <AiCompanionDrawer article={article} />
    </div>
  )
}
