import { dbService } from './IndexedDBService'
import { syncOutboxService } from './SyncOutboxService'
import { Goal, PinnedItem, FavoriteItem, ActivityLog, Workspace, WorkspaceStats } from '../types'

class DataService {
  private initialized = false

  async init(): Promise<void> {
    if (this.initialized) return
    await dbService.init()
    this.initialized = true
  }

  // Goal operations
  async createGoal(goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Promise<Goal> {
    await this.init()
    
    const id = await dbService.addGoal(goalData)
    const goal = await dbService.getGoal(id) as Goal
    
    // 记录活动日志
    await this.logActivity({
      type: 'goal_created',
      entityType: goal.parentId ? 'subgoal' : 'goal',
      entityId: goal.id,
      title: goal.title,
      description: goal.description,
      workspaceId: goal.workspaceId,  // 添加工作空间ID
      metadata: {
        parentGoalId: goal.parentId
      }
    })
    
    try { await syncOutboxService.enqueueUpsert('goal', goal) } catch {}
    return goal
  }

  async getGoals(): Promise<Goal[]> {
    await this.init()
    return await dbService.getAllGoals()
  }

  async getGoalById(id: string): Promise<Goal | null> {
    await this.init()
    return await dbService.getGoal(id)
  }

  async updateGoal(id: string, updates: Partial<Goal>): Promise<void> {
    await this.init()
    
    // 获取更新前的目标状态
    const oldGoal = await dbService.getGoal(id)
    
    await dbService.updateGoal(id, updates)
    
    // 获取更新后的目标状态
    const updatedGoal = await dbService.getGoal(id)
    
    if (oldGoal && updatedGoal) {
      let shouldLogActivity = false
      let activityType: ActivityLog['type'] = 'goal_updated'
      
      // 检查是否有重要字段需要记录活动
      const importantFields = ['title', 'description', 'completed']
      const hasImportantChanges = importantFields.some(field => 
        updates[field as keyof Goal] !== undefined && 
        updates[field as keyof Goal] !== oldGoal[field as keyof Goal]
      )
      
      if (hasImportantChanges) {
        shouldLogActivity = true
        
        // 如果是完成状态变化，使用对应的类型
        if (updates.completed !== undefined && oldGoal.completed !== updates.completed) {
          activityType = updates.completed ? 'goal_completed' : 'goal_updated'
        }
      }
      
      if (shouldLogActivity) {
        await this.logActivity({
          type: activityType,
          entityType: updatedGoal.parentId ? 'subgoal' : 'goal',
          entityId: updatedGoal.id,
          title: updatedGoal.title,
          description: updatedGoal.description,
          workspaceId: updatedGoal.workspaceId,  // 添加工作空间ID
          metadata: {
            parentGoalId: updatedGoal.parentId
          }
        })
      }
      try { await syncOutboxService.enqueueUpsert('goal', updatedGoal) } catch {}
    }
  }

  async deleteGoal(id: string): Promise<void> {
    await this.init()
    
    // �除前获取目标信息用于记录
    const goal = await dbService.getGoal(id)
    
    await dbService.deleteGoal(id)
    
    // 记录删除活动
    if (goal) {
      await this.logActivity({
        type: 'goal_deleted',
        entityType: goal.parentId ? 'subgoal' : 'goal',
        entityId: goal.id,
        title: goal.title,
        description: goal.description,
        workspaceId: goal.workspaceId,  // 添加工作空间ID
        metadata: {
          parentGoalId: goal.parentId
        }
      })
    }
    try { await syncOutboxService.enqueueDelete('goal', id) } catch {}
  }

  // 层级管理方法
  async createSubGoal(parentId: string, goalData: Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level'>): Promise<Goal> {
    await this.init()
    
    // 获取父目标以确定子目标的层级和排序
    const parentGoal = await dbService.getGoal(parentId)
    if (!parentGoal) {
      throw new Error('Parent goal not found')
    }

    const subGoalData = {
      ...goalData,
      parentId,
      level: parentGoal.level + 1,
      childrenIds: [],
      horizon: parentGoal.horizon, // 子目标继承父目标的时间地平线
      // 继承父目标的时间字段
      plannedYear: parentGoal.plannedYear,
      plannedMonth: parentGoal.plannedMonth,
      plannedWeek: parentGoal.plannedWeek,
      plannedDay: parentGoal.plannedDay
    }

    const id = await dbService.addGoal(subGoalData)
    const subGoal = await dbService.getGoal(id) as Goal
    
    // 记录子目标创建活动日志
    await this.logActivity({
      type: 'goal_created',
      entityType: 'subgoal',
      entityId: subGoal.id,
      title: subGoal.title,
      description: subGoal.description,
      workspaceId: subGoal.workspaceId,  // 添加工作空间ID
      metadata: {
        parentGoalId: parentId
      }
    })
    
    try { await syncOutboxService.enqueueUpsert('goal', subGoal) } catch {}
    return subGoal
  }

  async getChildGoals(parentId: string): Promise<Goal[]> {
    await this.init()
    return await dbService.getChildGoals(parentId)
  }

  async getRootGoals(): Promise<Goal[]> {
    await this.init()
    return await dbService.getRootGoals()
  }

  // 获取目标及其所有子目标（递归）
  async getGoalWithChildren(goalId: string): Promise<Goal[]> {
    await this.init()
    const result: Goal[] = []
    
    const goal = await dbService.getGoal(goalId)
    if (!goal) return result
    
    result.push(goal)
    
    // 递归获取子目标
    const children = await dbService.getChildGoals(goalId)
    for (const child of children) {
      const childWithSubgoals = await this.getGoalWithChildren(child.id)
      result.push(...childWithSubgoals)
    }
    
    return result
  }

  // 移动目标层级
  async moveGoalToParent(goalId: string, newParentId?: string): Promise<void> {
    await this.init()
    
    const goal = await dbService.getGoal(goalId)
    if (!goal) {
      throw new Error('Goal not found')
    }

    let newLevel = 0

    if (newParentId) {
      const newParent = await dbService.getGoal(newParentId)
      if (!newParent) {
        throw new Error('New parent goal not found')
      }
      
      newLevel = newParent.level + 1
    }

    // 更新目标的父目标关系
    await dbService.updateGoal(goalId, {
      parentId: newParentId,
      level: newLevel
    })
    const updated = await dbService.getGoal(goalId)
    if (updated) { try { await syncOutboxService.enqueueUpsert('goal', updated) } catch {} }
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

  // Activity Log operations
  async logActivity(activityData: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
    await this.init()
    const activity: ActivityLog = {
      ...activityData,
      id: crypto.randomUUID(),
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
  async getGoalsForDate(_date: Date): Promise<Goal[]> {
    // 由于移除了dueDate，返回空数组
    // 将来可以根据其他标准（如创建日期）来筛选目标
    return []
  }

  // 时间段管理方法
  /**
   * 获取指定时间段内的目标
   */
  async getGoalsInTimeSegment(timeSegmentKey: string): Promise<Goal[]> {
    await this.init()
    return await dbService.getGoalsInTimeSegment(timeSegmentKey)
  }


  /**
   * 将目标移动到新的时间段
   */
  async moveGoalToTimeSegment(goalId: string, newTimeSegmentKey: string): Promise<void> {
    await this.init()
    
    const goal = await dbService.getGoal(goalId)
    if (!goal) {
      throw new Error('Goal not found')
    }

    // 解析新时间段的时间信息
    const [horizon, timeValue] = newTimeSegmentKey.split(':')
    
    let updateData: Partial<Goal> = { horizon: horizon as Goal['horizon'] }
    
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

    await dbService.updateGoal(goalId, updateData)
  }

  // Workspace operations
  /**
   * 创建固定ID为 'default' 的默认工作空间（若ID占用将抛错）
   */
  async createDefaultWorkspace(workspaceData?: Partial<Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Workspace> {
    await this.init()
    const payload = {
      name: workspaceData?.name || '默认工作空间',
      description: workspaceData?.description || '系统默认工作空间',
      color: workspaceData?.color
    }
    const id = await dbService.addWorkspaceWithId('default', payload as Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>)
    const ws = await dbService.getWorkspace(id) as Workspace
    try { await syncOutboxService.enqueueUpsert('workspace', ws) } catch {}
    return ws
  }
  async createWorkspace(workspaceData: Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>): Promise<Workspace> {
    await this.init()
    const id = await dbService.addWorkspace(workspaceData)
    const ws = await dbService.getWorkspace(id) as Workspace
    try { await syncOutboxService.enqueueUpsert('workspace', ws) } catch {}
    return ws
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
    const ws = await dbService.getWorkspace(id)
    if (ws) { try { await syncOutboxService.enqueueUpsert('workspace', ws) } catch {} }
  }

  async deleteWorkspace(id: string): Promise<void> {
    await this.init()
    
    // 检查是否只有一个工作空间，如果是则不允许删除
    const allWorkspaces = await this.getWorkspaces()
    if (allWorkspaces.length <= 1) {
      throw new Error('Cannot delete the only workspace. At least one workspace must exist.')
    }
    
    // 删除工作空间前需要处理关联的目标
    const goals = await this.getGoalsByWorkspace(id)
    if (goals.length > 0) {
      throw new Error('Cannot delete workspace with goals. Please move or delete goals first.')
    }
    
    await dbService.deleteWorkspace(id)
    try { await syncOutboxService.enqueueDelete('workspace', id) } catch {}
  }

  async getGoalsByWorkspace(workspaceId: string): Promise<Goal[]> {
    await this.init()
    return await dbService.getGoalsByWorkspace(workspaceId)
  }

  async getWorkspaceStats(workspaceId: string): Promise<WorkspaceStats> {
    await this.init()
    const goals = await this.getGoalsByWorkspace(workspaceId)
    
    const totalGoals = goals.length
    const completedGoals = goals.filter(goal => goal.completed).length
    const activeGoals = totalGoals - completedGoals
    
    // 找到最近的活动时间
    const lastActivity = goals.reduce((latest, goal) => {
      return goal.updatedAt > latest ? goal.updatedAt : latest
    }, new Date(0))
    
    return {
      id: workspaceId,
      totalGoals,
      completedGoals,
      activeGoals,
      lastActivity: lastActivity.getTime() === 0 ? new Date() : lastActivity
    }
  }


}

export const dataService = new DataService()
