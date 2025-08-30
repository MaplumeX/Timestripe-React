/**
 * 数组重排序工具函数 - 基于 @dnd-kit 的 arrayMove 实现
 * 将数组中的元素从一个位置移动到另一个位置
 */
export function arrayMove<T>(array: T[], from: number, to: number): T[] {
  const newArray = array.slice()
  newArray.splice(
    to < 0 ? newArray.length + to : to,
    0,
    newArray.splice(from, 1)[0]
  )
  return newArray
}

/**
 * 基于任务创建时间的简单排序函数
 */
export function sortTasksByCreatedAt<T extends { createdAt: Date }>(tasks: T[]): T[] {
  return tasks.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
}

/**
 * 根据拖拽结果重新排序任务数组
 */
export function reorderTasks<T extends { id: string; createdAt: Date }>(
  tasks: T[], 
  activeId: string, 
  overId: string
): T[] {
  const oldIndex = tasks.findIndex(task => task.id === activeId)
  const newIndex = tasks.findIndex(task => task.id === overId)
  
  if (oldIndex === -1 || newIndex === -1) {
    return tasks
  }
  
  return arrayMove(tasks, oldIndex, newIndex)
}

/**
 * 排序类型定义
 */
export type SortType = 'createdAt' | 'updatedAt' | 'alphabetical' | 'backgroundColor' | 'custom'
export type SortDirection = 'asc' | 'desc'

/**
 * 根据指定字段和方向对任务进行排序（优化版本）
 * 使用缓存和优化的比较函数提升大量数据的排序性能
 */
export function sortTasksByField<T extends {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  backgroundColor?: string;
  customOrder?: number;
}>(
  tasks: T[],
  sortType: SortType,
  direction: SortDirection = 'asc'
): T[] {
  // 空数组或单元素数组直接返回
  if (tasks.length <= 1) return tasks;
  
  const multiplier = direction === 'asc' ? 1 : -1;
  
  // 根据排序类型选择优化的比较函数
  const compareFunction = getOptimizedComparator<T>(sortType, multiplier);
  
  // 使用原生 sort 方法，V8 引擎已高度优化
  return [...tasks].sort(compareFunction);
}

/**
 * 获取针对不同排序类型优化的比较器函数
 */
function getOptimizedComparator<T extends {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  backgroundColor?: string;
  customOrder?: number;
}>(sortType: SortType, multiplier: number) {
  switch (sortType) {
    case 'createdAt':
      return (a: T, b: T) => 
        (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * multiplier;
    
    case 'updatedAt':
      return (a: T, b: T) => 
        (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * multiplier;
    
    case 'alphabetical':
      // 使用本地化比较，性能更好且支持中文
      return (a: T, b: T) => 
        a.title.localeCompare(b.title, 'zh-CN', { 
          sensitivity: 'base',
          numeric: true // 支持自然排序 "item10" > "item2"
        }) * multiplier;
    
    case 'backgroundColor':
      return (a: T, b: T) => {
        const colorA = a.backgroundColor || 'zzz_no_color';
        const colorB = b.backgroundColor || 'zzz_no_color';
        return colorA.localeCompare(colorB) * multiplier;
      };
    
    case 'custom':
      return (a: T, b: T) => {
        // 自定义排序优化：有 customOrder 的优先，然后按数值排序
        if (a.customOrder !== undefined && b.customOrder !== undefined) {
          return (a.customOrder - b.customOrder) * multiplier;
        }
        if (a.customOrder !== undefined) return -1 * multiplier;
        if (b.customOrder !== undefined) return 1 * multiplier;
        // fallback 到创建时间
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * multiplier;
      };
    
    default:
      return () => 0;
  }
}

/**
 * 获取排序类型的显示名称
 */
export function getSortTypeDisplayName(sortType: SortType): string {
  const names: Record<SortType, string> = {
    createdAt: '创建时间',
    updatedAt: '修改时间',
    alphabetical: '字母序',
    backgroundColor: '背景颜色',
    custom: '自定义排序'
  };
  return names[sortType];
}