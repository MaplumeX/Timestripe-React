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