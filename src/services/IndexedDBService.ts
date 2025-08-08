import { Task, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal } from '../types'

class IndexedDBService {
  private db: IDBDatabase | null = null
  private readonly dbName = 'TimestripeDB'
  private readonly version = 1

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

        // Create object stores
        if (!db.objectStoreNames.contains('tasks')) {
          const tasksStore = db.createObjectStore('tasks', { keyPath: 'id' })
          tasksStore.createIndex('createdAt', 'createdAt')
          tasksStore.createIndex('dueDate', 'dueDate')
          tasksStore.createIndex('completed', 'completed')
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

  private async getAll(storeName: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'))
        return
      }

      const transaction = this.db.transaction(storeName, 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAll()

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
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
    const newTask: Task = {
      ...task,
      id,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    await this.add('tasks', newTask)
    return id
  }

  async getTask(id: string): Promise<Task | null> {
    return await this.get('tasks', id)
  }

  async getAllTasks(): Promise<Task[]> {
    return await this.getAll('tasks')
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<void> {
    const existing = await this.getTask(id)
    if (!existing) {
      throw new Error('Task not found')
    }
    await this.update('tasks', id, { ...existing, ...updates, updatedAt: new Date() })
  }

  async deleteTask(id: string): Promise<void> {
    await this.delete('tasks', id)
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
}

export const dbService = new IndexedDBService()