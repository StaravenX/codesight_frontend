/**
 * 全局统一接口响应结构
 */
export interface Result<T = unknown> {
  code: string
  message: string
  data: T
}

/**
 * 令牌数据结构
 */
export interface TokenInfo {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
}

/**
 * 用户基础资料
 */
export interface UserProfile {
  id: string
  nickname: string
  avatar: string
  bio?: string
  csId: string
  jobDirection?: string
  jobTitle?: string
  company?: string
  workDate?: string
  homePage?: string
  phone?: string
  email?: string
  interestedDomains?: string
  createdTime?: string
}

/**
 * 认证响应
 */
export interface AuthResponse {
  user: UserProfile
  token: TokenInfo
}

/**
 * 创作者公开名片
 */
export interface AuthorCard {
  id: string
  authorId?: string
  nickname: string
  avatar: string
  jobTitle?: string
  company?: string
  bio?: string
  viewCount: number
  viewsReceived?: number
  likeCount: number
  likesReceived?: number
  followerCount: number
  followingCount?: number
  articleCount?: number
  isFollowed?: boolean
  isFollowing?: boolean
}

/**
 * 分类频道项
 */
export interface CategoryItem {
  id: string
  name: string
  slug?: string
  code?: string
  iconUrl?: string
  sortOrder: number
}

/**
 * 二级技术标签
 */
export interface TagItem {
  id: string
  name: string
  code: string
  categoryId: string
  articleCount?: number
}

/**
 * 文章信息流卡片
 */
export interface ArticleFeedItem {
  id: string
  title: string
  summary: string
  coverUrl?: string
  authorId: string
  authorName: string
  categoryId: string
  tags?: TagItem[]
  publishTime: string
  viewCount: number
  likeCount: number
  commentCount: number
  collectCount: number
  isLiked?: boolean
  isTop?: boolean
  visible?: 'public' | 'private' | string
  status?: 'draft' | 'published' | 'offline' | 'deleted' | string
  updatedTime?: string
}

/**
 * 信息流分页响应
 */
export interface ArticleFeedPage {
  items: ArticleFeedItem[]
  nextCursor?: string
  hasMore: boolean
}

/**
 * 目录树节点
 */
export interface TocItem {
  id: string
  title: string
  level: number
  children?: TocItem[]
}

/**
 * 文章详情全量数据
 */
export interface ArticleDetail {
  id: string
  title: string
  summary: string
  coverUrl?: string
  contentMd: string
  wordCount: number
  readTimeMinutes: number
  toc: TocItem[]
  categoryId: string
  categoryName: string
  tags: TagItem[]
  authorId: string
  publishTime: string
  updatedTime: string
  viewCount: number
  likeCount: number
  commentCount: number
  favoriteCount: number
  isLiked: boolean
  isFavorited: boolean
}

/**
 * 搜索响应
 */
export interface SearchItem {
  id: string
  title: string
  summary: string
  coverUrl?: string
  authorId: string
  authorName: string
  highlightTitle?: string
  highlightSummary?: string
  tags?: string[]
  publishTime: string
  viewCount: number
  likeCount: number
  score?: number
}

export interface SearchResponse {
  items: SearchItem[]
  total: number
  nextCursor?: string
  hasMore: boolean
}

/**
 * AI 对话多轮消息
 */
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

/**
 * AI 伴读请求体
 */
export interface AiChatPayload {
  articleId: string | number
  question: string
  chatHistory?: ChatMessage[]
  articleContext?: {
    title?: string
    summary?: string
    tags?: string[]
    content?: string
  }
}

/**
 * 追问建议项
 */
export interface SuggestQuestionsResponse {
  queries: Array<{ value: string }>
}

/**
 * OSS 预签名直传响应
 */
export interface StoragePresignResponse {
  objectKey: string
  putUrl: string
  headers: Record<string, string>
  expiresSeconds: number
}

/**
 * 关注/粉丝人脉列表用户项
 */
export interface FollowUserItem {
  userId: string
  nickname: string
  avatar: string
  followerCount: number
  followingCount: number
  followedByMe: boolean
}

/**
 * 社交关系游标分页响应
 */
export interface RelationCursorPage<T> {
  items: T[]
  nextCursor?: string
  hasMore: boolean
}
