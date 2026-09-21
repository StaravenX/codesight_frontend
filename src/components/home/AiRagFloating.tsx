import React, { useState, useRef, useEffect } from 'react'
import {
  Bot,
  X,
  Send,
  Square,
  RotateCcw,
  Check,
  Copy,
  HelpCircle,
  ArrowRight,
  AlertCircle,
  LogIn,
  Sparkles,
  RefreshCw,
  ChevronRight,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { aiApi } from '@/api/ai'
import { useAuthStore } from '@/store/authStore'
import type { ChatMessage } from '@/types/api'

const SUGGEST_PROMPTS = [
  'MySQL 事务隔离怎么实现？',
  'Redis 缓存击穿与穿透？',
  'Go channel 并发安全原理？',
]

const getRagDynamicSuggestions = (contextText: string): string[] => {
  if (/Redis|穿透|击穿|雪崩/i.test(contextText)) {
    return ['布隆过滤器误判率怎么控制？', '互斥锁与逻辑过期方案各有什么优劣？', '多级缓存架构如何保证一致性？']
  }
  if (/MySQL|事务|隔离|MVCC|幻读/i.test(contextText)) {
    return ['RC 和 RR 隔离级别下的 ReadView 差异？', 'InnoDB 怎么用 Next-Key Lock 解决幻读？', '长事务对 undo log 版本链有什么影响？']
  }
  if (/Go|Channel|并发|goroutine/i.test(contextText)) {
    return ['Channel 底层锁竞争剧烈时怎么优化？', 'select 多路复用底层原理是什么？', 'GMP 调度器如何处理阻塞系统调用？']
  }
  if (/Kafka|消息|吞吐|分区/i.test(contextText)) {
    return ['Kafka 零拷贝（Zero-Copy）具体怎么实现？', '如何保证消息消费的 Exactly-Once 语义？', '消费堆积严重时有哪些紧急排查手段？']
  }
  if (/RAG|向量|检索|大模型/i.test(contextText)) {
    return ['BM25 与向量 KNN 混合检索如何分配权重？', '如何评估 RAG 知识检索的召回率与准确度？', '长文档切分分块有哪些黄金准则？']
  }
  return ['该方案在生产落地时有哪些常见的性能坑？', '如果并发量再翻 10 倍该如何架构演进？', '与其他同类方案相比核心优缺点是什么？']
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

// 代码块渲染组件
const RagCodeBlock = ({ inline, className, children, ...props }: any) => {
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

// Markdown 渲染配置
const ragMarkdownComponents = {
  pre: ({ children }: any) => <>{children}</>,
  code: RagCodeBlock,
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
  h1: ({ ...props }: any) => <h3 className="my-2 text-sm font-bold text-gray-900" {...props} />,
  h2: ({ ...props }: any) => <h4 className="my-2 text-xs font-bold text-gray-900" {...props} />,
  h3: ({ ...props }: any) => <h5 className="my-1.5 text-xs font-semibold text-gray-800" {...props} />,
  blockquote: ({ ...props }: any) => (
    <blockquote className="my-2 border-l-2 border-blue-500 bg-blue-50/40 px-3 py-1 text-xs text-gray-600 rounded-r" {...props} />
  ),
}

export const AiRagFloating: React.FC = () => {
  const { user, openLoginModal } = useAuthStore()

  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputQuestion, setInputQuestion] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState('')

  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  const abortControllerRef = useRef<AbortController | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const latestAssistantTextRef = useRef('')

  // 监听键盘 ESC 键关闭悬浮窗
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // 新消息时自动平滑滚动触底
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isStreaming, isOpen])

  const loadSuggestions = async (contextReply?: string) => {
    setLoadingSuggestions(true)
    const replyText = contextReply || latestAssistantTextRef.current || messages.filter(m => m.role === 'assistant').slice(-1)[0]?.content || ''
    try {
      const res = await aiApi.suggestQuestions({
        chatHistory: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
        articleContext: {
          title: '全站技术知识库多轮深度研讨',
          summary: replyText.slice(0, 300) || '涉及高并发中间件、MySQL 事务与隔离机制、Go 并发安全、RAG 向量检索等系统实战',
          tags: ['高并发', '分布式', '架构', '中间件'],
          content: replyText.slice(0, 1000),
        },
      })
      const items = res?.queries || (res as any)?.questions || []
      const questions = items
        .map((q: any) => q.value || q.query || (typeof q === 'string' ? q : ''))
        .filter(Boolean)
      if (questions.length > 0) {
        setSuggestedQuestions(questions)
      } else {
        setSuggestedQuestions(getRagDynamicSuggestions(replyText))
      }
    } catch {
      setSuggestedQuestions(getRagDynamicSuggestions(replyText))
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const handleSend = async (queryText?: string) => {
    const q = (queryText !== undefined ? queryText : inputQuestion).trim()
    if (!q || isStreaming) return

    if (!user) {
      openLoginModal()
      return
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller

    // 发送新问题时清空当前追问
    setSuggestedQuestions([])
    latestAssistantTextRef.current = ''

    // 保存上下文并追加当前提问与等待响应占位
    const previousHistory = [...messages]
    const updatedMessages: ChatMessage[] = [
      ...previousHistory,
      { role: 'user', content: q },
      { role: 'assistant', content: '' },
    ]

    setMessages(updatedMessages)
    setInputQuestion('')
    setError('')
    setIsStreaming(true)

    try {
      await aiApi.streamRagChat(
        {
          question: q,
          chatHistory: previousHistory.map((m) => ({ role: m.role, content: m.content })),
        },
        {
          onChunk: (chunk) => {
            setMessages((prev) => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last && last.role === 'assistant') {
                const newContent = last.content + chunk
                latestAssistantTextRef.current = newContent
                next[next.length - 1] = {
                  ...last,
                  content: newContent,
                }
              }
              return next
            })
          },
          onError: (err) => {
            if (err.name !== 'AbortError') {
              setError(err.message || '解答生成失败，请稍后重试')
            }
          },
          onClose: () => {
            setIsStreaming(false)
            abortControllerRef.current = null
            // 解答流式输出完毕后，根据本轮回答内容拉取智能追问
            loadSuggestions(latestAssistantTextRef.current)
          },
        },
        controller.signal
      )
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message || '请求遇到异常，请检查网络或重试')
      }
    } finally {
      setIsStreaming(false)
      abortControllerRef.current = null
    }
  }

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsStreaming(false)
  }

  const handleClear = () => {
    handleStop()
    setMessages([])
    setSuggestedQuestions([])
    setError('')
  }

  return (
    <>
      {/* 悬浮入口按钮（收起状态） */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-700 hover:scale-105 active:scale-95 cursor-pointer"
          title="点击呼出 AI 技术助手"
        >
          <Bot size={18} />
          <span className="text-xs font-bold tracking-wide">AI 助手</span>
        </button>
      )}

      {/* 悬浮对话窗口 */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col w-[380px] sm:w-[440px] md:w-[460px] h-[620px] max-h-[calc(100vh-80px)] rounded-2xl border border-gray-200/90 bg-white shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* 浮窗顶部 Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 bg-gradient-to-r from-blue-50/80 via-indigo-50/30 to-white select-none">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-2xs">
                <Bot size={16} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-900 leading-tight">AI 技术助手</h3>
                <p className="text-[10px] text-gray-500">全站技术知识多轮问答</p>
              </div>
            </div>

            {/* 顶部控制按钮：清空与关闭 */}
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer"
                  title="清空会话"
                >
                  <RotateCcw size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer"
                title="关闭"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* 对话消息区 */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 space-y-3 text-xs scrollbar-thin">
            {/* 空会话欢迎与推荐 */}
            {messages.length === 0 && (
              <div className="py-6 px-2 space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-xs font-semibold text-gray-800">你好！我是 CodeSight AI 助手</p>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    我可以检索全站技术文章，支持多轮连续追问与推导解答。
                  </p>
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 mb-1">
                    <HelpCircle size={12} />
                    <span>大家都在问</span>
                  </div>
                  {SUGGEST_PROMPTS.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => handleSend(promptText)}
                      disabled={isStreaming}
                      className="group flex w-full items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 text-left text-xs text-gray-700 hover:border-blue-200 hover:bg-blue-50/60 hover:text-blue-700 transition cursor-pointer"
                    >
                      <span className="line-clamp-1">{promptText}</span>
                      <ArrowRight
                        size={12}
                        className="shrink-0 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 纯对话消息气泡流（完全省略头像） */}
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
                          components={ragMarkdownComponents}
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

            {/* 错误提示 */}
            {error && (
              <div className="flex flex-col gap-2 rounded-xl bg-rose-50/90 p-3 text-xs text-rose-600 border border-rose-100">
                <div className="flex items-center gap-1.5 font-medium">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
                {!user && (
                  <button
                    type="button"
                    onClick={openLoginModal}
                    className="self-start inline-flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs hover:bg-blue-700 transition cursor-pointer"
                  >
                    <LogIn size={11} />
                    <span>立即登录账号</span>
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 猜你想问气泡 */}
          {suggestedQuestions.length > 0 && !isStreaming && messages.length > 0 && (
            <div className="border-t border-gray-100 bg-gray-50/70 p-2.5 shrink-0 animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-1.5 px-0.5">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-600">
                  <Sparkles size={11} className="text-amber-500" />
                  猜你想问
                </span>
                <button
                  type="button"
                  onClick={() => loadSuggestions()}
                  disabled={loadingSuggestions}
                  className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-blue-600 transition cursor-pointer disabled:opacity-50"
                  title="换一批"
                >
                  <RefreshCw size={10} className={loadingSuggestions ? 'animate-spin' : ''} />
                  <span>换一批</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestedQuestions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="group flex items-center gap-1 rounded-full border border-blue-200/80 bg-white px-2.5 py-1 text-[11px] text-blue-700 shadow-2xs hover:bg-blue-50 hover:border-blue-300 transition cursor-pointer"
                  >
                    <span>{q}</span>
                    <ChevronRight size={10} className="text-blue-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 底部输入区 */}
          <div className="border-t border-gray-100 p-2.5 bg-white space-y-1.5">
            <div className="relative flex items-center">
              <input
                type="text"
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSend()
                }}
                disabled={isStreaming}
                placeholder="向 AI 提问，支持连续多轮追问..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2 pl-3 pr-9 text-xs text-gray-900 outline-hidden transition focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-100 disabled:opacity-60 shadow-2xs"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="absolute right-1.5 rounded-lg bg-rose-500 p-1.5 text-white transition hover:bg-rose-600 cursor-pointer shadow-2xs"
                  title="停止生成"
                >
                  <Square size={12} className="fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!inputQuestion.trim()}
                  className="absolute right-1.5 rounded-lg bg-blue-600 p-1.5 text-white transition hover:bg-blue-700 disabled:bg-gray-300 cursor-pointer disabled:cursor-not-allowed shadow-2xs"
                  title="发送问题"
                >
                  <Send size={12} />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between px-1 text-[10px] text-gray-400">
              <span>Enter 发送</span>
              <span>Esc 快速关闭</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
