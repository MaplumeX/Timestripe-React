import { dbService } from './IndexedDBService'
import { Task, PinnedItem, FavoriteItem, Board, ActivityLog, Workspace, WorkspaceStats } from '../types'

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
    
    const id = await dbService.addTask(taskData)
    const task = await dbService.getTask(id) as Task
    
    // 记录活动日志
    await this.logActivity({
      type: 'task_created',
      entityType: task.parentId ? 'subtask' : 'task',
      entityId: task.id,
      title: task.title,
      description: task.description,
      workspaceId: task.workspaceId,  // 添加工作空间ID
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
          workspaceId: updatedTask.workspaceId,  // 添加工作空间ID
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
        workspaceId: task.workspaceId,  // 添加工作空间ID
        metadata: {
          parentTaskId: task.parentId
        }
      })
    }
  }

  // 层级管理方法
  async createSubTask(parentId: string, taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level'>): Promise<Task> {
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
      plannedDay: parentTask.plannedDay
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
      workspaceId: subTask.workspaceId,  // 添加工作空间ID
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

    if (newParentId) {
      const newParent = await dbService.getTask(newParentId)
      if (!newParent) {
        throw new Error('New parent task not found')
      }
      
      newLevel = newParent.level + 1
    }

    // 更新任务的父任务关系
    await dbService.updateTask(taskId, {
      parentId: newParentId,
      level: newLevel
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

  async getActivityLogsByWorkspace(workspaceId: string, limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    await this.init()
    return await dbService.getActivityLogsByWorkspace(workspaceId, limit, offset)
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

    await dbService.updateTask(taskId, updateData)
  }

  // Workspace operations
  async createWorkspace(workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<Workspace> {
    await this.init()
    
    const id = await dbService.addWorkspace(workspaceData)
    return await dbService.getWorkspace(id) as Workspace
  }

  async getWorkspaces(): Promise<Workspace[]> {
    await this.init()
    return await dbService.getAllWorkspaces()
  }

  async getWorkspaceById(id: string): Promise<Workspace | null> {
    await this.init()
    return await dbService.getWorkspace(id)
  }

  async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<void> {
    await this.init()
    const updateData = {
      ...updates,
      updatedAt: new Date()
    }
    await dbService.updateWorkspace(id, updateData)
  }

  async deleteWorkspace(id: string): Promise<void> {
    await this.init()
    
    // 检查是否只有一个工作空间，如果是则不允许删除
    const allWorkspaces = await this.getWorkspaces()
    if (allWorkspaces.length <= 1) {
      throw new Error('Cannot delete the only workspace. At least one workspace must exist.')
    }
    
    // 删除工作空间前需要处理关联的任务
    const tasks = await this.getTasksByWorkspace(id)
    if (tasks.length > 0) {
      throw new Error('Cannot delete workspace with tasks. Please move or delete tasks first.')
    }
    
    await dbService.deleteWorkspace(id)
  }

  async getTasksByWorkspace(workspaceId: string): Promise<Task[]> {
    await this.init()
    return await dbService.getTasksByWorkspace(workspaceId)
  }

  async getWorkspaceStats(workspaceId: string): Promise<WorkspaceStats> {
    await this.init()
    const tasks = await this.getTasksByWorkspace(workspaceId)
    
    const totalTasks = tasks.length
    const completedTasks = tasks.filter(task => task.completed).length
    const activeTasks = totalTasks - completedTasks
    
    // 找到最近的活动时间
    const lastActivity = tasks.reduce((latest, task) => {
      return task.updatedAt > latest ? task.updatedAt : latest
    }, new Date(0))
    
    return {
      id: workspaceId,
      totalTasks,
      completedTasks,
      activeTasks,
      lastActivity: lastActivity.getTime() === 0 ? new Date() : lastActivity
    }
  }

  async ensureDefaultWorkspace(): Promise<Workspace> {
    await this.init()
    const workspaces = await this.getWorkspaces()
    const defaultWorkspace = workspaces.find(w => w.isDefault)
    
    if (defaultWorkspace) {
      return defaultWorkspace
    }
    
    // 创建默认工作空间
    return await this.createWorkspace({
      name: '默认工作空间',
      description: '系统默认工作空间',
      isDefault: true
    })
  }

}

export const dataService = new DataService()