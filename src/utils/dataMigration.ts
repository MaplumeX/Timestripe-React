import { Task } from '../types'
import { createTaskTimeFields, TaskPrecision } from './taskTimeUtils'

export const migrateTaskToNewTimeFields = (task: Task): Task => {
  // 如果任务已经有新的时间字段，跳过迁移
  if (task.plannedYear !== undefined) {
    return task
  }

  // 根据horizon确定精度级别
  let precision: TaskPrecision
  switch (task.horizon) {
    case 'days':
      precision = 'day'
      break
    case 'weeks':
      precision = 'week'
      break
    case 'months':
      precision = 'month'
      break
    case 'years':
      precision = 'year'
      break
    default:
      precision = 'day' // 默认为日精度
  }

  // 使用createdAt作为参考日期来计算新的时间字段
  const referenceDate = new Date(task.createdAt)
  const timeFields = createTaskTimeFields(referenceDate, precision)

  return {
    ...task,
    ...timeFields
  }
}

// 工作空间迁移：为没有workspaceId的任务分配默认工作空间
export const migrateTaskToWorkspace = (task: Task, defaultWorkspaceId: string): Task => {
  // 如果任务已经有workspaceId，跳过迁移
  if (task.workspaceId) {
    return task
  }

  return {
    ...task,
    workspaceId: defaultWorkspaceId
  }
}

export const migrateAllTasksToWorkspace = (tasks: Task[], defaultWorkspaceId: string): Task[] => {
  return tasks.map(task => migrateTaskToWorkspace(task, defaultWorkspaceId))
}

export const migrateAllTasks = (tasks: Task[]): Task[] => {
  return tasks.map(migrateTaskToNewTimeFields)
}

export const needsMigration = (task: Task): boolean => {
  return task.plannedYear === undefined
}

export const needsWorkspaceMigration = (task: Task): boolean => {
  return !task.workspaceId
}