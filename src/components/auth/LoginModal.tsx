import React, { useState, useEffect } from 'react'
import { X, Lock, Phone, KeyRound, ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api/auth'

export const LoginModal: React.FC = () => {
  const { isLoginModalOpen, closeLoginModal, setAuth } = useAuthStore()
  const [tab, setTab] = useState<'code' | 'password'>('code')
  const [identifier, setIdentifier] = useState('13800000001')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('123456')
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    }
    return () => clearTimeout(timer)
  }, [countdown])

  if (!isLoginModalOpen) return null

  const handleSendCode = async () => {
    if (!identifier.trim()) {
      setError('请输入手机号或邮箱')
      return
    }
    setError('')
    try {
      await authApi.sendCode(identifier.trim(), 'login')
      setCountdown(60)
    } catch (err: any) {
      setError(err.message || '验证码发送失败')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier.trim()) {
      setError('请输入账号')
      return
    }
    setError('')
    setLoading(true)

    try {
      if (tab === 'code') {
        if (!code.trim()) {
          setError('请输入验证码')
          setLoading(false)
          return
        }
        const res = await authApi.loginByCode(identifier.trim(), code.trim())
        setAuth(res.user, res.token)
        closeLoginModal()
      } else {
        if (!password.trim()) {
          setError('请输入密码')
          setLoading(false)
          return
        }
        const res = await authApi.loginByPassword(identifier.trim(), password.trim())
        setAuth(res.user, res.token)
        closeLoginModal()
      }
    } catch (err: any) {
      setError(err.message || '登录失败，请检查输入')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl transition-all">
        {/* 关闭按钮 */}
        <button
          onClick={closeLoginModal}
          className="absolute right-4 top-4 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <X size={18} />
        </button>

        {/* 标题 */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium mb-2">
            <Sparkles size={14} />
            技术社区通行证
          </div>
          <h2 className="text-xl font-bold text-gray-900">登录 CodeSight 码境</h2>
        </div>

        {/* 标签切换 */}
        <div className="mb-6 flex border-b border-gray-100 text-sm">
          <button
            type="button"
            onClick={() => {
              setTab('code')
              setError('')
            }}
            className={`pb-3 font-medium transition-colors ${
              tab === 'code'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            验证码登录 / 注册
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('password')
              setError('')
            }}
            className={`ml-6 pb-3 font-medium transition-colors ${
              tab === 'password'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            密码登录
          </button>
        </div>

        {/* 错误提示 */}
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-600">
            {error}
          </div>
        )}

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">手机号或邮箱</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                <Phone size={16} />
              </span>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="请输入手机号或邮箱"
                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-hidden transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {tab === 'code' ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">验证码</label>
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <KeyRound size={16} />
                  </span>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="6 位验证码"
                    maxLength={6}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-hidden transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <button
                  type="button"
                  disabled={countdown > 0}
                  onClick={handleSendCode}
                  className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-medium text-blue-600 transition hover:bg-blue-100 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  {countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-700">登录密码</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-hidden transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : '立即登录'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* 底部协议与测试提示 */}
        <div className="mt-5 text-center text-xs text-gray-400">
          登录即代表同意 <span className="text-gray-600 hover:underline">用户服务协议</span> 与 <span className="text-gray-600 hover:underline">隐私政策</span>
        </div>
      </div>
    </div>
  )
}
