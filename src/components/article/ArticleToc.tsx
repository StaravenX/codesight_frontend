import React, { useEffect, useState } from 'react'
import type { TocItem } from '@/types/api'
import { ListTree } from 'lucide-react'

interface ArticleTocProps {
  toc: TocItem[]
}

export const ArticleToc: React.FC<ArticleTocProps> = ({ toc }) => {
  const [activeId, setActiveId] = useState<string>('')

  const getTargetElement = (item: TocItem, index: number): HTMLElement | null => {
    // 1. 通过 ID 查找（如 heading-1）
    let el = document.getElementById(item.id)
    if (el) return el

    // 2. 通过标题转成的 slug 查找
    const textSlug = item.title.trim().replace(/\s+/g, '-').toLowerCase()
    el = document.getElementById(textSlug)
    if (el) return el

    // 3. 在文章正文内按顺序和标题内容匹配
    const allHeadings = document.querySelectorAll<HTMLElement>(
      '.prose h1, .prose h2, .prose h3, .prose h4, .prose h5, .prose h6'
    )
    if (allHeadings.length > 0) {
      if (allHeadings[index] && allHeadings[index].textContent?.trim() === item.title.trim()) {
        allHeadings[index].id = item.id
        return allHeadings[index]
      }
      for (let i = 0; i < allHeadings.length; i++) {
        if (allHeadings[i].textContent?.trim() === item.title.trim()) {
          allHeadings[i].id = item.id
          return allHeadings[i]
        }
      }
      if (allHeadings[index]) {
        allHeadings[index].id = item.id
        return allHeadings[index]
      }
    }

    return null
  }

  useEffect(() => {
    if (!toc || toc.length === 0) return

    const handleScroll = () => {
      const scrollY = window.scrollY + 120
      let currentId = toc[0]?.id || ''

      toc.forEach((item, idx) => {
        const el = getTargetElement(item, idx)
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY
          if (top <= scrollY) {
            currentId = item.id
          }
        }
      })
      setActiveId(currentId)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [toc])

  if (!toc || toc.length === 0) return null

  const scrollToHeading = (item: TocItem, index: number) => {
    const el = getTargetElement(item, index)
    if (el) {
      const offset = 80
      const bodyRect = document.body.getBoundingClientRect().top
      const elementRect = el.getBoundingClientRect().top
      const elementPosition = elementRect - bodyRect
      const offsetPosition = elementPosition - offset

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth',
      })
      setActiveId(item.id)
    }
  }

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-2xs">
      <div className="mb-3 flex items-center gap-1.5 border-b border-gray-100 pb-2.5 text-xs font-bold text-gray-800">
        <ListTree size={15} className="text-blue-600" />
        <span>目录导航</span>
      </div>

      <nav className="max-h-[calc(100vh-200px)] overflow-y-auto space-y-1 text-xs">
        {toc.map((item, index) => {
          const isActive = activeId === item.id
          const paddingLeft = item.level === 1 ? 'pl-2' : item.level === 2 ? 'pl-5' : 'pl-8'

          return (
            <button
              key={item.id || index}
              onClick={() => scrollToHeading(item, index)}
              className={`group flex w-full items-center text-left py-1.5 pr-2 transition relative rounded-sm cursor-pointer ${paddingLeft} ${
                isActive
                  ? 'font-bold text-blue-600 bg-blue-50/50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-3 w-1 rounded-r-full bg-blue-600" />
              )}
              <span className="truncate">{item.title}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
