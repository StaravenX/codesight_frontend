<div align="center">

# 码境 · CodeSight

![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-06B6D4?logo=tailwindcss&logoColor=white) ![Zustand](https://img.shields.io/badge/Zustand-5.x-443e38?logo=react&logoColor=white) ![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)

</div>

码境（CodeSight）技术社区的 Web 前端实现，提供文章信息流浏览、Markdown 内容创作、AI 伴读/流式问答、全文检索及用户主页等交互功能。

> 后端仓库：[StaravenX/codesight_backend](https://github.com/StaravenX/codesight_backend)

---

## 技术栈

- **框架与构建**：React 19 + TypeScript + Vite
- **样式**：Tailwind CSS v4
- **路由与状态**：React Router DOM + Zustand
- **内容渲染**：React Markdown + Highlight.js
- **网络与流式通信**：Axios + `@microsoft/fetch-event-source` (SSE)
- **图标**：Lucide React

---

## 快速开始

### 1. 环境准备

- Node.js >= 18
- pnpm (推荐)

### 2. 安装依赖

```bash
pnpm install
```

### 3. 本地开发

启动前请确保后端服务（默认 `http://127.0.0.1:8080`）已运行。

```bash
pnpm dev
```

本地服务启动后访问 `http://localhost:5173`。Vite 会将 `/api` 请求代理至本地后端服务。

### 4. 项目构建与代码检查

```bash
# 代码检查
pnpm lint

# 生产构建
pnpm build

# 预览构建产物
pnpm preview
```

---

## 目录结构

```text
src/
├── api/          # 接口请求封装（文章、用户、AI 等）
├── assets/       # 静态资源
├── components/   # 公共组件（Navbar、登录弹窗、Markdown 渲染等）
├── pages/        # 页面视图（首页、详情页、编辑器、搜索、个人主页）
├── store/        # 全局状态管理（认证状态、用户缓存）
├── types/        # TypeScript 类型定义
└── utils/        # 工具函数
```

## 开源协议

[Apache License 2.0](LICENSE)