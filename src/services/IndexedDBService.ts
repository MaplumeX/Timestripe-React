import { Task, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal, ActivityLog } from '../types'

class IndexedDBService {
  private db: IDBDatabase | null = null
  private readonly dbName = 'TimestripeDB'
  private readonly version = 4  // 增加版本号以触发数据库升级，添加activityLogs存储

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Create or update object stores
        let tasksStore: IDBObjectStore
        
        if (!db.objectStoreNames.contains('tasks')) {
          // 创建新的 tasks 存储
          tasksStore = db.createObjectStore('tasks', { keyPath: 'id' })
          tasksStore.createIndex('createdAt', 'createdAt')
          tasksStore.createIndex('dueDate', 'dueDate')
          tasksStore.createIndex('completed', 'completed')
          // 层级管理索引
          tasksStore.createIndex('parentId', 'parentId')
          tasksStore.createIndex('level', 'level')
          tasksStore.createIndex('sortOrder', 'sortOrder')
        } else {
          // 获取现有的 tasks 存储并添加新索引
          const transaction = (event.target as IDBOpenDBRequest).transaction!
          tasksStore = transaction.objectStore('tasks')
          
          // 检查并添加缺失的索引
          if (!tasksStore.indexNames.contains('parentId')) {
            tasksStore.createIndex('parentId', 'parentId')
          }
          if (!tasksStore.indexNames.contains('level')) {
            tasksStore.createIndex('level', 'level')
          }
          if (!tasksStore.indexNames.contains('sortOrder')) {
            tasksStore.createIndex('sortOrder', 'sortOrder')
          }
        }

        if (!db.objectStoreNames.contains('timeBlocks')) {
          const timeBlocksStore = db.createObjectStore('timeBlocks', { keyPath: 'id' })
          timeBlocksStore.createIndex('startTime', 'startTime')
          timeBlocksStore.createIndex('taskId', 'taskId')
        }

        if (!db.objectStoreNames.contains('dailyGoals')) {
          const dailyGoalsStore = db.createObjectStore('dailyGoals', { keyPath: 'id' })
          dailyGoalsStore.createIndex('targetDate', 'targetDate')
          dailyGoalsStore.createIndex('completed', 'completed')
        }

        if (!db.objectStoreNames.contains('weeklyGoals')) {
          const weeklyGoalsStore = db.createObjectStore('weeklyGoals', { keyPath: 'id' })
          weeklyGoalsStore.createIndex('targetDate', 'targetDate')
          weeklyGoalsStore.createIndex('completed', 'completed')
        }

        if (!db.objectStoreNames.contains('monthlyGoals')) {
          const monthlyGoalsStore = db.createObjectStore('monthlyGoals', { keyPath: 'id' })
          monthlyGoalsStore.createIndex('targetDate', 'targetDate')
          monthlyGoalsStore.createIndex('completed', 'completed')
        }

        if (!db.objectStoreNames.contains('yearlyGoals')) {
          const yearlyGoalsStore = db.createObjectStore('yearlyGoals', { keyPath: 'id' })
          yearlyGoalsStore.createIndex('targetDate', 'targetDate')
          yearlyGoalsStore.createIndex('completed', 'completed')
        }

        if (!db.objectStoreNames.contains('lifeGoals')) {
          const lifeGoalsStore = db.createObjectStore('lifeGoals', { keyPath: 'id' })
          lifeGoalsStore.createIndex('createdAt', 'createdAt')
          lifeGoalsStore.createIndex('completed', 'completed')
        }

