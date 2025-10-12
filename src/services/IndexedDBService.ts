import { Goal, ActivityLog, Workspace } from '../types'
import { toDateKey } from '../utils/dateKey'

class IndexedDBService {
  private db: IDBDatabase | null = null
  private readonly dbName = 'TimestripeDB'
  private readonly version = 2  // 升级以创建同步相关存储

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

        // 创建 goals 存储
        if (!db.objectStoreNames.contains('goals')) {
          const goalsStore = db.createObjectStore('goals', { keyPath: 'id' })
          goalsStore.createIndex('createdAt', 'createdAt')
          goalsStore.createIndex('completed', 'completed')
          goalsStore.createIndex('parentId', 'parentId')
          goalsStore.createIndex('level', 'level')
          goalsStore.createIndex('workspaceId', 'workspaceId')
        }

        // 创建 activityLogs 存储
        if (!db.objectStoreNames.contains('activityLogs')) {
          const activityLogsStore = db.createObjectStore('activityLogs', { keyPath: 'id' })
          activityLogsStore.createIndex('timestamp', 'timestamp')
          activityLogsStore.createIndex('type', 'type')
          activityLogsStore.createIndex('entityType', 'entityType')
          activityLogsStore.createIndex('workspaceId', 'workspaceId')
        }

        // 创建 workspaces 存储（id: number）
        if (!db.objectStoreNames.contains('workspaces')) {
          const workspacesStore = db.createObjectStore('workspaces', { keyPath: 'id' })
          workspacesStore.createIndex('createdAt', 'createdAt')
        }

        // 创建 sync_outbox 存储
        if (!db.objectStoreNames.contains('sync_outbox')) {
          const outboxStore = db.createObjectStore('sync_outbox', { keyPath: 'id' })
          outboxStore.createIndex('updatedAt', 'updatedAt')
          outboxStore.createIndex('entity', 'entity')
          outboxStore.createIndex('op', 'op')
          outboxStore.createIndex('entityId', 'entityId')
        }

