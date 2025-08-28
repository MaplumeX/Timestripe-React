import { dbService } from './IndexedDBService'
import { Task, PinnedItem, FavoriteItem, Board, ActivityLog } from '../types'
import { generateTimeSegmentKey } from '../utils/timeSegmentUtils'

class DataService {
  private initialized = false

  async init(): Promise<void> {
    if (this.initialized) return
    await dbService.init()
    this.initialized = true
  }

  // Task operations
  async createTask(taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task> {
    await this.init()
    
    // 基于时间段计算sortOrder
    if (taskData.sortOrder === undefined || taskData.sortOrder === 0) {
      try {
        const timeSegmentKey = generateTimeSegmentKey(taskData as Task)
        const maxSortOrder = await dbService.getMaxSortOrderInTimeSegment(timeSegmentKey)
        taskData = { ...taskData, sortOrder: maxSortOrder + 1 }
      } catch (error) {
        console.warn('Error calculating sortOrder for new task:', error)
        taskData = { ...taskData, sortOrder: 0 }
      }
    }
    
    const id = await dbService.addTask(taskData)
    const task = await dbService.getTask(id) as Task
    
    // 记录活动日志
    await this.logActivity({
      type: 'task_created',
      entityType: task.parentId ? 'subtask' : 'task',
      entityId: task.id,
      title: task.title,
      description: task.description,
      metadata: {
        parentTaskId: task.parentId
      }
    })
    
    return task
  }

  async getTasks(): Promise<Task[]> {
    await this.init()
    return await dbService.getAllTasks()
  }

  async getTaskById(id: string): Promise<Task | null> {
    await this.init()
    return await dbService.getTask(id)
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<void> {
    await this.init()
    
    // 获取更新前的任务状态
    const oldTask = await dbService.getTask(id)
    
    await dbService.updateTask(id, updates)
    
    // 获取更新后的任务状态
    const updatedTask = await dbService.getTask(id)
    
    if (oldTask && updatedTask) {
      let shouldLogActivity = false
      let activityType: ActivityLog['type'] = 'task_updated'
      
      // 检查是否有重要字段需要记录活动
      const importantFields = ['title', 'description', 'completed']
      const hasImportantChanges = importantFields.some(field => 
        updates[field as keyof Task] !== undefined && 
        updates[field as keyof Task] !== oldTask[field as keyof Task]
      )
      
      if (hasImportantChanges) {
        shouldLogActivity = true
        
        // 如果是完成状态变化，使用对应的类型
        if (updates.completed !== undefined && oldTask.completed !== updates.completed) {
          activityType = updates.completed ? 'task_completed' : 'task_updated'
        }
      }
      
      if (shouldLogActivity) {
        await this.logActivity({
          type: activityType,
          entityType: updatedTask.parentId ? 'subtask' : 'task',
          entityId: updatedTask.id,
          title: updatedTask.title,
          description: updatedTask.description,
          metadata: {
            parentTaskId: updatedTask.parentId
          }
        })
      }
    }
  }

  async deleteTask(id: string): Promise<void> {
    await this.init()
    
    // �除前获取任务信息用于记录
    const task = await dbService.getTask(id)
    
    await dbService.deleteTask(id)
    
    // 记录删除活动
    if (task) {
      await this.logActivity({
        type: 'task_deleted',
        entityType: task.parentId ? 'subtask' : 'task',
        entityId: task.id,
        title: task.title,
        description: task.description,
        metadata: {
          parentTaskId: task.parentId
        }
      })
    }
  }

  // 层级管理方法
  async createSubTask(parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'sortOrder'>): Promise<Task> {
    await this.init()
    
    // 获取父任务以确定子任务的层级和排序
    const parentTask = await dbService.getTask(parentId)
    if (!parentTask) {
      throw new Error('Parent task not found')
    }

    const subTaskData = {
      ...taskData,
      parentId,
      level: parentTask.level + 1,
      childrenIds: [],
      horizon: parentTask.horizon, // 子任务继承父任务的时间地平线
      // 继承父任务的时间字段
      plannedYear: parentTask.plannedYear,
      plannedMonth: parentTask.plannedMonth,
      plannedWeek: parentTask.plannedWeek,
      plannedDay: parentTask.plannedDay,
      sortOrder: 0 // 临时设置，下面会重新计算
    }

    // 基于时间段计算sortOrder（子任务也按时间段排序，而不是按层级）
    try {
      const timeSegmentKey = generateTimeSegmentKey(subTaskData as unknown as Task)
      const maxSortOrder = await dbService.getMaxSortOrderInTimeSegment(timeSegmentKey)
      subTaskData.sortOrder = maxSortOrder + 1
    } catch (error) {
      console.warn('Error calculating sortOrder for subtask:', error)
      subTaskData.sortOrder = 0
    }

    const id = await dbService.addTask(subTaskData)
    const subTask = await dbService.getTask(id) as Task
    
    // 记录子任务创建活动日志
    await this.logActivity({
      type: 'task_created',
      entityType: 'subtask',
      entityId: subTask.id,
      title: subTask.title,
      description: subTask.description,
      metadata: {
        parentTaskId: parentId
      }
    })
    
    return subTask
  }

  async getChildTasks(parentId: string): Promise<Task[]> {
    await this.init()
    return await dbService.getChildTasks(parentId)
  }

  async getRootTasks(): Promise<Task[]> {
    await this.init()
    return await dbService.getRootTasks()
  }

  // 获取任务及其所有子任务（递归）
  async getTaskWithChildren(taskId: string): Promise<Task[]> {
    await this.init()
    const result: Task[] = []
    
    const task = await dbService.getTask(taskId)
    if (!task) return result
    
    result.push(task)
    
    // 递归获取子任务
    const children = await dbService.getChildTasks(taskId)
    for (const child of children) {
      const childWithSubtasks = await this.getTaskWithChildren(child.id)
      result.push(...childWithSubtasks)
    }
    
    return result
  }

  // 移动任务层级
  async moveTaskToParent(taskId: string, newParentId?: string): Promise<void> {
    await this.init()
    
    const task = await dbService.getTask(taskId)
    if (!task) {
      throw new Error('Task not found')
    }

    let newLevel = 0
    let newSortOrder = 0

    if (newParentId) {
      const newParent = await dbService.getTask(newParentId)
      if (!newParent) {
        throw new Error('New parent task not found')
      }
      
      // 获取新父任务的子任务数量
      const newSiblings = await dbService.getChildTasks(newParentId)
      newLevel = newParent.level + 1
      newSortOrder = newSiblings.length
    } else {
      // 移动到根级别
      const rootTasks = await dbService.getRootTasks()
      newSortOrder = rootTasks.length
    }

    // 更新任务的父任务关系
    await dbService.updateTask(taskId, {
      parentId: newParentId,
      level: newLevel,
      sortOrder: newSortOrder
    })
  }

  // Curation operations
  async getPinnedItems(): Promise<PinnedItem[]> {
    await this.init()
    return [] // Placeholder until IndexedDBService is updated
  }

  async createPinnedItem(itemData: Omit<PinnedItem, 'id' | 'createdAt' | 'pinnedAt'>): Promise<PinnedItem> {
    await this.init()
    // Placeholder implementation
    const newItem: PinnedItem = {
      ...itemData,
      id: Date.now().toString(),
      createdAt: new Date(),
      pinnedAt: new Date()
    }
    return newItem
  }

  async deletePinnedItem(_id: string): Promise<void> {
    await this.init()
    // Placeholder implementation
  }

  async getFavoriteItems(): Promise<FavoriteItem[]> {
    await this.init()
    return [] // Placeholder until IndexedDBService is updated
  }

  async createFavoriteItem(itemData: Omit<FavoriteItem, 'id' | 'createdAt' | 'favoritedAt'>): Promise<FavoriteItem> {
    await this.init()
    // Placeholder implementation
    const newItem: FavoriteItem = {
      ...itemData,
      id: Date.now().toString(),
      createdAt: new Date(),
      favoritedAt: new Date()
    }
    return newItem
  }

  async deleteFavoriteItem(_id: string): Promise<void> {
    await this.init()
    // Placeholder implementation
  }

  async getBoards(): Promise<Board[]> {
    await this.init()
    return [] // Placeholder until IndexedDBService is updated
  }

  async createBoard(boardData: Omit<Board, 'id' | 'createdAt' | 'updatedAt'>): Promise<Board> {
    await this.init()
    // Placeholder implementation
    const newBoard: Board = {
      ...boardData,
      id: Date.now().toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    }
    return newBoard
  }

  async updateBoard(_id: string, _updates: Partial<Board>): Promise<void> {
    await this.init()
    // Placeholder implementation
  }

  async deleteBoard(_id: string): Promise<void> {
    await this.init()
    // Placeholder implementation
  }

  // Activity Log operations
  async logActivity(activityData: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
    await this.init()
    const activity: ActivityLog = {
      ...activityData,
      id: Date.now().toString(),
      timestamp: new Date()
    }
    await dbService.addActivityLog(activity)
  }

  async getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    await this.init()
    return await dbService.getActivityLogs(limit, offset)
  }

  async getActivityLogsByType(type: ActivityLog['type'], limit: number = 50): Promise<ActivityLog[]> {
    await this.init()
    return await dbService.getActivityLogsByType(type, limit)
  }

  async getActivityLogsByDateRange(startDate: Date, endDate: Date): Promise<ActivityLog[]> {
    await this.init()
    return await dbService.getActivityLogsByDateRange(startDate, endDate)
  }

  // Utility methods
  async getTasksForDate(_date: Date): Promise<Task[]> {
    // 由于移除了dueDate，返回空数组
    // 将来可以根据其他标准（如创建日期）来筛选任务
    return []
  }

  // 时间段管理方法
  /**
   * 获取指定时间段内的任务
   */
  async getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]> {
    await this.init()
    return await dbService.getTasksInTimeSegment(timeSegmentKey)
  }

