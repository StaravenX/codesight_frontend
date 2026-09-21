import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { profileApi } from '@/api/profile'
import { articleApi } from '@/api/article'
import { relationApi } from '@/api/relation'
import { useAuthStore } from '@/store/authStore'
import type { AuthorCard, ArticleFeedItem } from '@/types/api'
import { ArticleCard } from '@/components/article/ArticleCard'
import { UserRelationList } from '@/components/profile/UserRelationList'
import { ProfileEditModal } from '@/components/profile/ProfileEditModal'
import { formatNumber } from '@/utils/format'
import { Building2, Briefcase, FileText, Users, Heart, UserCheck, Settings, Calendar, Globe, ExternalLink, Edit3, Trash2, Eye, EyeOff, Pin, CheckCircle2 } from 'lucide-react'

// 计算开始工作年月及工龄文案
const formatWorkDate = (dateStr?: string) => {
  if (!dateStr) return ''
  const [yearStr, monthStr] = dateStr.split('-')
  const startYear = parseInt(yearStr, 10)
  const startMonth = parseInt(monthStr || '1', 10)
  if (isNaN(startYear)) return `${dateStr} 开始工作`

  const now = new Date()
  const diffMonths = (now.getFullYear() - startYear) * 12 + (now.getMonth() + 1 - startMonth)
  const years = Math.floor(diffMonths / 12)
  if (years < 1) {
    return `${dateStr} 开始工作（不满 1 年）`
  }
  return `${dateStr} 开始工作（从业 ${years} 年）`
}