        // 创建 sync_state 存储
        if (!db.objectStoreNames.contains('sync_state')) {
          db.createObjectStore('sync_state', { keyPath: 'key' })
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

  private async get(storeName: string, id: any): Promise<any> {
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

  private async delete(storeName: string, id: any): Promise<void> {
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

  // Goal methods
  async addGoal(goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const id = crypto.randomUUID()
    
    // 确保层级字段有默认值
    const newGoal: Goal = {
      ...goal,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      // 层级字段默认值
      childrenIds: goal.childrenIds || [],
      level: goal.level || 0
    }
    
    await this.add('goals', newGoal)
    
    // 如果有父目标，更新父目标的子目标列表
    if (goal.parentId) {
      await this.addChildToParent(goal.parentId, id)
    }
    
    return id
  }

  // 将子目标ID添加到父目标的childrenIds中
  private async addChildToParent(parentId: string, childId: string): Promise<void> {
    const parent = await this.getGoal(parentId)
    if (parent) {
      // 确保 childrenIds 字段存在，为旧目标提供默认值
      const existingChildrenIds = parent.childrenIds || []
      const updatedParent = {
        ...parent,
        childrenIds: [...existingChildrenIds, childId],
        level: parent.level || 0,
        updatedAt: new Date()
      }
      await this.update('goals', parentId, updatedParent)
    }
  }

  // 从父目标的childrenIds中移除子目标ID
  private async removeChildFromParent(parentId: string, childId: string): Promise<void> {
    const parent = await this.getGoal(parentId)
    if (parent) {
      // 确保 childrenIds 字段存在，为旧目标提供默认值
      const existingChildrenIds = parent.childrenIds || []
      const updatedParent = {
        ...parent,
        childrenIds: existingChildrenIds.filter(id => id !== childId),
        level: parent.level || 0,
        updatedAt: new Date()
      }
      await this.update('goals', parentId, updatedParent)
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

  async getGoal(id: string): Promise<Goal | null> {
    const goal = await this.get('goals', id)
    if (!goal) return null
    
    // 为旧目标添加默认的层级字段
    return {
      ...goal,
      childrenIds: goal.childrenIds || [],
      level: goal.level || 0
    }
  }

  async getAllGoals(): Promise<Goal[]> {
    const goals = await this.getAll('goals')
    // 为旧目标添加默认的层级字段并按创建时间排序
    const goalsWithDefaults = goals.map(goal => ({
      ...goal,
      childrenIds: goal.childrenIds || [],
      level: goal.level || 0
    }))
    goalsWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    return goalsWithDefaults
  }

  async updateGoal(id: string, updates: Partial<Goal>): Promise<void> {
    const existing = await this.getGoal(id)
    if (!existing) {
      throw new Error('Goal not found')
    }
    await this.update('goals', id, { ...existing, ...updates, updatedAt: new Date() })
  }

  async deleteGoal(id: string): Promise<void> {
    const goal = await this.getGoal(id)
    if (goal) {
      // 如果有父目标，从父目标的子目标列表中移除
      if (goal.parentId) {
        await this.removeChildFromParent(goal.parentId, id)
      }
      
      // 删除目标
      await this.delete('goals', id)
    }
  }

  // 获取子目标
  async getChildGoals(parentId: string): Promise<Goal[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('goals', 'readonly')
      const store = transaction.objectStore('goals')
      const index = store.index('parentId')
      const request = index.getAll(parentId)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const goals = request.result as Goal[]
        // 为旧目标添加默认的层级字段并按sortOrder排序
        const goalsWithDefaults = goals.map(goal => ({
          ...goal,
          childrenIds: goal.childrenIds || [],
          level: goal.level || 0
        }))
        goalsWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        resolve(goalsWithDefaults)
      }
    })
  }

  // 获取根目标（没有父目标的目标）
  async getRootGoals(): Promise<Goal[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction('goals', 'readonly')
      const store = transaction.objectStore('goals')
      const request = store.getAll()

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const allGoals = request.result as Goal[]
        const rootGoals = allGoals.filter(goal => !goal.parentId)
        // 为旧目标添加默认的层级字段并按sortOrder排序
        const rootGoalsWithDefaults = rootGoals.map(goal => ({
          ...goal,
          childrenIds: goal.childrenIds || [],
          level: goal.level || 0
        }))
        rootGoalsWithDefaults.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        resolve(rootGoalsWithDefaults)
      }
    })
  }

  // Activity Log operations
  async addActivityLog(activity: ActivityLog): Promise<void> {
    await this.add('activityLogs', activity)
  }

  async upsertActivityLog(activity: ActivityLog): Promise<void> {
    await this.update('activityLogs', activity.id, activity)
  }

  async getActivityLog(id: string): Promise<ActivityLog | null> {
    return await this.get('activityLogs', id)
  }

  async getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    return await this.getAll('activityLogs', limit, offset)
  }

  async getActivityLogsByType(type: ActivityLog['type'], limit: number = 50): Promise<ActivityLog[]> {
    return await this.getByIndex('activityLogs', 'type', type, limit)
  }

  async getActivityLogsByWorkspace(workspaceId: number, limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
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
   * 获取指定时间段内的目标
   * @param timeSegmentKey 时间段标识符，如 "days:2024-08-27"
   * @returns 该时间段内的目标数组，按sortOrder排序
   */
  async getGoalsInTimeSegment(timeSegmentKey: string): Promise<Goal[]> {
    const allGoals = await this.getAllGoals()
    const [horizon, timeValue] = timeSegmentKey.split(':')
    
    const goalsInSegment = allGoals.filter(goal => {
      try {
        // 根据horizon类型匹配目标
        switch (horizon) {
          case 'days':
          case 'hours':
            if (!goal.plannedDay) return false
            const goalDate = toDateKey(goal.plannedDay)
            return goalDate === timeValue && goal.horizon === horizon
          
          case 'weeks': {
            if (!goal.plannedWeek || goal.horizon !== 'weeks') return false
            const goalWeekKey = `${goal.plannedYear}-W${String(goal.plannedWeek).padStart(2, '0')}`
            return goalWeekKey === timeValue
          }
          
          case 'months': {
            if (!goal.plannedMonth || goal.horizon !== 'months') return false
            const goalMonthKey = `${goal.plannedYear}-${String(goal.plannedMonth).padStart(2, '0')}`
            return goalMonthKey === timeValue
          }
          
          case 'years':
            if (goal.horizon !== 'years') return false
            return String(goal.plannedYear) === timeValue
          
          default:
            return false
        }
      } catch (error) {
        console.warn('Error filtering goal for time segment:', error)
        return false
      }
    })
    
    // 按创建时间排序
    goalsInSegment.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    return goalsInSegment
  }

  // Workspace operations
  async addWorkspaceWithId(id: number, workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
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

  async addWorkspace(workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    // 本地自增：取现有最大 id + 1（0 预留为默认工作空间）
    const all = await this.getAll('workspaces')
    const maxId = all.reduce((acc: number, w: Workspace) => (typeof w.id === 'number' && w.id > acc ? w.id : acc), 0)
    const id = maxId + 1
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

  async getWorkspace(id: number): Promise<Workspace | null> {
    return await this.get('workspaces', id)
  }

  async getAllWorkspaces(): Promise<Workspace[]> {
    return await this.getAll('workspaces')
  }

  async updateWorkspace(id: number, updates: Partial<Workspace>): Promise<void> {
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

  async deleteWorkspace(id: number): Promise<void> {
    await this.delete('workspaces', id)
  }

  async getGoalsByWorkspace(workspaceId: number): Promise<Goal[]> {
    return await this.getByIndex('goals', 'workspaceId', workspaceId)
  }

  // Migration helper: rename workspace id and rewire related goals
  async renameWorkspaceId(oldId: number, newId: number): Promise<void> {
    const ws = await this.getWorkspace(oldId)
    if (!ws) return
    const newWs: Workspace = { ...ws, id: newId, updatedAt: new Date() }
    // Reinsert workspace with new id
    await this.add('workspaces', newWs)
    await this.delete('workspaces', oldId)
    // Update goals referencing old workspace id
    const goals = await this.getGoalsByWorkspace(oldId)
    for (const g of goals) {
      await this.update('goals', g.id, { ...g, workspaceId: newId, updatedAt: new Date() })
    }
  }

  // Upsert raw goal (insert or replace by id)
  async upsertGoalRaw(goal: Goal): Promise<void> {
    await this.update('goals', goal.id, goal)
  }

  // Upsert raw workspace (insert or replace by id)
  async upsertWorkspaceRaw(workspace: Workspace): Promise<void> {
    await this.update('workspaces', workspace.id, workspace)
  }

  // ========== Sync Outbox ==========
  async addOutboxItem(item: any): Promise<void> {
    await this.add('sync_outbox', item)
  }

  async getOutboxBatch(limit: number = 100): Promise<any[]> {
    return await this.getAll('sync_outbox', limit)
  }

  async deleteOutboxItems(ids: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }
      const tx = this.db.transaction('sync_outbox', 'readwrite')
      const store = tx.objectStore('sync_outbox')
      ids.forEach(id => store.delete(id))
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  }

  async updateOutboxItem(item: any): Promise<void> {
    await this.update('sync_outbox', item.id, item)
  }

  async getOutboxStats(): Promise<{ pending: number; lastError?: string }> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }
      const tx = this.db.transaction('sync_outbox', 'readonly')
      const store = tx.objectStore('sync_outbox')
      const request = store.openCursor()
      let pending = 0
      let lastError: string | undefined
      let lastErrorTime = 0
      request.onsuccess = () => {
        const cursor = request.result
        if (cursor) {
          pending++
          const value: any = cursor.value
          if (value?.lastError) {
            const t = new Date(value.updatedAt).getTime()
            if (t >= lastErrorTime) {
              lastErrorTime = t
              lastError = value.lastError
            }
          }
          cursor.continue()
        } else {
          resolve({ pending, lastError })
        }
      }
      request.onerror = () => reject(request.error)
    })
  }

  // ========== Sync State ==========
  async getSyncState(key: string): Promise<any | null> {
    return await this.get('sync_state', key)
  }

  async setSyncState(item: any): Promise<void> {
    await this.update('sync_state', item.key, item)
  }

}

export const dbService = new IndexedDBService()
