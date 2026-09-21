import { client } from './client'
import type { CategoryItem, TagItem } from '@/types/api'

export const categoryApi = {
  listCategories: () =>
    client.get<CategoryItem[]>('/v1/categories') as unknown as Promise<CategoryItem[]>,

  listTagsByCategoryId: (categoryId: string | number) =>
    client.get<TagItem[]>(`/v1/categories/${categoryId}/tags`) as unknown as Promise<TagItem[]>,
}
