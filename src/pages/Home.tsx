import React, { useEffect, useState, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CategoryNav } from '@/components/home/CategoryNav'
import { AiRagFloating } from '@/components/home/AiRagFloating'
import { ArticleCard } from '@/components/article/ArticleCard'
import { articleApi } from '@/api/article'
import { categoryApi } from '@/api/category'
import { useAuthStore } from '@/store/authStore'
import type { ArticleFeedItem, CategoryItem, TagItem } from '@/types/api'
import { Loader2, Sparkles, Clock, AlertCircle, Users, X, RefreshCw } from 'lucide-react'

const CACHE_KEY_CATEGORIES = 'cs_cached_categories'

const loadCachedCategories = (): CategoryItem[] => {
  try {
    const raw = localStorage.getItem(CACHE_KEY_CATEGORIES)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, openLoginModal } = useAuthStore()

  const [categories, setCategories] = useState<CategoryItem[]>(loadCachedCategories)
  const [tags, setTags] = useState<TagItem[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>()
  const [selectedTagId, setSelectedTagId] = useState<string | undefined>()
  const [sortBy, setSortBy] = useState<'FOLLOWING' | 'RECOMMENDED' | 'NEWEST'>('RECOMMENDED')

  const [articles, setArticles] = useState<ArticleFeedItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | undefined>()
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  // 获取分类列表
  useEffect(() => {
    categoryApi
      .listCategories()
      .then((data) => {
        if (data && data.length > 0) {
          setCategories(data)
          try {
            localStorage.setItem(CACHE_KEY_CATEGORIES, JSON.stringify(data))
          } catch {
            // 忽略存储配额错误
          }
        }
      })
      .catch(() => {
        // 请求失败且无缓存时延迟 1 秒静默重试一次
        if (categories.length === 0) {
          setTimeout(() => {
            categoryApi
              .listCategories()
              .then((retryData) => {
                if (retryData && retryData.length > 0) {
                  setCategories(retryData)
                  try {
                    localStorage.setItem(CACHE_KEY_CATEGORIES, JSON.stringify(retryData))
                  } catch {
                    // 忽略存储错误
                  }
                }
              })
              .catch(() => {})
          }, 1000)
        }
      })
  }, [])

  // 联动获取二级技术标签
  useEffect(() => {
    if (!selectedCategoryId) {
      setTags([])
      return
    }
    categoryApi
      .listTagsByCategoryId(selectedCategoryId)
      .then((data) => setTags(data || []))
      .catch(() => setTags([]))
  }, [selectedCategoryId])

  const refillCountRef = useRef(0)

  const fetchFeed = useCallback(
    async (isLoadMore = false) => {
      if (sortBy === 'FOLLOWING' && !user) {
        setArticles([])
        setLoading(false)
        return
      }

      if (isLoadMore) {
        setLoadingMore(true)
      } else {
        setLoading(true)
        setError('')
        refillCountRef.current = 0
      }

      try {
        const res = await articleApi.getFeed({
          categoryId: selectedCategoryId,
          tagId: selectedTagId,
          sortBy,
          cursor: isLoadMore ? nextCursor : undefined,
          size: 20,
        })

        const items = res.items || []
        if (isLoadMore) {
          setArticles((prev) => [...prev, ...items])
        } else {
          setArticles(items)
        }
        setNextCursor(res.nextCursor)
        setHasMore(Boolean(res.hasMore))

        // 自动补货：若推荐流首屏或追加后不足 5 篇且服务端仍有更多，自动连续加载一页（最多补货 2 次）
        if (
          sortBy === 'RECOMMENDED' &&
          items.length < 5 &&
          res.hasMore &&
          res.nextCursor &&
          refillCountRef.current < 2
        ) {
          refillCountRef.current += 1
          setTimeout(() => {
            fetchFeed(true)
          }, 150)
        }
      } catch (err: any) {
        setError(err.message || '获取文章列表失败')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [selectedCategoryId, selectedTagId, sortBy, nextCursor, user]
  )

  // 支持 URL 参数同步
  useEffect(() => {
    const sortParam = searchParams.get('sort')?.toUpperCase()
    if (sortParam === 'FOLLOWING' || sortParam === 'NEWEST' || sortParam === 'RECOMMENDED') {
      setSortBy(selectedCategoryId && sortParam === 'FOLLOWING' ? 'RECOMMENDED' : (sortParam as any))
    }
    const tagParam = searchParams.get('tagId')
    setSelectedTagId(tagParam || undefined)
  }, [searchParams, selectedCategoryId])

  useEffect(() => {
    fetchFeed(false)
  }, [selectedCategoryId, selectedTagId, sortBy, user])

  const handleSelectCategory = (catId?: string) => {
    setSelectedCategoryId(catId)
    setSelectedTagId(undefined)
    // 浏览具体一级分类时关注流不适用，自动重置为推荐
    if (catId && sortBy === 'FOLLOWING') {
      setSortBy('RECOMMENDED')
    }
    if (searchParams.has('tagId') || searchParams.has('tagName')) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('tagId')
      newParams.delete('tagName')
      setSearchParams(newParams)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50/60 pb-16">
      {/* 移动端横向滑动分类导航（仅在小屏下展示） */}
      <div className="md:hidden sticky top-16 z-30 w-full border-b border-gray-200/70 bg-white/95 px-4 py-2 backdrop-blur-md overflow-x-auto scrollbar-none flex gap-2">
        <button
          onClick={() => handleSelectCategory(undefined)}
          className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium transition ${
            !selectedCategoryId ? 'bg-blue-50 text-blue-600 font-bold' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          综合
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleSelectCategory(cat.id)}
            className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium transition ${
              selectedCategoryId === cat.id ? 'bg-blue-50 text-blue-600 font-bold' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* 主视图对称居中布局：左翼导航 + 中间主信息流(严格对齐屏幕中轴线) */}
      <div className="mx-auto mt-4 w-full max-w-[1560px] px-4 sm:px-6">
        <div className="flex justify-center items-start gap-6 xl:grid xl:grid-cols-[1fr_minmax(0,780px)_1fr] xl:gap-6">
          {/* 1. 左栏：分类频道导航（靠右紧贴中间流左侧） */}
          <aside className="hidden md:block w-44 lg:w-48 shrink-0 xl:justify-self-end sticky top-20">
            <CategoryNav
              categories={categories}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={handleSelectCategory}
            />
          </aside>

          {/* 2. 主区域：文章主信息流（严格位于屏幕正中央） */}
          <main className="w-full max-w-[780px] flex-1 min-w-0 rounded-xl border border-gray-100 bg-white shadow-2xs overflow-hidden">
            {/* 信息流顶部 Tab 筛选与换一批 */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3 text-xs font-semibold">
              <div className="flex items-center gap-6">
                <button
                  onClick={() => setSortBy('RECOMMENDED')}
                  className={`flex items-center gap-1.5 transition cursor-pointer ${
                    sortBy === 'RECOMMENDED'
                      ? 'text-blue-600 font-bold'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Sparkles size={14} />
                  推荐
                </button>
                <button
                  onClick={() => setSortBy('NEWEST')}
                  className={`flex items-center gap-1.5 transition cursor-pointer ${
                    sortBy === 'NEWEST'
                      ? 'text-blue-600 font-bold'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Clock size={14} />
                  最新
                </button>
                {/* 关注流仅在综合频道下展示 */}
                {!selectedCategoryId && (
                  <button
                    onClick={() => {
                      setSortBy('FOLLOWING')
                      if (!user) openLoginModal()
                    }}
                    className={`flex items-center gap-1.5 transition cursor-pointer ${
                      sortBy === 'FOLLOWING'
                        ? 'text-blue-600 font-bold'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <Users size={14} />
                    关注
                  </button>
                )}
              </div>

              {/* 换一批/刷新按钮 */}
              <button
                type="button"
                onClick={() => fetchFeed(false)}
                disabled={loading}
                className="flex items-center gap-1.5 text-gray-400 hover:text-blue-600 transition cursor-pointer text-xs font-normal"
                title="重新拉取并换一批推荐"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin text-blue-600' : ''} />
                <span>换一批</span>
              </button>
            </div>

            {/* 二级标签筛选横栏（当选中具有标签的分类时展示） */}
            {selectedCategoryId && tags.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto border-b border-gray-100 px-5 py-3 scrollbar-none animate-in fade-in duration-150">
                <button
                  onClick={() => setSelectedTagId(undefined)}
                  className={`shrink-0 rounded-full px-3.5 py-1 text-[13px] transition cursor-pointer ${
                    !selectedTagId
                      ? 'bg-blue-600 text-white font-medium shadow-2xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 font-normal'
                  }`}
                >
                  全部
                </button>
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => setSelectedTagId(tag.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1 text-[13px] transition cursor-pointer ${
                      selectedTagId === tag.id
                        ? 'bg-blue-600 text-white font-medium shadow-2xs'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 font-normal'
                    }`}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            )}

            {/* URL 标签全局筛选提示条 */}
            {selectedTagId && !selectedCategoryId && (
              <div className="flex items-center justify-between bg-blue-50/70 border-b border-blue-100/60 px-5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                    标签筛选
                  </span>
                  <span className="font-semibold text-blue-900">
                    #{searchParams.get('tagName') || `标签 ID: ${selectedTagId}`}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedTagId(undefined)
                    const newParams = new URLSearchParams(searchParams)
                    newParams.delete('tagId')
                    newParams.delete('tagName')
                    setSearchParams(newParams)
                  }}
                  className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium transition cursor-pointer"
                  title="清除标签筛选"
                >
                  <X size={13} />
                  <span>清除</span>
                </button>
              </div>
            )}

            {/* 列表内容区 */}
            {sortBy === 'FOLLOWING' && !user ? (
              <div className="flex flex-col items-center justify-center p-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 mb-3 shadow-2xs">
                  <Users size={24} />
                </div>
                <h3 className="text-sm font-bold text-gray-800 mb-1">登录查看关注动态</h3>
                <p className="text-xs text-gray-400 mb-4 max-w-xs">
                  关注感兴趣的技术创作者，第一时间获取他们的技术实践与实战分享
                </p>
                <button
                  onClick={openLoginModal}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  立即登录
                </button>
              </div>
            ) : loading ? (
              <div className="divide-y divide-gray-100">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="p-5 animate-pulse space-y-3">
                    <div className="h-5 w-3/4 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-100" />
                    <div className="flex gap-3">
                      <div className="h-3.5 w-20 rounded bg-gray-200" />
                      <div className="h-3.5 w-14 rounded bg-gray-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500">
                <AlertCircle size={32} className="text-red-400 mb-2" />
                <p className="text-sm">{error}</p>
                <button
                  onClick={() => fetchFeed(false)}
                  className="mt-3 rounded-lg bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100 cursor-pointer"
                >
                  重新拉取
                </button>
              </div>
            ) : articles.length === 0 ? (
              sortBy === 'FOLLOWING' ? (
                <div className="p-16 text-center text-sm text-gray-400">
                  暂无关注动态，快去关注一些技术作者吧
                </div>
              ) : (
                /* 普通空状态，支持一键重新拉取 */
                <div className="flex flex-col items-center justify-center p-16 text-center">
                  <p className="text-xs text-gray-400 mb-3">暂无相关技术文章</p>
                  <button
                    type="button"
                    onClick={() => fetchFeed(false)}
                    className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 transition cursor-pointer"
                  >
                    <RefreshCw size={12} />
                    重新拉取
                  </button>
                </div>
              )
            ) : (
              <div>
                {articles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    showDislike={sortBy === 'RECOMMENDED'}
                  />
                ))}

                {/* 加载更多 / 触底换一批 */}
                <div className="p-4 text-center">
                  {hasMore ? (
                    <button
                      onClick={() => fetchFeed(true)}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-6 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-60 transition cursor-pointer"
                    >
                      {loadingMore ? <Loader2 size={14} className="animate-spin" /> : null}
                      {loadingMore ? '正在拉取文章...' : '加载更多文章'}
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-xs text-gray-400 py-1">
                      <span>已经触达底线，暂无更多文章</span>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => {
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                          fetchFeed(false)
                        }}
                        className="text-blue-600 hover:underline cursor-pointer font-medium"
                      >
                        回到顶部并换一批
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>

          {/* 3. 右侧对称空白占位，确保中间主信息流严格对齐屏幕中轴线 */}
          <div className="hidden xl:block w-44 lg:w-48 shrink-0 pointer-events-none xl:justify-self-start" />
        </div>
      </div>

      {/* 3. 右下角悬浮 AI 技术助手 */}
      <AiRagFloating />
    </div>
  )
}
