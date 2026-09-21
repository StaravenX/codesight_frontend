import React, { useState, useEffect, useRef } from 'react'
import {
  Bot,
  X,
  Send,
  Sparkles,
  RefreshCw,
  ChevronRight,
  Check,
  Copy,
  RotateCcw,
  FileText,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { aiApi } from '@/api/ai'
import type { ArticleDetail, ChatMessage } from '@/types/api'

interface AiCompanionDrawerProps {
  article: ArticleDetail
}

// 递归提取代码纯文本，供复制使用
const extractRawText = (node: any): string => {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (!node) return ''
  if (Array.isArray(node)) return node.map(extractRawText).join('')
  if (typeof node === 'object') {
    if (node.props?.children) return extractRawText(node.props.children)
    if (node.children) return extractRawText(node.children)
    if (node.value) return String(node.value)
  }
  return ''
}

// 伴读助手代码块渲染
const AiCodeBlock = ({ inline, className, children, ...props }: any) => {
  const [copied, setCopied] = useState(false)
  const match = /language-(\w+)/.exec(className || '')
  const lang = match ? match[1] : ''
  const codeContent = extractRawText(children).replace(/\n$/, '')
  const isInline = inline || (!match && !codeContent.includes('\n'))

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(codeContent)
      } else {
        const textArea = document.createElement('textarea')
        textArea.value = codeContent
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        document.execCommand('copy')
        textArea.remove()
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // 降级静默
    }
  }

  if (isInline) {
    return (
      <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-mono font-medium text-blue-600 break-all" {...props}>
        {children}
      </code>
    )
  }

  return (
    <div className="not-prose my-2.5 overflow-hidden rounded-lg border border-gray-800 bg-[#1e1e1e] text-gray-200 shadow-xs">
      <div className="flex items-center justify-between border-b border-gray-800/80 bg-[#252526] px-3 py-1.5 text-xs text-gray-400 select-none">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          {lang || 'code'}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-gray-200 transition cursor-pointer"
          title="复制代码"
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="m-0 overflow-x-auto p-3 text-[11px] font-mono leading-relaxed bg-[#1e1e1e] text-gray-200">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  )
}

// 伴读助手 Markdown 样式配置
const assistantMarkdownComponents = {
  pre: ({ children }: any) => <>{children}</>,
  code: AiCodeBlock,
  table: ({ ...props }: any) => (
    <div className="not-prose my-2.5 max-w-full overflow-x-auto rounded-lg border border-gray-200 shadow-2xs scrollbar-thin">
      <table className="min-w-full divide-y divide-gray-200 text-xs border-collapse bg-white" {...props} />
    </div>
  ),
  thead: ({ ...props }: any) => <thead className="bg-gray-50/90" {...props} />,
  tbody: ({ ...props }: any) => <tbody className="divide-y divide-gray-100 bg-white" {...props} />,
  th: ({ ...props }: any) => (
    <th className="bg-gray-50 px-3 py-1.5 text-left font-semibold text-gray-700 whitespace-nowrap text-xs border-b border-gray-200" {...props} />
  ),
  td: ({ ...props }: any) => (
    <td className="px-3 py-1.5 text-gray-600 text-xs whitespace-normal leading-normal border-b border-gray-100" {...props} />
  ),
  p: ({ ...props }: any) => <p className="my-1.5 leading-relaxed text-xs text-gray-800" {...props} />,
  ul: ({ ...props }: any) => <ul className="my-1.5 list-disc pl-4 space-y-1 text-xs text-gray-800" {...props} />,
  ol: ({ ...props }: any) => <ol className="my-1.5 list-decimal pl-4 space-y-1 text-xs text-gray-800" {...props} />,
  li: ({ ...props }: any) => <li className="leading-relaxed" {...props} />,
  h1: ({ ...props }: any) => (
    <h3 className="text-sm font-bold mt-3 mb-1.5 text-gray-900 leading-snug" {...props} />
  ),
  h2: ({ ...props }: any) => (
    <h4 className="text-xs sm:text-sm font-bold mt-2.5 mb-1 text-gray-900 leading-snug" {...props} />
  ),
  h3: ({ ...props }: any) => (
    <h5 className="text-xs font-semibold mt-2 mb-0.5 text-gray-800 leading-snug" {...props} />
  ),
  blockquote: ({ ...props }: any) => (
    <blockquote className="my-2 border-l-2 border-blue-500 bg-blue-50/50 py-1 px-2 text-gray-600 text-xs rounded-r" {...props} />
  ),
  a: ({ ...props }: any) => (
    <a className="text-blue-600 hover:text-blue-700 underline underline-offset-2 transition font-medium" target="_blank" rel="noreferrer" {...props} />
  ),
}

