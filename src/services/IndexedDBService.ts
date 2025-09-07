import { Task, ActivityLog, Workspace } from '../types'

class IndexedDBService {
  private db: IDBDatabase | null = null
  private readonly dbName = 'TimestripeDB'
  private readonly version = 9  // 添加活动日志工作空间索引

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
          tasksStore.createIndex('completed', 'completed')
          // 层级管理索引
          tasksStore.createIndex('parentId', 'parentId')
          tasksStore.createIndex('level', 'level')
          // 工作空间索引
          tasksStore.createIndex('workspaceId', 'workspaceId')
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
          // 添加工作空间索引
          if (!tasksStore.indexNames.contains('workspaceId')) {
            tasksStore.createIndex('workspaceId', 'workspaceId')
          }
        }


        if (!db.objectStoreNames.contains('activityLogs')) {
          const activityLogsStore = db.createObjectStore('activityLogs', { keyPath: 'id' })
          activityLogsStore.createIndex('timestamp', 'timestamp')
          activityLogsStore.createIndex('type', 'type')
          activityLogsStore.createIndex('entityType', 'entityType')
          activityLogsStore.createIndex('workspaceId', 'workspaceId')  // 添加工作空间索引
        } else if (event.oldVersion < 9) {
          // 为已存在的activityLogs添加workspaceId索引
          const activityLogsStore = transaction.objectStore('activityLogs')
          if (!activityLogsStore.indexNames.contains('workspaceId')) {
            activityLogsStore.createIndex('workspaceId', 'workspaceId')
          }
        }

        // 创建工作空间存储
        if (!db.objectStoreNames.contains('workspaces')) {
          const workspacesStore = db.createObjectStore('workspaces', { keyPath: 'id' })
          workspacesStore.createIndex('createdAt', 'createdAt')
          workspacesStore.createIndex('isDefault', 'isDefault')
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
      level: task.level || 0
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
      level: task.level || 0
    }
  }

  async getAllTasks(): Promise<Task[]> {
    const tasks = await this.getAll('tasks')
    // 为旧任务添加默认的层级字段并按创建时间排序
    const tasksWithDefaults = tasks.map(task => ({
      ...task,
      childrenIds: task.childrenIds || [],
      level: task.level || 0
    }))
    tasksWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    return tasksWithDefaults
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
          level: task.level || 0
        }))
        tasksWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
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
          level: task.level || 0
        }))
        rootTasksWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        resolve(rootTasksWithDefaults)
      }
    })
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

  async getActivityLogsByWorkspace(workspaceId: string, limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    return await this.getByIndex('activityLogs', 'workspaceId', workspaceId, limit, offset)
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

  // 时间段管理方法
  /**
   * 获取指定时间段内的任务
   * @param timeSegmentKey 时间段标识符，如 "days:2024-08-27"
   * @returns 该时间段内的任务数组，按sortOrder排序
   */
  async getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]> {
    const allTasks = await this.getAllTasks()
    const [horizon, timeValue] = timeSegmentKey.split(':')
    
    const tasksInSegment = allTasks.filter(task => {
      try {
        // 根据horizon类型匹配任务
        switch (horizon) {
          case 'days':
          case 'hours':
            if (!task.plannedDay) return false
            const taskDate = task.plannedDay.toISOString().split('T')[0]
            return taskDate === timeValue && task.horizon === horizon
          
          case 'weeks': {
            if (!task.plannedWeek || task.horizon !== 'weeks') return false
            const taskWeekKey = `${task.plannedYear}-W${String(task.plannedWeek).padStart(2, '0')}`
            return taskWeekKey === timeValue
          }
          
          case 'months': {
            if (!task.plannedMonth || task.horizon !== 'months') return false
            const taskMonthKey = `${task.plannedYear}-${String(task.plannedMonth).padStart(2, '0')}`
            return taskMonthKey === timeValue
          }
          
          case 'years':
            if (task.horizon !== 'years') return false
            return String(task.plannedYear) === timeValue
          
          default:
            return false
        }
      } catch (error) {
        console.warn('Error filtering task for time segment:', error)
        return false
      }
    })
    
    // 按创建时间排序
    tasksInSegment.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    return tasksInSegment
  }

  // Workspace operations
  async addWorkspace(workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const id = crypto.randomUUID()
    const now = new Date()
    const workspace: Workspace = {
      id,
      ...workspaceData,
      createdAt: now,
      updatedAt: now
    }
    await this.add('workspaces', workspace)
    return id
  }

  async getWorkspace(id: string): Promise<Workspace | null> {
    return await this.get('workspaces', id)
  }

  async getAllWorkspaces(): Promise<Workspace[]> {
    return await this.getAll('workspaces')
  }

  async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<void> {
    const workspace = await this.getWorkspace(id)
    if (!workspace) {
      throw new Error('Workspace not found')
    }

    const updatedWorkspace = {
      ...workspace,
      ...updates,
      updatedAt: new Date()
    }

    await this.update('workspaces', id, updatedWorkspace)
  }

  async deleteWorkspace(id: string): Promise<void> {
    await this.delete('workspaces', id)
  }

  async getTasksByWorkspace(workspaceId: string): Promise<Task[]> {
    return await this.getByIndex('tasks', 'workspaceId', workspaceId)
  }

  async getDefaultWorkspace(): Promise<Workspace | null> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('workspaces', 'readonly')
      const store = transaction.objectStore('workspaces')
      const index = store.index('isDefault')
      const request = index.get(IDBKeyRange.only(true))

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result || null)
    })
  }

}

export const dbService = new IndexedDBService()