import React from 'react'
import {
  Trophy,
  Compass,
  Server,
  Layout,
  Smartphone,
  TabletSmartphone,
  Cpu,
  Wrench,
  Coffee,
  BookOpen,
  Code2,
} from 'lucide-react'
import type { CategoryItem } from '@/types/api'

interface CategoryNavProps {
  categories: CategoryItem[]
  selectedCategoryId?: string
  onSelectCategory: (categoryId?: string) => void
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  const getCategoryIcon = (name: string) => {
    switch (name) {
      case '后端':
        return <Server size={16} />
      case '前端':
        return <Layout size={16} />
      case 'Android':
        return <Smartphone size={16} />
      case 'iOS':
        return <TabletSmartphone size={16} />
      case '人工智能':
        return <Cpu size={16} />
      case '开发工具':
        return <Wrench size={16} />
      case '代码人生':
        return <Coffee size={16} />
      case '阅读':
        return <BookOpen size={16} />
      default:
        return <Code2 size={16} />
    }
  }

  return (
    <nav className="w-full rounded-xl border border-gray-100 bg-white p-2.5 shadow-2xs">
      <div className="space-y-1">
        {/* 排行榜 */}
        <button
          type="button"
          onClick={() => {
            // 排行榜默认先切回综合，保留扩展能力
            onSelectCategory(undefined)
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition cursor-pointer"
        >
          <Trophy size={17} className="text-amber-500" />
          <span>排行榜</span>
        </button>

        {/* 综合频道 */}
        <button
          type="button"
          onClick={() => onSelectCategory(undefined)}
          className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] transition cursor-pointer ${
            !selectedCategoryId
              ? 'bg-blue-50 text-blue-600 font-bold'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
          }`}
        >
          <Compass size={17} className={!selectedCategoryId ? 'text-blue-600' : 'text-gray-400'} />
          <span>综合</span>
        </button>

        {/* 技术分类频道列表 */}
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13.5px] transition cursor-pointer ${
                isSelected
                  ? 'bg-blue-50 text-blue-600 font-bold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
              }`}
            >
              <span className={isSelected ? 'text-blue-600' : 'text-gray-400'}>
                {getCategoryIcon(cat.name)}
              </span>
              <span>{cat.name}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
