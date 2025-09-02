import { SortType, SortDirection } from './taskSorting'

/**
 * 排序预览文本常量
 * 用于在排序菜单中显示排序效果预览
 */
export const SORT_PREVIEW_TEXTS: Record<SortType, { asc: string; desc: string }> = {
  createdAt: { 
    asc: '最早创建 → 最新创建', 
    desc: '最新创建 → 最早创建' 
  },
  updatedAt: { 
    asc: '最早修改 → 最新修改', 
    desc: '最新修改 → 最早修改' 
  },
  alphabetical: { 
    asc: 'A → Z', 
    desc: 'Z → A' 
  },
  backgroundColor: { 
    asc: '浅色 → 深色', 
    desc: '深色 → 浅色' 
  },
  custom: { 
    asc: '手动拖拽排序', 
    desc: '手动拖拽排序' 
  }
}

/**
 * 获取排序预览文本的工具函数
 */
export function getSortPreviewText(sortType: SortType, direction: SortDirection): string {
  return SORT_PREVIEW_TEXTS[sortType][direction]
}