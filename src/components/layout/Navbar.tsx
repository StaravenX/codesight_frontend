import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { Search, PenLine, Code2, LogOut, User, Compass, ChevronDown, FileText } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api/auth'
import { DraftModal } from '@/components/article/DraftModal'

export const Navbar: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, token, openLoginModal, clearAuth } = useAuthStore()
  const [keyword, setKeyword] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const [draftModalOpen, setDraftModalOpen] = useState(false)
  const createMenuRef = useRef<HTMLDivElement>(null)

  // 进入搜索页时自动回显同步 URL 关键词
  useEffect(() => {
    if (location.pathname === '/search') {
      const params = new URLSearchParams(location.search)
      setKeyword(params.get('keyword') || '')
    }
  }, [location.pathname, location.search])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setCreateMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (keyword.trim()) {
      navigate(`/search?keyword=${encodeURIComponent(keyword.trim())}`)
    }
  }

  const handleLogout = async () => {
    if (token?.refreshToken) {
      try {
        await authApi.logout(token.refreshToken)
      } catch {
        // ignore logout errors
      }
    }
    clearAuth()
    setDropdownOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-[1560px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8 lg:px-10">
        {/* 左侧 Logo 与频道导航（靠左移动） */}
        <div className="flex items-center gap-6 sm:gap-8 justify-start min-w-0">
          <Link to="/" className="flex items-center gap-2.5 transition hover:opacity-90 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/30">
              <Code2 size={22} />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-gray-900 leading-none">
                CodeSight
              </span>
              <span className="text-[11px] font-semibold text-blue-600 tracking-wider">
                码境技术社区
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-blue-600 bg-blue-50/80"
            >
              <Compass size={16} />
              首页
            </Link>
          </nav>
        </div>

        {/* 中间搜索栏（物理严格对称居中） */}
        <form onSubmit={handleSearch} className="w-72 sm:w-80 md:w-[400px] lg:w-[460px] hidden sm:block mx-4">
          <div className="relative group">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition">
              <Search size={16} />
            </span>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索海量文章、架构最佳实践..."
              className="w-full rounded-full border border-gray-200 bg-gray-50 py-2 pl-10 pr-4 text-xs text-gray-900 outline-hidden transition group-focus-within:border-blue-500 group-focus-within:bg-white group-focus-within:ring-2 group-focus-within:ring-blue-100"
            />
          </div>
        </form>

        {/* 右侧动作区（靠右移动） */}
        <div className="flex items-center justify-end gap-3 min-w-0">
          {/* 创作按钮与下拉菜单 */}
          <div className="relative" ref={createMenuRef}>
            <button
              onClick={() => {
                if (!user) {
                  openLoginModal()
                } else {
                  setCreateMenuOpen(!createMenuOpen)
                }
              }}
              className="flex items-center gap-1.5 rounded-full border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-600 shadow-xs transition hover:bg-blue-50 active:scale-95 cursor-pointer"
            >
              <PenLine size={14} />
              <span>创作</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${createMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {createMenuOpen && (
              <div className="absolute right-0 mt-2 w-36 rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    setCreateMenuOpen(false)
                    navigate('/editor')
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                >
                  <PenLine size={14} />
                  写文章
                </button>
                <button
                  onClick={() => {
                    setCreateMenuOpen(false)
                    setDraftModalOpen(true)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-amber-50 hover:text-amber-600 transition cursor-pointer"
                >
                  <FileText size={14} />
                  草稿箱
                </button>
              </div>
            )}
          </div>

          {/* 用户鉴权态 */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-full p-1 transition hover:bg-gray-100"
              >
                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-xs font-bold text-white shadow-xs overflow-hidden">
                  <span>{user.nickname ? user.nickname.slice(0, 1).toUpperCase() : 'U'}</span>
                  {user.avatar && (
                    <img
                      src={user.avatar}
                      alt={user.nickname}
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-gray-700 max-w-[100px] truncate">
                  {user.nickname}
                </span>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 border-b border-gray-100 mb-1">
                    <p className="text-xs font-bold text-gray-900 truncate">{user.nickname}</p>
                    <p className="text-[11px] text-gray-400 truncate">极客号: {user.csId}</p>
                  </div>
                  <Link
                    to={`/user/${user.id}`}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    <User size={14} />
                    个人主页
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={14} />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={openLoginModal}
              className="rounded-full bg-blue-600 px-5 py-1.5 text-xs font-semibold text-white shadow-xs shadow-blue-500/20 transition hover:bg-blue-700 active:scale-95"
            >
              登录 / 注册
            </button>
          )}
        </div>
      </div>

      {/* 全局草稿箱弹窗 */}
      <DraftModal
        isOpen={draftModalOpen}
        onClose={() => setDraftModalOpen(false)}
      />
    </header>
  )
}