export const Profile: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, openLoginModal } = useAuthStore()

  const [author, setAuthor] = useState<AuthorCard | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [articles, setArticles] = useState<ArticleFeedItem[]>([])
  const [loadingArticles, setLoadingArticles] = useState(false)
  const [activeTab, setActiveTab] = useState<'articles' | 'following' | 'followers'>('articles')
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [actionNotice, setActionNotice] = useState('')

  const handleEditArticle = (articleId: string) => {
    navigate(`/editor?id=${articleId}`)
  }

  const handleDeleteArticle = async (articleId: string, title: string) => {
    if (!window.confirm(`确定要彻底删除《${title}》吗？删除后将无法恢复。`)) return
    try {
      await articleApi.deleteArticle(articleId)
      setArticles((prev) => prev.filter((a) => String(a.id) !== String(articleId)))
      setActionNotice('文章已删除')
      setTimeout(() => setActionNotice(''), 3000)
    } catch (err: any) {
      alert(err.message || '删除失败')
    }
  }

  const handleToggleVisibility = async (articleId: string) => {
    const currentArticle = articles.find((a) => String(a.id) === String(articleId))
    const isCurrentlyHidden = currentArticle?.visible === 'private'
    const nextHidden = !isCurrentlyHidden
    try {
      await articleApi.toggleVisibility(articleId, nextHidden ? 'private' : 'public')
      setArticles((prev) =>
        prev.map((a) =>
          String(a.id) === String(articleId)
            ? { ...a, visible: nextHidden ? 'private' : 'public' }
            : a
        )
      )
      setActionNotice(nextHidden ? '文章已设为仅自己可见' : '文章已恢复公开展示')
      setTimeout(() => setActionNotice(''), 3000)
    } catch (err: any) {
      alert(err.message || '操作失败')
    }
  }

  const handleToggleTop = async (articleId: string, nextTop: boolean) => {
    try {
      await articleApi.toggleTop(articleId, nextTop)
      setArticles((prev) =>
        prev
          .map((a) => (String(a.id) === String(articleId) ? { ...a, isTop: nextTop } : a))
          .sort((a, b) => (b.isTop ? 1 : 0) - (a.isTop ? 1 : 0))
      )
      setActionNotice(nextTop ? '文章已置顶' : '已取消置顶')
      setTimeout(() => setActionNotice(''), 3000)
    } catch (err: any) {
      alert(err.message || '操作失败')
    }
  }

  const handleProfileUpdated = (updated: any) => {
    setAuthor((prev) =>
      prev
        ? {
            ...prev,
            nickname: updated.nickname || prev.nickname,
            avatar: updated.avatar || prev.avatar,
            bio: updated.bio !== undefined ? updated.bio : prev.bio,
            jobTitle: updated.jobTitle !== undefined ? updated.jobTitle : prev.jobTitle,
            company: updated.company !== undefined ? updated.company : prev.company,
            jobDirection: updated.jobDirection !== undefined ? updated.jobDirection : (prev as any).jobDirection,
            workDate: updated.workDate !== undefined ? updated.workDate : (prev as any).workDate,
            homePage: updated.homePage !== undefined ? updated.homePage : (prev as any).homePage,
          }
        : null
    )
  }

  useEffect(() => {
    if (!id) return
    profileApi
      .getAuthorCard(id)
      .then((data) => {
        setAuthor(data)
        setIsFollowing(data.isFollowing ?? false)
      })
      .catch(() => setAuthor(null))

    setLoadingArticles(true)
    articleApi
      .getFeed({ authorId: id, size: 20 })
      .then((res) => setArticles(res.items || []))
      .finally(() => setLoadingArticles(false))
  }, [id, user])

  const targetId = author ? (author.id || author.authorId || id) : id
  const isOwner = Boolean(user?.id && targetId && String(user.id) === String(targetId))

  // 聚合主页展示数据，优先保障当前主页主人的实时同步
  const displayNickname = (isOwner && user?.nickname) ? user.nickname : (author?.nickname || '')
  const displayAvatar = (isOwner && user?.avatar) ? user.avatar : (author?.avatar || '')
  const displayJobTitle = isOwner ? (user?.jobTitle ?? author?.jobTitle) : author?.jobTitle
  const displayCompany = isOwner ? (user?.company ?? author?.company) : author?.company
  const displayBio = isOwner ? (user?.bio ?? author?.bio) : author?.bio
  const displayJobDirection = isOwner ? (user?.jobDirection || (author as any)?.jobDirection) : (author as any)?.jobDirection
  const displayWorkDate = isOwner ? (user?.workDate || (author as any)?.workDate) : (author as any)?.workDate
  const displayHomePage = isOwner ? (user?.homePage || (author as any)?.homePage) : (author as any)?.homePage

  const handleFollow = async () => {
    if (!user) {
      openLoginModal()
      return
    }
    if (!targetId) return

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

  const handleFollowChangeInList = (_changedUserId: string, isFollow: boolean) => {
    if (user?.id === targetId) {
      setAuthor((prev) =>
        prev
          ? {
              ...prev,
              followingCount: Math.max(0, (prev.followingCount || 0) + (isFollow ? 1 : -1)),
            }
          : null
      )
    }
  }

  if (!author) return null

  return (
    <div className="min-h-screen bg-gray-50/60 pb-20 pt-6">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* 顶部个人名片 */}
        <div className="rounded-xl border border-gray-100 bg-white p-6 sm:p-8 shadow-2xs mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-5">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-2xl font-black text-white shadow-md border border-gray-100">
                <span>{displayNickname ? displayNickname.slice(0, 1).toUpperCase() : '极'}</span>
                {displayAvatar && (
                  <img
                    src={displayAvatar}
                    alt={displayNickname}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-gray-900">{displayNickname}</h1>
                  {displayJobDirection && (
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 border border-blue-100">
                      {displayJobDirection}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500">
                  {displayJobTitle && (
                    <span className="flex items-center gap-1">
                      <Briefcase size={13} className="text-gray-400" /> {displayJobTitle}
                    </span>
                  )}
                  {displayCompany && (
                    <span className="flex items-center gap-1">
                      <Building2 size={13} className="text-gray-400" /> {displayCompany}
                    </span>
                  )}
                  {displayWorkDate && (
                    <span className="flex items-center gap-1 text-gray-500">
                      <Calendar size={13} className="text-gray-400" /> {formatWorkDate(displayWorkDate)}
                    </span>
                  )}
                  {displayHomePage && (
                    <a
                      href={displayHomePage.startsWith('http') ? displayHomePage : `https://${displayHomePage}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-600 hover:text-blue-700 hover:underline"
                      title="打开个人主页"
                    >
                      <Globe size={13} />
                      <span className="max-w-[180px] truncate">{displayHomePage.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink size={11} className="opacity-70" />
                    </a>
                  )}
                </div>

                {displayBio && (
                  <p className="mt-2.5 text-xs text-gray-600 max-w-xl leading-relaxed whitespace-pre-line">{displayBio}</p>
                )}
              </div>
            </div>

            {user?.id && targetId && String(user.id) === String(targetId) ? (
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition cursor-pointer shrink-0"
              >
                <Settings size={14} className="text-gray-500" />
                <span>设置资料</span>
              </button>
            ) : (
              <button
                onClick={handleFollow}
                className={`rounded-lg px-6 py-2 text-xs font-semibold transition cursor-pointer shrink-0 ${
                  isFollowing
                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    : 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                }`}
              >
                {isFollowing ? '已关注' : '+ 关注'}
              </button>
            )}
          </div>

          {/* 计数统计 */}
          <div className="mt-6 grid grid-cols-4 divide-x divide-gray-100 rounded-xl bg-gray-50/80 py-3 text-center text-xs">
            <div>
              <span className="block font-bold text-sm text-gray-900">{formatNumber(author.likeCount)}</span>
              <span className="text-gray-400 mt-0.5 inline-flex items-center gap-1">
                <Heart size={11} /> 获得点赞
              </span>
            </div>
            <div>
              <span className="block font-bold text-sm text-gray-900">{formatNumber(author.viewCount)}</span>
              <span className="text-gray-400 mt-0.5 inline-flex items-center gap-1">
                <FileText size={11} /> 文章阅读
              </span>
            </div>
            <button
              onClick={() => setActiveTab('following')}
              className="group cursor-pointer transition hover:bg-gray-100/60 py-0.5 rounded-lg"
              title="查看关注列表"
            >
              <span className="block font-bold text-sm text-gray-900 group-hover:text-blue-600 transition">
                {formatNumber(author.followingCount || 0)}
              </span>
              <span className="text-gray-400 mt-0.5 inline-flex items-center gap-1 group-hover:text-blue-600 transition">
                <UserCheck size={11} /> 关注的人
              </span>
            </button>
            <button
              onClick={() => setActiveTab('followers')}
              className="group cursor-pointer transition hover:bg-gray-100/60 py-0.5 rounded-lg"
              title="查看粉丝列表"
            >
              <span className="block font-bold text-sm text-gray-900 group-hover:text-blue-600 transition">
                {formatNumber(author.followerCount || 0)}
              </span>
              <span className="text-gray-400 mt-0.5 inline-flex items-center gap-1 group-hover:text-blue-600 transition">
                <Users size={11} /> 关注读者
              </span>
            </button>
          </div>
        </div>

        {/* 下方内容卡片：文章 / 关注 / 粉丝 Tab */}
        <div className="rounded-xl border border-gray-100 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center gap-6 border-b border-gray-100 px-5 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('articles')}
              className={`py-3 transition cursor-pointer border-b-2 -mb-px ${
                activeTab === 'articles'
                  ? 'border-blue-600 text-blue-600 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              文章 ({articles.length})
            </button>
            <button
              onClick={() => setActiveTab('following')}
              className={`py-3 transition cursor-pointer border-b-2 -mb-px ${
                activeTab === 'following'
                  ? 'border-blue-600 text-blue-600 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              关注 ({formatNumber(author.followingCount || 0)})
            </button>
            <button
              onClick={() => setActiveTab('followers')}
              className={`py-3 transition cursor-pointer border-b-2 -mb-px ${
                activeTab === 'followers'
                  ? 'border-blue-600 text-blue-600 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              粉丝 ({formatNumber(author.followerCount || 0)})
            </button>
          </div>

          {/* 操作提示反馈 */}
          {actionNotice && (
            <div className="bg-blue-50 border-b border-blue-100 px-5 py-2 text-xs text-blue-700 flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 size={13} className="text-blue-600" />
              <span>{actionNotice}</span>
            </div>
          )}

          {activeTab === 'articles' ? (
            loadingArticles ? (
              <div className="p-8 text-center text-xs text-gray-400">正在拉取创作者文章...</div>
            ) : articles.length === 0 ? (
              <div className="p-12 text-center text-xs text-gray-400">该作者尚未公开发表文章</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {articles.map((art) => {
                  const isHidden = art.visible === 'private'
                  const isDraft = art.status === 'draft'
                  return (
                    <div key={art.id} className="relative group/profile-card">
                      <ArticleCard article={art} showDislike={false} showAuthor={false} />

                      {/* 当前登录用户查看自己主页时的专属管理操作栏 */}
                      {isOwner && (
                        <div className="flex items-center justify-between bg-gray-50/70 border-t border-gray-100 px-5 py-2 text-xs">
                          <div className="flex items-center gap-2">
                            {isDraft && (
                              <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-0.5">
                                <FileText size={10} /> 草稿
                              </span>
                            )}
                            {art.isTop && (
                              <span className="rounded bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-0.5">
                                <Pin size={10} /> 置顶中
                              </span>
                            )}
                            {isHidden && (
                              <span className="rounded bg-gray-200 text-gray-600 px-1.5 py-0.5 text-[10px] font-medium flex items-center gap-0.5">
                                <EyeOff size={10} /> 仅自己可见
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => handleToggleTop(art.id, !art.isTop)}
                              className="flex items-center gap-1 text-gray-500 hover:text-amber-600 transition cursor-pointer"
                              title={art.isTop ? '取消置顶' : '置顶展示在主页顶部'}
                            >
                              <Pin size={12} className={art.isTop ? 'text-amber-600 fill-amber-600' : ''} />
                              <span>{art.isTop ? '取消置顶' : '置顶'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleVisibility(art.id)}
                              className="flex items-center gap-1 text-gray-500 hover:text-blue-600 transition cursor-pointer"
                              title={isHidden ? '设为公开展示' : '仅自己可见（隐藏）'}
                            >
                              {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                              <span>{isHidden ? '公开' : '隐藏'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEditArticle(art.id)}
                              className="flex items-center gap-1 text-gray-500 hover:text-blue-600 transition cursor-pointer"
                            >
                              <Edit3 size={12} />
                              <span>修改</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(art.id, art.title)}
                              className="flex items-center gap-1 text-gray-500 hover:text-red-600 transition cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>删除</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          ) : activeTab === 'following' ? (
            <UserRelationList type="following" userId={targetId!} onFollowChange={handleFollowChangeInList} />
          ) : (
            <UserRelationList type="followers" userId={targetId!} onFollowChange={handleFollowChangeInList} />
          )}
        </div>
      </div>

      {user && (
        <ProfileEditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          initialProfile={user}
          onProfileUpdated={handleProfileUpdated}
        />
      )}
    </div>
  )
}
