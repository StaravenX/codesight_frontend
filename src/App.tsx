import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { LoginModal } from '@/components/auth/LoginModal'
import { Home } from '@/pages/Home'
import { ArticleDetail } from '@/pages/ArticleDetail'
import { Search } from '@/pages/Search'
import { Editor } from '@/pages/Editor'
import { Profile } from '@/pages/Profile'
import { useAuthStore } from '@/store/authStore'
import { profileApi } from '@/api/profile'

const AppContent: React.FC = () => {
  const location = useLocation()
  const { token, updateProfile } = useAuthStore()
  const isEditorPage = location.pathname.startsWith('/editor')

  // 页面刷新或挂载时，若已登录自动同步最新个人信息
  useEffect(() => {
    if (token?.accessToken) {
      profileApi.getMe().then(updateProfile).catch(() => {})
    }
  }, [token?.accessToken])

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f3f5]">
      {!isEditorPage && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/article/:id" element={<ArticleDetail />} />
          <Route path="/search" element={<Search />} />
          <Route path="/editor" element={<Editor />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route path="/user/:id" element={<Profile />} />
        </Routes>
      </div>
      <LoginModal />
    </div>
  )
}

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App