  /**
   * 重新排序指定时间段内的任务
   */
  async reorderTasksInTimeSegment(timeSegmentKey: string, taskIds: string[]): Promise<void> {
    await this.init()
    await dbService.reorderTasksInTimeSegment(timeSegmentKey, taskIds)
  }

  /**
   * 将任务移动到新的时间段
   */
  async moveTaskToTimeSegment(taskId: string, newTimeSegmentKey: string): Promise<void> {
    await this.init()
    
    const task = await dbService.getTask(taskId)
    if (!task) {
      throw new Error('Task not found')
    }

    // 解析新时间段的时间信息
    const [horizon, timeValue] = newTimeSegmentKey.split(':')
    
    let updateData: Partial<Task> = { horizon: horizon as Task['horizon'] }
    
    switch (horizon) {
      case 'days':
      case 'hours': {
        const newDate = new Date(timeValue)
        updateData.plannedDay = newDate
        updateData.plannedYear = newDate.getFullYear()
        updateData.plannedMonth = newDate.getMonth() + 1
        break
      }
      case 'weeks': {
        const [yearStr, weekStr] = timeValue.split('-W')
        updateData.plannedYear = parseInt(yearStr)
        updateData.plannedWeek = parseInt(weekStr)
        // 清除日和月信息
        updateData.plannedDay = undefined
        updateData.plannedMonth = undefined
        break
      }
      case 'months': {
        const [yearStr, monthStr] = timeValue.split('-')
        updateData.plannedYear = parseInt(yearStr)
        updateData.plannedMonth = parseInt(monthStr)
        // 清除日和周信息
        updateData.plannedDay = undefined
        updateData.plannedWeek = undefined
        break
      }
      case 'years': {
        updateData.plannedYear = parseInt(timeValue)
        // 清除其他时间信息
        updateData.plannedDay = undefined
        updateData.plannedMonth = undefined
        updateData.plannedWeek = undefined
        break
      }
    }

    // 计算新时间段内的sortOrder
    const maxSortOrder = await dbService.getMaxSortOrderInTimeSegment(newTimeSegmentKey)
    updateData.sortOrder = maxSortOrder + 1

    await dbService.updateTask(taskId, updateData)
  }

}

export const dataService = new DataService()