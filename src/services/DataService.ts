import { dbService } from './IndexedDBService'
import { Task, TimeBlock, DailyGoal, WeeklyGoal, MonthlyGoal, YearlyGoal, LifeGoal, PinnedItem, FavoriteItem, Board } from '../types'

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
    return await dbService.getTask(id) as Task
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
    await dbService.updateTask(id, updates)
  }

  async deleteTask(id: string): Promise<void> {
    await this.init()
    await dbService.deleteTask(id)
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