const getDefaultSuggestions = (title: string): string[] => {
  if (/Redis|缓存/i.test(title)) {
    return ['布隆过滤器如何防止穿透？', '互斥锁与逻辑过期对比？', '缓存雪崩如何妥善应对？']
  }
  if (/MySQL|事务|MVCC|分页/i.test(title)) {
    return ['MVCC 底层 ReadView 怎么工作？', 'RR 隔离级别如何解决幻读？', '千万级分页为何建议子查询延迟关联？']
  }
  if (/Go|Channel|协程/i.test(title)) {
    return ['Channel 底层 hchan 数据结构是怎样的？', '向已关闭的 channel 发送数据会怎样？', '有缓冲与无缓冲 channel 的调度差异？']
  }
  if (/RAG|大模型|向量/i.test(title)) {
    return ['密集向量检索与稀疏检索如何融合？', 'RRF 倒数排名融合算法原理是什么？', '知识库召回准确率如何评估？']
  }
  return ['本文的核心架构与设计思想是什么？', '生产落地时有哪些常见的性能坑？', '文中的方案适用于哪些业务场景？']
}

export const AiCompanionDrawer: React.FC<AiCompanionDrawerProps> = ({ article }) => {
  const [isOpen, setIsOpen] = useState(false)
  const initialGreeting = `### 友好问候\n你好呀 👋 很高兴和你交流~\n\n结合当前你正在浏览的《${article.title}》，我可以为你提供这些方向的帮助：\n\n1. **文章内容研读**：解析核心概念，剖析技术推导与设计思路\n2. **代码实现优化**：分析示例代码细节，探讨边界考量与性能优化\n3. **架构设计探讨**：结合生产实践探讨高并发与高可用方案\n\n有什么想具体深入的，随时问我吧。`

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: initialGreeting,
    },
  ])
  const [inputQuestion, setInputQuestion] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>(() => getDefaultSuggestions(article.title))
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const streamingTextRef = useRef('')

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isStreaming])

  // 打开悬浮窗时拉取最新推荐追问
  useEffect(() => {
    if (isOpen) {
      loadSuggestions()
    }
  }, [isOpen])

  // 支持 ESC 键快速收起悬浮窗
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const loadSuggestions = async () => {
    setLoadingSuggestions(true)
    try {
      const res = await aiApi.suggestQuestions({
        chatHistory: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
        articleContext: {
          title: article.title,
          summary: article.summary,
          tags: article.tags?.map((t) => t.name),
          content: article.contentMd?.slice(0, 1000),
        },
      })
      const items = res?.queries || (res as any)?.questions || []
      const questions = items
        .map((q: any) => q.value || q.query || (typeof q === 'string' ? q : ''))
        .filter(Boolean)
      if (questions.length > 0) {
        setSuggestedQuestions(questions)
      } else if (suggestedQuestions.length === 0) {
        setSuggestedQuestions(getDefaultSuggestions(article.title))
      }
    } catch {
      if (suggestedQuestions.length === 0) {
        setSuggestedQuestions(getDefaultSuggestions(article.title))
      }
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const handleSend = async (manualQuestion?: string) => {
    const q = (manualQuestion || inputQuestion).trim()
    if (!q || isStreaming) return

    if (!manualQuestion) {
      setInputQuestion('')
    }

    const newHistory: ChatMessage[] = [
      ...messages,
      { role: 'user', content: q },
      { role: 'assistant', content: '' },
    ]
    setMessages(newHistory)
    setIsStreaming(true)
    streamingTextRef.current = ''

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    try {
      await aiApi.streamChat(
        {
          articleId: article.id,
          question: q,
          chatHistory: messages.slice(-6),
          articleContext: {
            title: article.title,
            summary: article.summary,
            tags: article.tags?.map((t) => t.name),
            content: article.contentMd?.slice(0, 4000),
          },
        },
        {
          onChunk: (chunk: string) => {
            streamingTextRef.current += chunk
            const fullText = streamingTextRef.current
            setMessages((prev) => {
              if (prev.length === 0) return prev
              const lastIdx = prev.length - 1
              const last = prev[lastIdx]
              if (!last || last.role !== 'assistant') return prev
              return [
                ...prev.slice(0, lastIdx),
                { ...last, content: fullText },
              ]
            })
          },
          onError: (err: Error) => {
            setMessages((prev) => {
              if (prev.length === 0) return prev
              const lastIdx = prev.length - 1
              const last = prev[lastIdx]
              if (!last || last.role !== 'assistant') return prev
              return [
                ...prev.slice(0, lastIdx),
                { ...last, content: `${last.content}\n\n> ⚠️ 回答中断: ${err.message}` },
              ]
            })
            setIsStreaming(false)
          },
          onClose: () => {
            setIsStreaming(false)
            loadSuggestions()
          },
        },
        abortControllerRef.current.signal
      )
    } catch {
      setIsStreaming(false)
    }
  }

  const handleClear = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsStreaming(false)
    streamingTextRef.current = ''
    setMessages([
      {
        role: 'assistant',
        content: initialGreeting,
      },
    ])
    loadSuggestions()
  }

  const handleClose = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsOpen(false)
  }

  return (
    <>
      {/* 1. 悬浮伴读入口小按钮（仅在浮窗收起时显示） */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-700 hover:scale-105 active:scale-95 cursor-pointer"
          title="点击呼出 AI 伴读助手"
        >
          <Bot size={18} />
          <span className="text-xs font-bold tracking-wide">AI 伴读</span>
        </button>
      )}

      {/* 2. 悬浮伴读窗口（无遮罩、无虚化、宽高度放大、悬浮于右下角） */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col w-[400px] sm:w-[460px] md:w-[480px] h-[640px] max-h-[calc(100vh-80px)] rounded-2xl border border-gray-200/90 bg-white shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* 浮窗顶部 Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 bg-gradient-to-r from-blue-50/80 via-indigo-50/30 to-white select-none">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-2xs">
                <Bot size={16} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-900 leading-tight">AI 伴读助手</h3>
                <p className="text-[10px] text-gray-500">基于当前文章深度问答</p>
              </div>
            </div>

            {/* 右侧窗口控制按钮：清除与关闭 */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer"
                title="清空会话记录"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer"
                title="关闭"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* 消息对话列表 */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 space-y-3 text-xs scrollbar-thin">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`min-w-0 max-w-[90%] rounded-2xl p-3 leading-relaxed break-words [overflow-wrap:anywhere] ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-xs whitespace-pre-wrap shadow-2xs'
                      : 'bg-gray-50 border border-gray-100 text-gray-800 rounded-tl-xs prose prose-xs max-w-none shadow-2xs'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="min-w-0 w-full overflow-hidden">
                      {!msg.content && isStreaming && idx === messages.length - 1 ? (
                        <div className="flex items-center gap-1.5 py-1 px-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400 animate-bounce" />
                        </div>
                      ) : (
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeHighlight]}
                          components={assistantMarkdownComponents}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      )}
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* 猜你想问气泡 */}
          {suggestedQuestions.length > 0 && !isStreaming && (
            <div className="border-t border-gray-100 bg-gray-50/60 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="flex items-center gap-1 text-[10px] font-semibold text-gray-500">
                  <Sparkles size={11} className="text-amber-500" />
                  猜你想问
                </span>
                <button
                  onClick={loadSuggestions}
                  disabled={loadingSuggestions}
                  className="text-[10px] text-gray-400 hover:text-blue-600 transition cursor-pointer"
                  title="换一批"
                >
                  <RefreshCw size={10} className={loadingSuggestions ? 'animate-spin' : ''} />
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(q)}
                    className="flex items-center gap-0.5 rounded-full border border-blue-200/80 bg-white px-2 py-0.5 text-[10px] text-blue-700 shadow-2xs hover:bg-blue-50 transition cursor-pointer"
                  >
                    <span>{q}</span>
                    <ChevronRight size={10} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 底部输入区 */}
          <div className="border-t border-gray-100 p-2.5 bg-white space-y-1.5">
            {/* 固定的“总结文章”按钮 */}
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => handleSend('请提炼并总结这篇文章的核心主旨、架构设计与关键技术结论')}
                disabled={isStreaming}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                title="一键提取并总结本文核心要点"
              >
                <FileText size={11} className="text-blue-600" />
                <span>总结文章</span>
              </button>
              <span className="text-[10px] text-gray-400">Esc 键可快速关闭</span>
            </div>

            <div className="relative flex items-center">
              <input
                type="text"
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSend()
                }}
                disabled={isStreaming}
                placeholder="针对正文提问，探讨技术细节..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2 pl-3 pr-9 text-xs text-gray-900 outline-hidden transition focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-100 disabled:opacity-60 shadow-2xs"
              />
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!inputQuestion.trim() || isStreaming}
                className="absolute right-1.5 rounded-lg bg-blue-600 p-1.5 text-white transition hover:bg-blue-700 disabled:bg-gray-300 cursor-pointer disabled:cursor-not-allowed"
                title="发送问题"
              >
                <Send size={12} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
