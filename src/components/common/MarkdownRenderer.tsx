import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Check, Copy } from 'lucide-react'

interface MarkdownRendererProps {
  content: string
  className?: string
}

// 递归提取代码纯文本，防止 rehype 语法高亮后的虚拟节点被转成 [object Object]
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

// 复制代码块组件
const CodeBlock = ({ inline, className, children, ...props }: any) => {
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
      // 降级兜底
    }
  }

  if (isInline) {
    return (
      <code className="rounded-md bg-blue-50/80 border border-blue-100/70 px-1.5 py-0.5 text-[11.5px] text-blue-600 font-mono before:content-none after:content-none" {...props}>
        {children}
      </code>
    )
  }

  return (
    <div className="not-prose my-5 rounded-xl overflow-hidden border border-gray-800 bg-[#1e1e1e] text-gray-200 shadow-md">
      <div className="flex items-center justify-between border-b border-gray-800/80 px-4 py-2 bg-[#252526] text-xs text-gray-400 select-none">
        <span className="font-mono uppercase text-[11px] font-semibold tracking-wider text-gray-400">
          {lang || 'text'}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-white transition cursor-pointer text-xs"
          title="复制代码"
        >
          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs font-mono leading-relaxed bg-[#1e1e1e] text-gray-200 m-0">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  )
}

// 提取标题纯文本作为锚点 ID
const getHeadingId = (id: string | undefined, children: any) => {
  if (id) return id
  const text = typeof children === 'string' ? children : Array.isArray(children) ? children.join('') : ''
  return text.trim().replace(/\s+/g, '-').toLowerCase()
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  return (
    <div className={`prose prose-blue max-w-none leading-relaxed text-gray-800 prose-pre:p-0 prose-pre:bg-transparent prose-pre:my-0 prose-code:before:content-none prose-code:after:content-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: ({ children }) => <>{children}</>,
          code: CodeBlock,
          h1: ({ node, id, children, ...props }) => (
            <h1
              id={getHeadingId(id, children)}
              className="text-2xl sm:text-3xl font-bold mt-8 mb-4 border-b border-gray-100 pb-2 text-gray-900 leading-tight scroll-mt-24"
              {...props}
            >
              {children}
            </h1>
          ),
          h2: ({ node, id, children, ...props }) => (
            <h2
              id={getHeadingId(id, children)}
              className="text-xl sm:text-2xl font-bold mt-7 mb-3.5 text-gray-900 leading-snug scroll-mt-24"
              {...props}
            >
              {children}
            </h2>
          ),
          h3: ({ node, id, children, ...props }) => (
            <h3
              id={getHeadingId(id, children)}
              className="text-lg font-bold mt-6 mb-2.5 text-gray-900 scroll-mt-24"
              {...props}
            >
              {children}
            </h3>
          ),
          h4: ({ node, id, children, ...props }) => (
            <h4
              id={getHeadingId(id, children)}
              className="text-base font-bold mt-5 mb-2 text-gray-900 scroll-mt-24"
              {...props}
            >
              {children}
            </h4>
          ),
          h5: ({ node, id, children, ...props }) => (
            <h5
              id={getHeadingId(id, children)}
              className="text-sm font-bold mt-4 mb-1.5 text-gray-900 scroll-mt-24"
              {...props}
            >
              {children}
            </h5>
          ),
          h6: ({ node, id, children, ...props }) => (
            <h6
              id={getHeadingId(id, children)}
              className="text-xs font-bold mt-3 mb-1 text-gray-900 scroll-mt-24"
              {...props}
            >
              {children}
            </h6>
          ),
          p: ({ node, ...props }) => <p className="my-3 text-sm leading-7 text-gray-700" {...props} />,
          ul: ({ node, ...props }) => <ul className="my-3 list-disc pl-6 space-y-1.5 text-sm text-gray-700" {...props} />,
          ol: ({ node, ...props }) => <ol className="my-3 list-decimal pl-6 space-y-1.5 text-sm text-gray-700" {...props} />,
          li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
          blockquote: ({ node, ...props }) => (
            <blockquote className="my-4 border-l-4 border-blue-500 bg-blue-50/40 py-2.5 px-4 text-sm text-gray-600 rounded-r-lg italic" {...props} />
          ),
          table: ({ node, ...props }) => (
            <div className="my-4 overflow-x-auto">
              <table className="w-full border-collapse border border-gray-200 text-xs" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="border border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-700" {...props} />
          ),
          td: ({ node, ...props }) => <td className="border border-gray-200 px-3 py-2 text-gray-600" {...props} />,
          hr: ({ node, ...props }) => <hr className="my-6 border-gray-200" {...props} />,
          a: ({ node, ...props }) => (
            <a className="text-blue-600 hover:text-blue-700 hover:underline underline-offset-2 transition" target="_blank" rel="noreferrer" {...props} />
          ),
          img: ({ node, alt, src, ...props }: any) => {
            if (!src) {
              return (
                <span className="my-3 flex items-center justify-center gap-2 rounded-lg border border-dashed border-blue-200 bg-blue-50/50 p-4 text-xs text-blue-600">
                  <span className="animate-spin inline-block h-3.5 w-3.5 border-2 border-blue-600 border-t-transparent rounded-full" />
                  <span>{alt || '图片处理中...'}</span>
                </span>
              )
            }
            return (
              <span className="block my-5 text-center">
                <img
                  src={src}
                  alt={alt || '文章插图'}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="mx-auto rounded-lg max-w-full border border-gray-100 shadow-2xs transition hover:shadow-md cursor-zoom-in"
                  onError={(e) => {
                    e.currentTarget.style.opacity = '0.75'
                  }}
                  {...props}
                />
                {alt && alt !== '文章插图' && !alt.startsWith('http') && (
                  <span className="block mt-2 text-xs text-gray-400 font-normal">{alt}</span>
                )}
              </span>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
