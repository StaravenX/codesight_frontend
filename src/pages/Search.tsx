import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { searchApi } from '@/api/search'
import type { SearchItem } from '@/types/api'
import { formatRelativeTime, formatNumber } from '@/utils/format'
import { Eye, ThumbsUp, Loader2, AlertCircle } from 'lucide-react'

export const Search: React.FC = () => {
  const [searchParams] = useSearchParams()
  const keyword = searchParams.get('keyword') || ''

  const [items, setItems] = useState<SearchItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!keyword.trim()) {
      setItems([])
      setTotal(0)
      return
    }

    setLoading(true)
    setError('')

    searchApi
      .search({ keyword: keyword.trim(), size: 30 })
      .then((res) => {
        setItems(res?.items || [])
        setTotal(res?.total ?? (res?.items?.length || 0))
      })
      .catch((err: any) => {
        setError(err.message || '搜索失败，请稍后重试')
      })
      .finally(() => setLoading(false))
  }, [keyword])

  return (
    <div className="min-h-screen bg-gray-50/60 pb-20 pt-6">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* 结果统计 */}
        {keyword && !loading && (
          <div className="mb-4 text-xs text-gray-500">
            搜索 “<span className="font-semibold text-blue-600">{keyword}</span>” 找到 {total} 条相关技术文章
          </div>
        )}

        {/* 搜索结果列表 */}
        <div className="rounded-xl border border-gray-100 bg-white shadow-2xs overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center p-16 text-xs text-gray-400 gap-2">
              <Loader2 size={16} className="animate-spin text-blue-600" />
              <span>正在搜索</span>
            </div>
          ) : error ? (
            <div className="p-12 text-center text-xs text-red-500">
              <AlertCircle size={28} className="mx-auto mb-2 text-red-400" />
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="p-16 text-center text-xs text-gray-400">
              {keyword ? '未找到相关文章，换个关键词试试' : '请输入关键词开始检索'}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {items.map((item) => (
                <article key={item.id} className="p-5 hover:bg-gray-50/70 transition">
                  <div className="mb-1.5 flex items-center gap-2 text-xs text-gray-400">
                    <span className="font-medium text-gray-700">{item.authorName}</span>
                    <span>·</span>
                    <span>{formatRelativeTime(item.publishTime)}</span>
                  </div>

                  <Link
                    to={`/article/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                  >
                    <h3
                      className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition [&_em]:text-blue-600 [&_em]:font-black [&_em]:not-italic"
                      dangerouslySetInnerHTML={{
                        __html: item.highlightTitle || item.title,
                      }}
                    />
                    <p
                      className="mt-1.5 text-xs text-gray-500 line-clamp-2 leading-relaxed [&_em]:text-blue-600 [&_em]:font-bold [&_em]:not-italic"
                      dangerouslySetInnerHTML={{
                        __html: item.highlightSummary || item.summary,
                      }}
                    />
                  </Link>

                  <div className="mt-3 flex items-center gap-4 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Eye size={13} /> {formatNumber(item.viewCount)}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsUp size={13} /> {formatNumber(item.likeCount)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
