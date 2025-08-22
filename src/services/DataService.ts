import { dbService } from './IndexedDBService'
import { Task, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal, PinnedItem, FavoriteItem, Board, ActivityLog } from '../types'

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
      const importantFields = ['title', 'description', 'completed', 'dueDate', 'tags']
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

    // 获取同级子任务数量以确定排序序号
    const siblings = await dbService.getChildTasks(parentId)
    
    const subTaskData = {
      ...taskData,
      parentId,
      level: parentTask.level + 1,
      sortOrder: siblings.length,
      childrenIds: [],
      horizon: parentTask.horizon // 子任务继承父任务的时间地平线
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

  // TimeBlock operations
  async createTimeBlock(timeBlockData: Omit<TimeBlock, 'id'>): Promise<TimeBlock> {
    await this.init()
    const id = await dbService.addTimeBlock(timeBlockData)
    return await dbService.getTimeBlock(id) as TimeBlock
  }

  async getTimeBlocks(): Promise<TimeBlock[]> {
    await this.init()
    return await dbService.getAllTimeBlocks()
  }

  async getTimeBlockById(id: string): Promise<TimeBlock | null> {
    await this.init()
    return await dbService.getTimeBlock(id)
  }

  async updateTimeBlock(id: string, updates: Partial<TimeBlock>): Promise<void> {
    await this.init()
    await dbService.updateTimeBlock(id, updates)
  }

  async deleteTimeBlock(id: string): Promise<void> {
    await this.init()
    await dbService.deleteTimeBlock(id)
  }

  // Goal operations
  async createDailyGoal(goalData: Omit<DailyGoal, 'id' | 'createdAt'>): Promise<DailyGoal> {
    await this.init()
    const id = await dbService.addDailyGoal(goalData)
    const goals = await dbService.getDailyGoals()
    return goals.find(g => g.id === id) as DailyGoal
  }

  async getDailyGoals(): Promise<DailyGoal[]> {
    await this.init()
    return await dbService.getDailyGoals()
  }

  async createWeeklyGoal(goalData: Omit<WeeklyGoal, 'id' | 'createdAt'>): Promise<WeeklyGoal> {
    await this.init()
    const id = await dbService.addWeeklyGoal(goalData)
    const goals = await dbService.getWeeklyGoals()
    return goals.find(g => g.id === id) as WeeklyGoal
  }

  async getWeeklyGoals(): Promise<WeeklyGoal[]> {
    await this.init()
    return await dbService.getWeeklyGoals()
  }

  async createMonthlyGoal(goalData: Omit<MonthlyGoal, 'id' | 'createdAt'>): Promise<MonthlyGoal> {
    await this.init()
    const id = await dbService.addMonthlyGoal(goalData)
    const goals = await dbService.getMonthlyGoals()
    return goals.find(g => g.id === id) as MonthlyGoal
  }

  async getMonthlyGoals(): Promise<MonthlyGoal[]> {
    await this.init()
    return await dbService.getMonthlyGoals()
  }

  async createYearlyGoal(goalData: Omit<YearlyGoal, 'id' | 'createdAt'>): Promise<YearlyGoal> {
    await this.init()
    const id = await dbService.addYearlyGoal(goalData)
    const goals = await dbService.getYearlyGoals()
    return goals.find(g => g.id === id) as YearlyGoal
  }

  async getYearlyGoals(): Promise<YearlyGoal[]> {
    await this.init()
    return await dbService.getYearlyGoals()
  }

  async createLifeGoal(goalData: Omit<LifeGoal, 'id' | 'createdAt'>): Promise<LifeGoal> {
    await this.init()
    const id = await dbService.addLifeGoal(goalData)
    const goals = await dbService.getLifeGoals()
    return goals.find(g => g.id === id) as LifeGoal
  }

  async getLifeGoals(): Promise<LifeGoal[]> {
    await this.init()
    return await dbService.getLifeGoals()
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
  async getTasksForDate(date: Date): Promise<Task[]> {
    const tasks = await this.getTasks()
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    
    return tasks.filter(task => {
      if (task.dueDate) {
        return task.dueDate >= startOfDay && task.dueDate < endOfDay
      }
      return false
    })
  }

  async getTimeBlocksForDate(date: Date): Promise<TimeBlock[]> {
    const timeBlocks = await this.getTimeBlocks()
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    
    return timeBlocks.filter(block => 
      block.startTime >= startOfDay && block.startTime < endOfDay
    )
  }

  async getGoalsForDate(date: Date): Promise<{ daily: DailyGoal[], weekly: WeeklyGoal[], monthly: MonthlyGoal[] }> {
    const dailyGoals = await this.getDailyGoals()
    const weeklyGoals = await this.getWeeklyGoals()
    const monthlyGoals = await this.getMonthlyGoals()
    
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    
    return {
      daily: dailyGoals.filter(goal => 
        goal.targetDate >= startOfDay && goal.targetDate < endOfDay
      ),
      weekly: weeklyGoals.filter(goal => 
        goal.targetDate >= startOfDay && goal.targetDate < endOfDay
      ),
      monthly: monthlyGoals.filter(goal => 
        goal.targetDate >= startOfDay && goal.targetDate < endOfDay
      )
    }
  }
}

export const dataService = new DataService()