        if (!db.objectStoreNames.contains('activityLogs')) {
          const activityLogsStore = db.createObjectStore('activityLogs', { keyPath: 'id' })
          activityLogsStore.createIndex('timestamp', 'timestamp')
          activityLogsStore.createIndex('type', 'type')
          activityLogsStore.createIndex('entityType', 'entityType')
        }
      }
    })
  }

  // Generic methods for CRUD operations
  private async add(storeName: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.add(data)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  private async get(storeName: string, id: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(id)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  private async getAll(storeName: string, limit?: number, offset?: number): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readonly')
      const store = transaction.objectStore(storeName)
      
      if (limit !== undefined || offset !== undefined) {
        // 使用游标实现分页
        const request = store.openCursor()
        const results: any[] = []
        let skipCount = offset || 0
        let takeCount = limit || Infinity

        request.onsuccess = () => {
          const cursor = request.result
          if (cursor && takeCount > 0) {
            if (skipCount > 0) {
              skipCount--
              cursor.continue()
            } else {
              results.push(cursor.value)
              takeCount--
              cursor.continue()
            }
          } else {
            resolve(results)
          }
        }

        request.onerror = () => reject(request.error)
      } else {
        // 如果没有分页参数，使用getAll
        const request = store.getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
      }
    })
  }

  private async update(storeName: string, _id: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(data)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  private async delete(storeName: string, id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(id)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  // Task methods
  async addTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const id = crypto.randomUUID()
    
    // 确保层级字段有默认值
    const newTask: Task = {
      ...task,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      // 层级字段默认值
      childrenIds: task.childrenIds || [],
      level: task.level || 0,
      sortOrder: task.sortOrder || 0
    }
    
    await this.add('tasks', newTask)
    
    // 如果有父任务，更新父任务的子任务列表
    if (task.parentId) {
      await this.addChildToParent(task.parentId, id)
    }
    
    return id
  }

  // 将子任务ID添加到父任务的childrenIds中
  private async addChildToParent(parentId: string, childId: string): Promise<void> {
    const parent = await this.getTask(parentId)
    if (parent) {
      // 确保 childrenIds 字段存在，为旧任务提供默认值
      const existingChildrenIds = parent.childrenIds || []
      const updatedParent = {
        ...parent,
        childrenIds: [...existingChildrenIds, childId],
        level: parent.level || 0,
        sortOrder: parent.sortOrder || 0,
        updatedAt: new Date()
      }
      await this.update('tasks', parentId, updatedParent)
    }
  }

  // 从父任务的childrenIds中移除子任务ID
  private async removeChildFromParent(parentId: string, childId: string): Promise<void> {
    const parent = await this.getTask(parentId)
    if (parent) {
      // 确保 childrenIds 字段存在，为旧任务提供默认值
      const existingChildrenIds = parent.childrenIds || []
      const updatedParent = {
        ...parent,
        childrenIds: existingChildrenIds.filter(id => id !== childId),
        level: parent.level || 0,
        sortOrder: parent.sortOrder || 0,
        updatedAt: new Date()
      }
      await this.update('tasks', parentId, updatedParent)
    }
  }

  private async getByIndex(storeName: string, indexName: string, key: any, limit?: number): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readonly')
      const store = transaction.objectStore(storeName)
      const index = store.index(indexName)
      
      if (limit !== undefined) {
        const request = index.openCursor(key)
        const results: any[] = []
        let count = 0

        request.onsuccess = () => {
          const cursor = request.result
          if (cursor && count < limit) {
            results.push(cursor.value)
            count++
            cursor.continue()
          } else {
            resolve(results)
          }
        }

        request.onerror = () => reject(request.error)
      } else {
        const request = index.getAll(key)
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
      }
    })
  }

  async getTask(id: string): Promise<Task | null> {
    const task = await this.get('tasks', id)
    if (!task) return null
    
    // 为旧任务添加默认的层级字段
    return {
      ...task,
      childrenIds: task.childrenIds || [],
      level: task.level || 0,
      sortOrder: task.sortOrder || 0
    }
  }

  async getAllTasks(): Promise<Task[]> {
    const tasks = await this.getAll('tasks')
    // 为旧任务添加默认的层级字段
    return tasks.map(task => ({
      ...task,
      childrenIds: task.childrenIds || [],
      level: task.level || 0,
      sortOrder: task.sortOrder || 0
    }))
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<void> {
    const existing = await this.getTask(id)
    if (!existing) {
      throw new Error('Task not found')
    }
    await this.update('tasks', id, { ...existing, ...updates, updatedAt: new Date() })
  }

  async deleteTask(id: string): Promise<void> {
    const task = await this.getTask(id)
    if (task) {
      // 如果有父任务，从父任务的子任务列表中移除
      if (task.parentId) {
        await this.removeChildFromParent(task.parentId, id)
      }
      
      // 删除任务
      await this.delete('tasks', id)
    }
  }

  // 获取子任务
  async getChildTasks(parentId: string): Promise<Task[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('tasks', 'readonly')
      const store = transaction.objectStore('tasks')
      const index = store.index('parentId')
      const request = index.getAll(parentId)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const tasks = request.result as Task[]
        // 为旧任务添加默认的层级字段并按sortOrder排序
        const tasksWithDefaults = tasks.map(task => ({
          ...task,
          childrenIds: task.childrenIds || [],
          level: task.level || 0,
          sortOrder: task.sortOrder || 0
        }))
        tasksWithDefaults.sort((a, b) => a.sortOrder - b.sortOrder)
        resolve(tasksWithDefaults)
      }
    })
  }

  // 获取根任务（没有父任务的任务）
  async getRootTasks(): Promise<Task[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('tasks', 'readonly')
      const store = transaction.objectStore('tasks')
      const request = store.getAll()

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const allTasks = request.result as Task[]
        const rootTasks = allTasks.filter(task => !task.parentId)
        // 为旧任务添加默认的层级字段并按sortOrder排序
        const rootTasksWithDefaults = rootTasks.map(task => ({
          ...task,
          childrenIds: task.childrenIds || [],
          level: task.level || 0,
          sortOrder: task.sortOrder || 0
        }))
        rootTasksWithDefaults.sort((a, b) => a.sortOrder - b.sortOrder)
        resolve(rootTasksWithDefaults)
      }
    })
  }

  // TimeBlock methods
  async addTimeBlock(timeBlock: Omit<TimeBlock, 'id'>): Promise<string> {
    const id = crypto.randomUUID()
    const newTimeBlock: TimeBlock = { ...timeBlock, id }
    await this.add('timeBlocks', newTimeBlock)
    return id
  }

  async getTimeBlock(id: string): Promise<TimeBlock | null> {
    return await this.get('timeBlocks', id)
  }

  async getAllTimeBlocks(): Promise<TimeBlock[]> {
    return await this.getAll('timeBlocks')
  }

  async updateTimeBlock(id: string, updates: Partial<TimeBlock>): Promise<void> {
    const existing = await this.getTimeBlock(id)
    if (!existing) {
      throw new Error('TimeBlock not found')
    }
    await this.update('timeBlocks', id, { ...existing, ...updates })
  }

  async deleteTimeBlock(id: string): Promise<void> {
    await this.delete('timeBlocks', id)
  }

  // Goal methods for different time horizons
  async addDailyGoal(goal: Omit<DailyGoal, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const newGoal: DailyGoal = { ...goal, id, createdAt: new Date() }
    await this.add('dailyGoals', newGoal)
    return id
  }

  async getDailyGoals(): Promise<DailyGoal[]> {
    return await this.getAll('dailyGoals')
  }

  async addWeeklyGoal(goal: Omit<WeeklyGoal, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const newGoal: WeeklyGoal = { ...goal, id, createdAt: new Date() }
    await this.add('weeklyGoals', newGoal)
    return id
  }

  async getWeeklyGoals(): Promise<WeeklyGoal[]> {
    return await this.getAll('weeklyGoals')
  }

  async addMonthlyGoal(goal: Omit<MonthlyGoal, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const newGoal: MonthlyGoal = { ...goal, id, createdAt: new Date() }
    await this.add('monthlyGoals', newGoal)
    return id
  }

  async getMonthlyGoals(): Promise<MonthlyGoal[]> {
    return await this.getAll('monthlyGoals')
  }

  async addYearlyGoal(goal: Omit<YearlyGoal, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const newGoal: YearlyGoal = { ...goal, id, createdAt: new Date() }
    await this.add('yearlyGoals', newGoal)
    return id
  }

  async getYearlyGoals(): Promise<YearlyGoal[]> {
    return await this.getAll('yearlyGoals')
  }

  async addLifeGoal(goal: Omit<LifeGoal, 'id' | 'createdAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const newGoal: LifeGoal = { ...goal, id, createdAt: new Date() }
    await this.add('lifeGoals', newGoal)
    return id
  }

  async getLifeGoals(): Promise<LifeGoal[]> {
    return await this.getAll('lifeGoals')
  }

  // Activity Log operations
  async addActivityLog(activity: ActivityLog): Promise<void> {
    await this.add('activityLogs', activity)
  }

  async getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    return await this.getAll('activityLogs', limit, offset)
  }

  async getActivityLogsByType(type: ActivityLog['type'], limit: number = 50): Promise<ActivityLog[]> {
    return await this.getByIndex('activityLogs', 'type', type, limit)
  }

  async getActivityLogsByDateRange(startDate: Date, endDate: Date): Promise<ActivityLog[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('activityLogs', 'readonly')
      const store = transaction.objectStore('activityLogs')
      const index = store.index('timestamp')
      
      const request = index.openCursor(IDBKeyRange.bound(startDate, endDate), 'prev')
      const results: ActivityLog[] = []

      request.onsuccess = () => {
        const cursor = request.result
        if (cursor) {
          results.push(cursor.value)
          cursor.continue()
        } else {
          resolve(results)
        }
      }

      request.onerror = () => reject(request.error)
    })
  }
}

export const dbService = new IndexedDBService()