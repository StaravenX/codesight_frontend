import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { FileText, Plus, X, Clock, Loader2 } from 'lucide-react'
import { articleApi } from '@/api/article'
import { useAuthStore } from '@/store/authStore'
import { formatRelativeTime } from '@/utils/format'
import type { ArticleFeedItem } from '@/types/api'

interface DraftModalProps {
  isOpen: boolean
  onClose: () => void
  currentArticleId?: string | null
  onSelectDraft?: (draftId: string) => void
  onCreateNew?: () => void
}

export const DraftModal: React.FC<DraftModalProps> = ({
  isOpen,
  onClose,
  currentArticleId,
  onSelectDraft,
  onCreateNew,
}) => {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [draftList, setDraftList] = useState<ArticleFeedItem[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isOpen || !user?.id) return
    setLoading(true)
    articleApi
      .getFeed({ authorId: user.id, size: 50 })
      .then((res) => {
        const drafts = (res.items || []).filter((item: any) => item.status === 'draft')
        setDraftList(drafts)
      })
      .catch(() => {
        setDraftList([])
      })
      .finally(() => {
        setLoading(false)
      })
  }, [isOpen, user?.id])

  if (!isOpen) return null

  const handleSelectDraft = (id: string) => {
    onClose()
    if (onSelectDraft) {
      onSelectDraft(id)
    } else {
      navigate(`/editor?id=${id}`)
    }
  }

  const handleCreateNew = () => {
    onClose()
    if (onCreateNew) {
      onCreateNew()
    } else {
      navigate('/editor')
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-amber-600" />
            <h3 className="text-base font-bold text-gray-900">我的草稿箱</h3>
            <span className="text-xs text-gray-400">({draftList.length} 篇草稿)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNew}
              className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-100 transition cursor-pointer"
            >
              <Plus size={12} />
              新建草稿
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <div className="p-8 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin text-blue-600" />
              正在拉取草稿列表...
            </div>
          ) : draftList.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              暂无保存的草稿，点击“新建草稿”开始创作吧
            </div>
          ) : (
            draftList.map((draft) => {
              const isCurrent = currentArticleId && String(draft.id) === String(currentArticleId)
              return (
                <div
                  key={draft.id}
                  onClick={() => handleSelectDraft(draft.id)}
                  className={`rounded-xl border p-3.5 transition cursor-pointer ${
                    isCurrent
                      ? 'border-blue-500 bg-blue-50/40'
                      : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-gray-900 truncate flex-1">
                      {draft.title || '（未命名草稿）'}
                    </h4>
                    {isCurrent && (
                      <span className="shrink-0 text-[10px] font-semibold text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded">
                        当前正在编辑
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 line-clamp-1 mb-1.5">
                    {draft.summary || '暂无内容摘要'}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-gray-400">
                    <Clock size={11} />
                    <span>{formatRelativeTime(draft.updatedTime || draft.publishTime) || '刚刚'}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
