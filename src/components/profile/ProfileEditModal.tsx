import React, { useState, useEffect, useRef } from 'react'
import { X, Upload, User, Shield, Check, AlertCircle, Loader2, Phone, Mail } from 'lucide-react'
import { profileApi } from '@/api/profile'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/store/authStore'
import type { UserProfile } from '@/types/api'

interface ProfileEditModalProps {
  isOpen: boolean
  onClose: () => void
  initialProfile: UserProfile
  onProfileUpdated: (updated: UserProfile) => void
}

const JOB_DIRECTIONS = [
  '前端开发',
  '后端开发',
  '移动端开发',
  '全栈开发',
  '人工智能',
  '运维架构',
  '测试开发',
  '其他',
]

// 兴趣标签候选池（共 22 个指定技术领域）
const INTEREST_TAG_POOL = [
  '开发工具', '云计算', '前沿技术', '应用软件', 'AIGC',
  '软件设计与数据结构和算法', '专业成长', '服务端', '操作系统',
  '媒体', '网络与信息安全', '社交网络与平台', '移动开发',
  '人工智能', '数据库', '区块链', '硬件', '编程语言', '游戏',
  '运维与研发效能', '前端', '大数据',
]

// 解析兴趣标签 JSON
const parseInterestedDomains = (raw?: string): string[] => {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return raw.split(',').map((s) => s.trim()).filter(Boolean)
  }
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onProfileUpdated,
}) => {
  const { updateProfile } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile')

  // 基本资料表单
  const [formData, setFormData] = useState({
    nickname: '',
    avatar: '',
    jobDirection: '',
    jobTitle: '',
    company: '',
    workDate: '',
    homePage: '',
    bio: '',
  })

  // 兴趣标签状态
  const [selectedDomains, setSelectedDomains] = useState<string[]>([])

  // 密码重置通道选择：手机或邮箱
  const hasPhone = Boolean(initialProfile.phone)
  const hasEmail = Boolean(initialProfile.email)
  const [verifyChannel, setVerifyChannel] = useState<'phone' | 'email'>('phone')

  const currentIdentifier = verifyChannel === 'phone'
    ? (initialProfile.phone || initialProfile.email || '')
    : (initialProfile.email || initialProfile.phone || '')

  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [sendingCode, setSendingCode] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)

  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (initialProfile) {
      setFormData({
        nickname: initialProfile.nickname || '',
        avatar: initialProfile.avatar || '',
        jobDirection: initialProfile.jobDirection || '',
        jobTitle: initialProfile.jobTitle || '',
        company: initialProfile.company || '',
        workDate: initialProfile.workDate || '',
        homePage: initialProfile.homePage || '',
        bio: initialProfile.bio || '',
      })
      setSelectedDomains(parseInterestedDomains(initialProfile.interestedDomains))
      if (initialProfile.phone) {
        setVerifyChannel('phone')
      } else if (initialProfile.email) {
        setVerifyChannel('email')
      }
    }
  }, [initialProfile, isOpen])

  if (!isOpen) return null

  // 处理头像上传
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 前置校验文件大小（2MB 限制）
    const MAX_SIZE = 2 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      setProfileMsg({ type: 'error', text: '头像图片大小不能超过 2MB，请重新选择' })
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setUploadingAvatar(true)
    setProfileMsg(null)
    try {
      // 提取文件扩展名并规范化文件名，避免中文和空格破坏对象存储 URL
      const ext = (file.name.substring(file.name.lastIndexOf('.') + 1) || 'png').toLowerCase()
      const safeFile = new File([file], `avatar_${Date.now()}.${ext}`, { type: file.type })

      const res = await profileApi.uploadAvatar(safeFile)
      const newAvatarUrl = res.avatar || URL.createObjectURL(file)
      setFormData((prev) => ({ ...prev, avatar: newAvatarUrl }))
      updateProfile(res)
      onProfileUpdated(res)
      setProfileMsg({ type: 'success', text: '头像上传并保存成功' })
    } catch (err: any) {
      const errorText = err.message === 'Network Error'
        ? '上传失败，文件超出服务端限制或网络异常'
        : (err.message || '头像上传失败')
      setProfileMsg({ type: 'error', text: errorText })
    } finally {
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // 保存资料更新
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nickname.trim()) {
      setProfileMsg({ type: 'error', text: '请输入用户名' })
      return
    }
    if (!formData.workDate.trim()) {
      setProfileMsg({ type: 'error', text: '请选择开始工作年月' })
      return
    }
    if (!formData.jobDirection.trim()) {
      setProfileMsg({ type: 'error', text: '请选择职业方向' })
      return
    }

    setSavingProfile(true)
    setProfileMsg(null)
    try {
      const res = await profileApi.patchProfile({
        nickname: formData.nickname.trim(),
        jobDirection: formData.jobDirection.trim() || undefined,
        jobTitle: formData.jobTitle.trim() || undefined,
        company: formData.company.trim() || undefined,
        workDate: formData.workDate.trim() || undefined,
        homePage: formData.homePage.trim() || undefined,
        bio: formData.bio.trim() || undefined,
        interestedDomains: JSON.stringify(selectedDomains),
      })
      updateProfile(res)
      onProfileUpdated(res)
      // 保存成功后自动关闭修改界面
      onClose()
    } catch (err: any) {
      setProfileMsg({ type: 'error', text: err.message || '保存资料失败' })
    } finally {
      setSavingProfile(false)
    }
  }

  // 发送重置验证码
  const handleSendCode = async () => {
    if (!currentIdentifier) {
      setPasswordMsg({ type: 'error', text: '未检测到可用验证凭据，无法发送验证码' })
      return
    }
    setSendingCode(true)
    setPasswordMsg(null)
    try {
      await authApi.sendCode(currentIdentifier, 'reset_password')
      setPasswordMsg({ type: 'success', text: `验证码已发送至 ${currentIdentifier}` })
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message || '验证码发送失败' })
    } finally {
      setSendingCode(false)
    }
  }

  // 提交重置密码
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)

    if (!currentIdentifier) {
      setPasswordMsg({ type: 'error', text: '未检测到可用验证凭据' })
      return
    }
    if (!resetCode.trim()) {
      setPasswordMsg({ type: 'error', text: '请输入验证码' })
      return
    }
    if (!newPassword) {
      setPasswordMsg({ type: 'error', text: '新密码不能为空' })
      return
    }
    if (newPassword.length < 6 || newPassword.length > 32) {
      setPasswordMsg({ type: 'error', text: '新密码长度需在 6-32 位之间' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: '两次输入的新密码不一致' })
      return
    }

    setResettingPassword(true)
    try {
      await authApi.resetPassword(currentIdentifier, resetCode.trim(), newPassword)
      setPasswordMsg({ type: 'success', text: '密码重置成功，请妥善保管新密码' })
      setResetCode('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordMsg({ type: 'error', text: err.message || '密码重置失败' })
    } finally {
      setResettingPassword(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="flex h-[92vh] max-h-[740px] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-bold text-gray-900">个人中心设置</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab 导航 */}
        <div className="flex border-b border-gray-100 px-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-1.5 py-3 border-b-2 -mb-px transition ${
              activeTab === 'profile'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <User size={14} /> 基本资料
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-1.5 py-3 ml-6 border-b-2 -mb-px transition ${
              activeTab === 'security'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Shield size={14} /> 账号与安全
          </button>
        </div>

        {/* 内容区域 */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'profile' ? (
            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              {profileMsg && (
                <div
                  className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                    profileMsg.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  {profileMsg.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                  <span>{profileMsg.text}</span>
                </div>
              )}

              {/* 头像上传行 */}
              <div className="flex items-center gap-5 pb-2">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-xl font-bold text-white shadow-sm border border-gray-100">
                  <span>{formData.nickname?.slice(0, 1).toUpperCase() || '极'}</span>
                  {formData.avatar && (
                    <img
                      src={formData.avatar}
                      alt="Avatar"
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  )}
                  {uploadingAvatar && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                      <Loader2 size={16} className="animate-spin" />
                    </div>
                  )}
                </div>

                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                  >
                    <Upload size={13} /> 更换头像
                  </button>
                  <p className="mt-1 text-[11px] text-gray-400">支持 JPG、PNG 格式，图片大小建议不超过 2MB</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* * 用户名 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    <span className="text-red-500 mr-0.5">*</span> 用户名
                  </label>
                  <input
                    type="text"
                    value={formData.nickname}
                    onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                    maxLength={64}
                    required
                    placeholder="输入用户名"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {/* * 开始工作 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    <span className="text-red-500 mr-0.5">*</span> 开始工作
                  </label>
                  <input
                    type="month"
                    required
                    value={formData.workDate}
                    onChange={(e) => setFormData({ ...formData, workDate: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* * 职业方向 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    <span className="text-red-500 mr-0.5">*</span> 职业方向
                  </label>
                  <select
                    required
                    value={formData.jobDirection}
                    onChange={(e) => setFormData({ ...formData, jobDirection: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">请选择职业方向</option>
                    {JOB_DIRECTIONS.map((dir) => (
                      <option key={dir} value={dir}>
                        {dir}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 职位 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">职位</label>
                  <input
                    type="text"
                    value={formData.jobTitle}
                    onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                    maxLength={50}
                    placeholder="例如：高级架构师"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* 公司 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">公司</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    maxLength={50}
                    placeholder="输入就职企业或组织"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {/* 个人主页 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">个人主页</label>
                  <input
                    type="url"
                    value={formData.homePage}
                    onChange={(e) => setFormData({ ...formData, homePage: e.target.value })}
                    maxLength={100}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* 个人介绍 */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-medium text-gray-700">个人介绍</label>
                  <span className="text-[11px] text-gray-400">{formData.bio.length}/100</span>
                </div>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value.slice(0, 100) })}
                  rows={2}
                  placeholder="一句话介绍自己，让更多同行认识你"
                  className="w-full rounded-lg border border-gray-200 p-2.5 text-xs leading-relaxed focus:border-blue-600 focus:outline-none resize-none"
                />
              </div>

              {/* 图二：兴趣标签管理 */}
              <div className="border-t border-gray-100 pt-4 space-y-3">
                <h3 className="text-xs font-bold text-gray-800">兴趣标签管理</h3>

                {/* 已选标签栏 */}
                <div className="flex items-start gap-3">
                  <span className="shrink-0 pt-1 font-medium text-gray-700">
                    <span className="text-red-500 mr-0.5">*</span> 兴趣标签
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 min-h-[30px] flex-1">
                    {selectedDomains.length === 0 ? (
                      <span className="text-gray-400 py-1">请从下方选择您感兴趣的技术领域</span>
                    ) : (
                      selectedDomains.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded bg-gray-100 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-200 transition cursor-pointer"
                          onClick={() => setSelectedDomains((prev) => prev.filter((t) => t !== tag))}
                          title="点击移除标签"
                        >
                          {tag}
                          <X size={11} className="text-gray-400 hover:text-gray-600" />
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* 下方灰底标签池卡片 */}
                <div className="rounded-xl bg-gray-50/90 border border-gray-100 p-3.5">
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_TAG_POOL.map((tag) => {
                      const isSelected = selectedDomains.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setSelectedDomains((prev) =>
                              isSelected ? prev.filter((t) => t !== tag) : [...prev, tag]
                            )
                          }
                          className={`rounded px-2.5 py-1 text-xs font-normal transition cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 text-blue-600 border border-blue-200'
                              : 'bg-gray-100/90 text-gray-600 hover:bg-gray-200/80 border border-transparent'
                          }`}
                        >
                          {tag}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                >
                  {savingProfile && <Loader2 size={13} className="animate-spin" />}
                  <span>保存基本资料</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6 text-xs">
              {/* 账号绑定信息 */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 space-y-3">
                <h3 className="font-bold text-gray-800">已绑定凭据</h3>
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="text-gray-500">绑定手机</span>
                  <span className="font-medium text-gray-800">{initialProfile.phone || '未绑定'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">绑定邮箱</span>
                  <span className="font-medium text-gray-800">{initialProfile.email || '未绑定'}</span>
                </div>
              </div>

              {/* 重置密码表单 */}
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-800">重置登录密码</h3>
                  <span className="text-[11px] text-gray-400">将向所选安全凭据发送一次性验证码</span>
                </div>

                {passwordMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                      passwordMsg.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-600'
                    }`}
                  >
                    {passwordMsg.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                    <span>{passwordMsg.text}</span>
                  </div>
                )}

                {/* 验证码接收目标切换与发送按钮 */}
                <div>
                  <label className="mb-1.5 block font-medium text-gray-700">发送验证码至</label>
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    {hasPhone && (
                      <label
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-xs transition ${
                          verifyChannel === 'phone'
                            ? 'border-blue-500 bg-blue-50/60 text-blue-700 font-semibold'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="verifyChannel"
                          value="phone"
                          checked={verifyChannel === 'phone'}
                          onChange={() => setVerifyChannel('phone')}
                          className="text-blue-600"
                        />
                        <Phone size={13} />
                        <span>手机号 ({initialProfile.phone})</span>
                      </label>
                    )}
                    {hasEmail && (
                      <label
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-xs transition ${
                          verifyChannel === 'email'
                            ? 'border-blue-500 bg-blue-50/60 text-blue-700 font-semibold'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="verifyChannel"
                          value="email"
                          checked={verifyChannel === 'email'}
                          onChange={() => setVerifyChannel('email')}
                          className="text-blue-600"
                        />
                        <Mail size={13} />
                        <span>电子邮箱 ({initialProfile.email})</span>
                      </label>
                    )}
                    {!hasPhone && !hasEmail && (
                      <span className="text-gray-400">未绑定任何手机或邮箱凭据</span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      disabled
                      value={currentIdentifier || '未绑定可用凭据'}
                      className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600"
                    />
                    <button
                      type="button"
                      onClick={handleSendCode}
                      disabled={!currentIdentifier || sendingCode || countdown > 0}
                      className="shrink-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition cursor-pointer"
                    >
                      {sendingCode ? (
                        <span className="flex items-center gap-1">
                          <Loader2 size={12} className="animate-spin" /> 发送中
                        </span>
                      ) : countdown > 0 ? (
                        `${countdown}s 后重新获取`
                      ) : (
                        '获取验证码'
                      )}
                    </button>
                  </div>
                </div>

                {/* 验证码输入 */}
                <div>
                  <label className="mb-1 block font-medium text-gray-700">验证码 *</label>
                  <input
                    type="text"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    required
                    placeholder="输入收到的 6 位验证码"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">新密码 *</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    maxLength={32}
                    placeholder="6-32位字符，需包含字母和数字"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">确认新密码 *</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    maxLength={32}
                    placeholder="再次输入新密码"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                  >
                    {resettingPassword && <Loader2 size={13} className="animate-spin" />}
                    <span>确认重置密码</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
