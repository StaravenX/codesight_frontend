import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Image as ImageIcon,
  Send,
  Save,
  Loader2,
  CheckCircle2,
  Upload,
  Trash2,
  RefreshCw,
  Edit3,
  AlertCircle,
  X,
  Columns,
  Eye,
  PenLine,
  FileText,
} from 'lucide-react'
import { MarkdownRenderer } from '@/components/common/MarkdownRenderer'
import { categoryApi } from '@/api/category'
import { articleApi } from '@/api/article'
import { storageApi } from '@/api/storage'
import { useAuthStore } from '@/store/authStore'
import { DraftModal } from '@/components/article/DraftModal'
import type { CategoryItem, TagItem } from '@/types/api'

type ViewMode = 'edit' | 'split' | 'preview'

export const Editor: React.FC = () => {
  const navigate = useNavigate()
  const { id: paramId } = useParams<{ id?: string }>()
  const [searchParams] = useSearchParams()
  const editArticleId = paramId || searchParams.get('id') || null
  const { user, openLoginModal } = useAuthStore()

  const [title, setTitle] = useState('')
  const [contentMd, setContentMd] = useState(
    editArticleId
      ? ''
      : '# 我的技术实践与架构思考\n\n## 一、前言\n在这里记录你的架构思考与工程落地细节...\n\n```java\npublic class Solution {\n    public static void main(String[] args) {\n        System.out.println("Hello CodeSight!");\n    }\n}\n```\n'
  )
  const [coverUrl, setCoverUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('1')
  const [tags, setTags] = useState<TagItem[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(editArticleId)
  const [originalStatus, setOriginalStatus] = useState<string | null>(null)
  const isPublished = Boolean(originalStatus && String(originalStatus).toLowerCase() === 'published')
  const [loadingArticle, setLoadingArticle] = useState(Boolean(editArticleId))
  const [saveNotice, setSaveNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [showDraftModal, setShowDraftModal] = useState(false)

  const titleInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!user) {
      openLoginModal()
    }
  }, [user])

  useEffect(() => {
    categoryApi.listCategories().then((cats) => {
      setCategories(cats || [])
      if (cats && cats.length > 0 && !editArticleId) {
        setSelectedCategoryId(cats[0].id)
      }
    })
  }, [editArticleId])

  useEffect(() => {
    if (!editArticleId) return
    setLoadingArticle(true)
    articleApi.getDetail(editArticleId)
      .then((art) => {
        if (art) {
          setTitle(art.title || '')
          setContentMd(art.contentMd || '')
          setCoverUrl(art.coverUrl || '')
          setSummary(art.summary || '')
          if (art.category?.id) {
            setSelectedCategoryId(String(art.category.id))
          }
          if (art.tags && art.tags.length > 0) {
            setSelectedTagIds(art.tags.map((t) => String(t.id)))
          }
          setDraftId(String(art.id))
          setOriginalStatus(art.status ? String(art.status).toLowerCase() : 'published')
        }
      })
      .catch((err) => {
        setError(err.message || '获取文章详情失败')
      })
      .finally(() => {
        setLoadingArticle(false)
      })
  }, [editArticleId])

  useEffect(() => {
    if (selectedCategoryId) {
      categoryApi.listTagsByCategoryId(selectedCategoryId).then((t) => setTags(t || []))
    }
  }, [selectedCategoryId])



  // 载入草稿继续编辑
  const handleLoadDraft = async (draftArticleId: string) => {
    if (String(draftArticleId) === String(draftId)) {
      setShowDraftModal(false)
      return
    }
    if (contentMd.trim() && !window.confirm('加载选中的草稿将替换当前编辑区内容，确认载入吗？')) {
      return
    }
    setShowDraftModal(false)
    setLoadingArticle(true)
    try {
      const art = await articleApi.getDetail(draftArticleId)
      if (art) {
        setTitle(art.title || '')
        setContentMd(art.contentMd || '')
        setCoverUrl(art.coverUrl || '')
        setSummary(art.summary || '')
        if (art.category?.id) setSelectedCategoryId(String(art.category.id))
        if (art.tags && art.tags.length > 0) setSelectedTagIds(art.tags.map((t) => String(t.id)))
        setDraftId(String(art.id))
        setOriginalStatus('draft')
        navigate(`/editor?id=${art.id}`, { replace: true })
        setSaveNotice(`已载入草稿《${art.title}》`)
        setTimeout(() => setSaveNotice(''), 3000)
      }
    } catch (err: any) {
      setActionError(err.message || '加载草稿失败')
      setTimeout(() => setActionError(''), 3000)
    } finally {
      setLoadingArticle(false)
    }
  }

  // 新建空白草稿
  const handleNewArticle = () => {
    setTitle('')
    setContentMd('')
    setCoverUrl('')
    setSummary('')
    setSelectedTagIds([])
    setDraftId(null)
    setOriginalStatus(null)
    setShowDraftModal(false)
    navigate('/editor', { replace: true })
    setSaveNotice('已开启新文章草稿')
    setTimeout(() => setSaveNotice(''), 3000)
    titleInputRef.current?.focus()
  }

  // 在当前光标位置插入文本
  const insertTextAtCursor = (textToInsert: string) => {
    const textarea = textareaRef.current
    if (!textarea) {
      setContentMd((prev) => `${prev}\n\n${textToInsert}\n`)
      return
    }

    const start = textarea.selectionStart ?? contentMd.length
    const end = textarea.selectionEnd ?? contentMd.length
    const before = contentMd.substring(0, start)
    const after = contentMd.substring(end)

    const newContent = `${before}${textToInsert}${after}`
    setContentMd(newContent)

    setTimeout(() => {
      textarea.focus()
      const newCursorPos = start + textToInsert.length
      textarea.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }

  // 统一上传正文图片直传 OSS
  const uploadAndInsertImage = async (file: File) => {
    if (!file || !file.type.startsWith('image/')) return

    const uploadPlaceholder = `![图片上传中 ${file.name}...]()`
    insertTextAtCursor(`\n${uploadPlaceholder}\n`)

    setUploadingImage(true)
    setError('')
    try {
      const ext = (file.name.substring(file.name.lastIndexOf('.') + 1) || file.type.split('/')[1] || 'png').toLowerCase()
      const postId = `draft_${user?.id || 'temp'}_${Date.now()}`

      const presign = await storageApi.presign({
        postId,
        scene: 'article_image',
        contentType: file.type || 'image/png',
        ext,
      })

      const fileUrl = await storageApi.uploadToOss(presign.putUrl, file, presign.headers)
      const markdownImage = `![${file.name}](${fileUrl})`
      setContentMd((prev) => prev.replace(uploadPlaceholder, markdownImage))
    } catch (err: any) {
      const errorMsg = err.message || '图片上传失败'
      setError(errorMsg)
      setContentMd((prev) => prev.replace(uploadPlaceholder, `<!-- 图片上传失败: ${file.name} (${errorMsg}) -->`))
    } finally {
      setUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // 上传文章封面图直传 OSS
  const handleCoverUpload = async (file: File) => {
    if (!file || !file.type.startsWith('image/')) return
    setUploadingCover(true)
    setError('')
    try {
      const ext = (file.name.substring(file.name.lastIndexOf('.') + 1) || file.type.split('/')[1] || 'png').toLowerCase()
      const postId = `draft_${user?.id || 'temp'}_${Date.now()}`

      const presign = await storageApi.presign({
        postId,
        scene: 'article_image',
        contentType: file.type || 'image/png',
        ext,
      })

      const fileUrl = await storageApi.uploadToOss(presign.putUrl, file, presign.headers)
      setCoverUrl(fileUrl)
    } catch (err: any) {
      setError(err.message || '封面上传失败')
    } finally {
      setUploadingCover(false)
      if (coverInputRef.current) coverInputRef.current.value = ''
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadAndInsertImage(file)
    }
  }

  // 支持在编辑区直接粘贴剪贴板图片（Ctrl + V）
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile()
        if (file) {
          e.preventDefault()
          uploadAndInsertImage(file)
          break
        }
      }
    }
  }

  // 支持拖拽图片文件到编辑区释放上传
  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      if (file.type.startsWith('image/')) {
        e.preventDefault()
        uploadAndInsertImage(file)
      }
    }
  }

  const handleSaveOrPublish = async (isDraft: boolean) => {
    if (!title.trim()) {
      const msg = '请输入文章大标题'
      setError(msg)
      setActionError(msg)
      setTimeout(() => setActionError(''), 3000)
      titleInputRef.current?.focus()
      return
    }
    if (!contentMd.trim()) {
      const msg = '请输入文章正文'
      setError(msg)
      setActionError(msg)
      setTimeout(() => setActionError(''), 3000)
      textareaRef.current?.focus()
      return
    }

    setSaving(true)
    setError('')
    setActionError('')

    const categoryId = selectedCategoryId || (categories.length > 0 ? categories[0].id : '1')

    try {
      if (isDraft) {
        // 保存修改 / 存草稿：若已有文章 ID 则更新，否则创建草稿
        if (draftId) {
          await articleApi.updateArticle(draftId, {
            title: title.trim(),
            contentMd: contentMd.trim(),
            categoryId,
            tagIds: selectedTagIds,
            coverUrl: coverUrl.trim() || undefined,
            summary: summary.trim() || undefined,
            status: isPublished ? 'published' : 'draft',
          })
          setSaveNotice(
            isPublished
              ? `修改已于 ${new Date().toLocaleTimeString()} 保存`
              : `草稿已于 ${new Date().toLocaleTimeString()} 保存`
          )
        } else {
          const res = await articleApi.createArticle({
            title: title.trim(),
            contentMd: contentMd.trim(),
            categoryId,
            tagIds: selectedTagIds,
            coverUrl: coverUrl.trim() || undefined,
            summary: summary.trim() || undefined,
            isDraft: true,
          })
          if (res && res.id) {
            setDraftId(String(res.id))
            setOriginalStatus('draft')
          }
          setSaveNotice(`草稿已于 ${new Date().toLocaleTimeString()} 保存`)
        }
        setTimeout(() => setSaveNotice(''), 4000)
      } else {
        // 发布文章 / 更新发布
        let targetArticleId: string
        if (draftId) {
          const res = await articleApi.updateArticle(draftId, {
            title: title.trim(),
            contentMd: contentMd.trim(),
            categoryId,
            tagIds: selectedTagIds,
            coverUrl: coverUrl.trim() || undefined,
            summary: summary.trim() || undefined,
            status: 'published',
          })
          targetArticleId = String(res?.id || draftId)
        } else {
          const res = await articleApi.createArticle({
            title: title.trim(),
            contentMd: contentMd.trim(),
            categoryId,
            tagIds: selectedTagIds,
            coverUrl: coverUrl.trim() || undefined,
            summary: summary.trim() || undefined,
            isDraft: false,
          })
          targetArticleId = String(res.id)
        }
        setShowPublishModal(false)
        navigate(`/article/${targetArticleId}`)
      }
    } catch (err: any) {
      const msg = err.message || (isDraft ? '保存草稿失败' : '文章发布失败')
      setError(msg)
      setActionError(msg)
      setTimeout(() => setActionError(''), 4000)
    } finally {
      setSaving(false)
    }
  }

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : prev.length < 5 ? [...prev, tagId] : prev
    )
  }

  return (
    <div className="flex h-screen flex-col bg-white">
      {/* 顶部工具条 */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-100 px-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          {editArticleId && (
            <span className="hidden sm:inline-flex items-center gap-1 shrink-0 whitespace-nowrap rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
              <Edit3 size={12} className="shrink-0" />
              编辑文章
            </span>
          )}
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入文章大标题..."
            className="min-w-0 flex-1 w-full text-base font-bold text-gray-900 outline-hidden placeholder:text-gray-300"
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* 草稿保存成功提示 */}
          {saveNotice && (
            <span className="text-xs text-emerald-600 font-medium animate-in fade-in flex items-center gap-1">
              <CheckCircle2 size={13} />
              {saveNotice}
            </span>
          )}

          {/* 操作错误提示 */}
          {actionError && (
            <span className="text-xs text-red-600 font-medium animate-in fade-in flex items-center gap-1 bg-red-50 px-2 py-1 rounded-md border border-red-200">
              <AlertCircle size={13} />
              {actionError}
            </span>
          )}

          {/* 插入正文图片 */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileInputChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 transition cursor-pointer"
            title="直传 OSS 插入正文图片（支持拖入或 Ctrl+V 粘贴图片）"
          >
            {uploadingImage ? <Loader2 size={14} className="animate-spin text-blue-600" /> : <ImageIcon size={15} />}
            <span className="hidden sm:inline">{uploadingImage ? '上传中...' : '插入图片'}</span>
          </button>

          {/* 封面状态提示 */}
          {coverUrl && (
            <div
              onClick={() => setShowPublishModal(true)}
              className="hidden sm:flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] text-emerald-600 cursor-pointer"
              title="点击查看并管理已上传的封面"
            >
              <CheckCircle2 size={12} />
              <span>已设封面</span>
            </div>
          )}

          {/* 视图模式切换：Markdown / 双栏 / 预览 */}
          <div className="flex items-center rounded-lg bg-gray-100 p-0.5 text-xs text-gray-600">
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                viewMode === 'edit'
                  ? 'bg-white text-blue-600 shadow-2xs font-semibold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="纯 Markdown 沉浸编辑"
            >
              <PenLine size={13} />
              <span className="hidden sm:inline">Markdown</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-white text-blue-600 shadow-2xs font-semibold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Markdown + 实时预览"
            >
              <Columns size={13} />
              <span className="hidden sm:inline">双栏</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-white text-blue-600 shadow-2xs font-semibold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="纯预览模式"
            >
              <Eye size={13} />
              <span className="hidden sm:inline">预览</span>
            </button>
          </div>

          {/* 草稿箱入口 */}
          <button
            type="button"
            onClick={() => setShowDraftModal(true)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            title="查看历史保存的草稿"
          >
            <FileText size={14} className="text-gray-500" />
            <span>草稿箱</span>
          </button>

          {/* 存草稿 / 保存修改 */}
          <button
            onClick={() => handleSaveOrPublish(true)}
            disabled={saving || loadingArticle}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 cursor-pointer"
          >
            <Save size={14} />
            {isPublished ? '保存修改' : '存草稿'}
          </button>

          {/* 发布 / 更新文章 */}
          <button
            onClick={() => setShowPublishModal(true)}
            disabled={loadingArticle}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
          >
            <Send size={13} />
            {isPublished ? '更新文章' : '发布文章'}
          </button>
        </div>
      </header>

      {/* 左右分屏写作排版 */}
      {loadingArticle ? (
        <div className="flex flex-1 items-center justify-center bg-gray-50/50">
          <div className="flex flex-col items-center gap-2 text-gray-500">
            <Loader2 size={24} className="animate-spin text-blue-600" />
            <span className="text-xs">正在加载文章内容...</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden">
          {/* 左侧 Markdown 编辑区 */}
          {viewMode !== 'preview' && (
            <div
              className={`bg-[#fbfbfb] p-4 transition-all duration-150 ${
                viewMode === 'edit' ? 'w-full max-w-5xl mx-auto' : 'w-1/2 border-r border-gray-100'
              }`}
            >
              <textarea
                ref={textareaRef}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                placeholder="使用 Markdown 语法书写你的技术洞见（支持直接 Ctrl+V 粘贴或拖拽图片入内）..."
                className="h-full w-full resize-none bg-transparent font-mono text-xs leading-relaxed text-gray-800 outline-hidden"
              />
            </div>
          )}

          {/* 右侧实时渲染预览区 */}
          {viewMode !== 'edit' && (
            <div
              className={`overflow-y-auto ${
                viewMode === 'preview'
                  ? 'w-full bg-gray-50/40 p-6 sm:p-10 flex justify-center'
                  : 'w-1/2 p-6'
              }`}
            >
              <div className={viewMode === 'preview' ? 'w-full max-w-4xl bg-white p-6 sm:p-10 rounded-2xl border border-gray-100 shadow-xs' : ''}>
                <MarkdownRenderer content={contentMd || '*(实时预览将呈现在此处)*'} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 发布配置弹窗 */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-gray-900 mb-4">
              {isPublished ? '更新文章设置' : '发布设置'}
            </h3>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 p-2.5 text-xs text-red-600">{error}</div>
            )}

            {/* 一级技术分类 */}
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">所属分类频道</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id)
                      setSelectedTagIds([])
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      selectedCategoryId === cat.id
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 二级标签选择 */}
            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                添加标签 <span className="text-[11px] font-normal text-gray-400">（最多 5 个）</span>
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {tags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id)
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-md px-2.5 py-1 text-xs transition ${
                        isSelected
                          ? 'bg-blue-50 text-blue-600 font-semibold border border-blue-200'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {tag.name}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 文章封面图上传 */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-gray-700">文章封面</label>
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverUrl('')}
                    className="flex items-center gap-1 text-[11px] text-red-500 hover:text-red-600 transition"
                  >
                    <Trash2 size={12} />
                    移除封面
                  </button>
                )}
              </div>

              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleCoverUpload(file)
                }}
              />

              {coverUrl ? (
                <div className="relative group rounded-xl overflow-hidden border border-gray-200 bg-gray-50 h-36">
                  <img
                    src={coverUrl}
                    alt="文章封面预览"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={uploadingCover}
                      className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-white shadow-xs"
                    >
                      <RefreshCw size={13} className={uploadingCover ? 'animate-spin' : ''} />
                      更换封面
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverUrl('')}
                      className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 shadow-xs"
                    >
                      <Trash2 size={13} />
                      删除
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => coverInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 p-4 transition cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 ${
                    uploadingCover ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {uploadingCover ? (
                    <div className="flex flex-col items-center py-2">
                      <Loader2 size={24} className="animate-spin text-blue-600 mb-1.5" />
                      <span className="text-xs text-gray-500">正在上传封面至 OSS...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-2 text-center">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600 mb-1.5">
                        <Upload size={16} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700">点击上传封面图片</span>
                      <span className="text-[11px] text-gray-400 mt-0.5">建议比例 16:9 或 4:3，支持 JPG、PNG 等格式</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 文章摘要（可选） */}
            <div className="mb-6">
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                文章摘要 <span className="text-[11px] font-normal text-gray-400">（选填，留空将从正文智能提取前150字）</span>
              </label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={2}
                placeholder="简短介绍文章核心内容，建议 100 字以内..."
                className="w-full resize-none rounded-lg border border-gray-200 p-2.5 text-xs text-gray-800 outline-hidden focus:border-blue-500 placeholder:text-gray-300"
              />
            </div>

            {/* 确认发布按钮 */}
            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100"
              >
                取消
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish(false)}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                {isPublished ? '确认并更新' : '确认并发布'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 草稿箱弹窗 */}
      <DraftModal
        isOpen={showDraftModal}
        onClose={() => setShowDraftModal(false)}
        currentArticleId={draftId}
        onSelectDraft={handleLoadDraft}
        onCreateNew={handleNewArticle}
      />
    </div>
  )
}
