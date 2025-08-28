import { dbService } from '../services/IndexedDBService'
import { groupTasksByTimeSegment } from './timeSegmentUtils'
import { Task } from '../types'

/**
 * 数据迁移：将基于层级的sortOrder转换为基于时间段的sortOrder（根任务）
 * 并恢复子任务的层级排序（每个父任务内从0开始）
 * 这个迁移会在IndexedDB版本升级时自动执行
 */
export async function migrateSortOrderToTimeSegmentBased(): Promise<void> {
  console.log('🧪 开始迁移sortOrder到混合排序模式...')
  
  try {
    // 获取所有现有任务
    const allTasks = await dbService.getAllTasks()
    console.log(`找到 ${allTasks.length} 个任务需要迁移`)
    
    if (allTasks.length === 0) {
      console.log('没有任务需要迁移')
      return
    }

    // 分离根任务和子任务
    const rootTasks = allTasks.filter(task => !task.parentId)
    const subTasks = allTasks.filter(task => task.parentId)
    
    console.log(`根任务: ${rootTasks.length} 个，子任务: ${subTasks.length} 个`)

    let migratedCount = 0
    let errorCount = 0

    // 1. 处理根任务：按时间段重新排序
    console.log('\n📅 步骤1: 迁移根任务到时间段排序')
    const rootTaskGroups = groupTasksByTimeSegment(rootTasks)
    console.log(`根任务被分为 ${Object.keys(rootTaskGroups).length} 个时间段组`)
    
    for (const [timeSegmentKey, tasks] of Object.entries(rootTaskGroups)) {
      console.log(`处理时间段: ${timeSegmentKey}, 包含 ${tasks.length} 个根任务`)
      
      try {
        // 按创建时间排序，保持相对顺序
        const sortedTasks = tasks.sort((a, b) => {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        })
        
        // 重新分配sortOrder
        for (let i = 0; i < sortedTasks.length; i++) {
          const task = sortedTasks[i]
          const newSortOrder = i
          
          if (task.sortOrder !== newSortOrder) {
            await dbService.updateTask(task.id, { 
              sortOrder: newSortOrder,
              updatedAt: new Date()
            })
            migratedCount++
          }
        }
      } catch (error) {
        console.error(`迁移时间段 ${timeSegmentKey} 时发生错误:`, error)
        errorCount++
      }
    }

    // 2. 处理子任务：按父任务分组，每组内重新排序
    console.log('\n👨‍👩‍👧‍👦 步骤2: 迁移子任务到层级排序')
    const subTaskGroups = new Map<string, Task[]>()
    
    // 按父任务ID分组
    for (const subTask of subTasks) {
      const parentId = subTask.parentId!
      if (!subTaskGroups.has(parentId)) {
        subTaskGroups.set(parentId, [])
      }
      subTaskGroups.get(parentId)!.push(subTask)
    }
    
    console.log(`子任务被分为 ${subTaskGroups.size} 个父任务组`)
    
    for (const [parentId, children] of subTaskGroups.entries()) {
      console.log(`处理父任务 ${parentId}, 包含 ${children.length} 个子任务`)
      
      try {
        // 按创建时间排序，保持原有的相对顺序
        const sortedChildren = children.sort((a, b) => {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        })
        
        // 重新分配sortOrder（从0开始）
        for (let i = 0; i < sortedChildren.length; i++) {
          const child = sortedChildren[i]
          const newSortOrder = i
          
          if (child.sortOrder !== newSortOrder) {
            await dbService.updateTask(child.id, { 
              sortOrder: newSortOrder,
              updatedAt: new Date()
            })
            migratedCount++
          }
        }
      } catch (error) {
        console.error(`迁移父任务 ${parentId} 的子任务时发生错误:`, error)
        errorCount++
      }
    }
    
    console.log(`\n✅ 混合排序模式迁移完成!`)
    console.log(`- 成功迁移: ${migratedCount} 个任务`)
    console.log(`- 跳过(无需更新): ${allTasks.length - migratedCount} 个任务`) 
    console.log(`- 根任务使用时间段排序，子任务使用层级排序`)
    
    if (errorCount > 0) {
      console.warn(`⚠️  ${errorCount} 个任务组迁移时出现错误`)
    }
    
  } catch (error) {
    console.error('❌ sortOrder迁移失败:', error)
    throw error
  }
}

/**
 * 检查是否需要进行sortOrder迁移
 * 通过检查子任务的sortOrder模式来判断是否需要迁移到混合模式
 */
export async function needsSortOrderMigration(): Promise<boolean> {
  try {
    const allTasks = await dbService.getAllTasks()
    
    if (allTasks.length === 0) {
      return false // 没有任务，不需要迁移
    }

    // 检查子任务的sortOrder模式
    const subTasks = allTasks.filter(task => task.parentId)
    if (subTasks.length === 0) {
      return false // 没有子任务，不需要迁移
    }

    // 按父任务分组检查
    const subTaskGroups = new Map<string, Task[]>()
    for (const subTask of subTasks) {
      const parentId = subTask.parentId!
      if (!subTaskGroups.has(parentId)) {
        subTaskGroups.set(parentId, [])
      }
      subTaskGroups.get(parentId)!.push(subTask)
    }

    // 检查是否有父任务的子任务sortOrder不是从0开始的连续序列
    let needsMigration = false
    for (const [parentId, children] of subTaskGroups.entries()) {
      if (children.length > 1) {
        const sortOrders = children.map(c => c.sortOrder).sort((a, b) => a - b)
        
        // 如果不是从0开始的连续序列，则需要迁移
        for (let i = 0; i < sortOrders.length; i++) {
          if (sortOrders[i] !== i) {
            needsMigration = true
            console.log(`父任务 ${parentId} 的子任务sortOrder不连续，需要迁移`)
            break
          }
        }
        
        if (needsMigration) break
      }
    }
    
    console.log(`迁移检查: ${allTasks.length} 个任务, ${subTasks.length} 个子任务`)
    console.log(`${needsMigration ? '需要' : '不需要'}进行混合排序模式迁移`)
    
    return needsMigration
    
  } catch (error) {
    console.error('检查sortOrder迁移需求时发生错误:', error)
    return false
  }
}

/**
 * 验证混合排序模式的迁移结果
 */
export async function validateSortOrderMigration(): Promise<boolean> {
  try {
    console.log('验证混合排序模式迁移结果...')
    
    const allTasks = await dbService.getAllTasks()
    const rootTasks = allTasks.filter(task => !task.parentId)
    const subTasks = allTasks.filter(task => task.parentId)
    
    let isValid = true
    let validationErrors: string[] = []
    
    // 验证根任务的时间段排序
    const rootTaskGroups = groupTasksByTimeSegment(rootTasks)
    for (const [timeSegmentKey, tasks] of Object.entries(rootTaskGroups)) {
      const sortOrders = tasks.map(t => t.sortOrder).sort((a, b) => a - b)
      
      for (let i = 0; i < sortOrders.length; i++) {
        if (sortOrders[i] !== i) {
          isValid = false
          validationErrors.push(
            `时间段 ${timeSegmentKey}: 根任务sortOrder不连续，期望 ${i}，实际 ${sortOrders[i]}`
          )
          break
        }
      }
    }
    
    // 验证子任务的层级排序
    const subTaskGroups = new Map<string, Task[]>()
    for (const subTask of subTasks) {
      const parentId = subTask.parentId!
      if (!subTaskGroups.has(parentId)) {
        subTaskGroups.set(parentId, [])
      }
      subTaskGroups.get(parentId)!.push(subTask)
    }
    
    for (const [parentId, children] of subTaskGroups.entries()) {
      const sortOrders = children.map(c => c.sortOrder).sort((a, b) => a - b)
      
      for (let i = 0; i < sortOrders.length; i++) {
        if (sortOrders[i] !== i) {
          isValid = false
          validationErrors.push(
            `父任务 ${parentId}: 子任务sortOrder不连续，期望 ${i}，实际 ${sortOrders[i]}`
          )
          break
        }
      }
      
      // 检查是否有重复的sortOrder
      const uniqueSortOrders = new Set(sortOrders)
      if (uniqueSortOrders.size !== children.length) {
        isValid = false
        validationErrors.push(`父任务 ${parentId}: 子任务存在重复的sortOrder`)
      }
    }
    
    if (isValid) {
      console.log('✅ 混合排序模式迁移验证通过')
      console.log(`- 根任务: ${rootTasks.length} 个，使用时间段排序`)
      console.log(`- 子任务: ${subTasks.length} 个，使用层级排序`)
    } else {
      console.error('❌ 混合排序模式迁移验证失败:')
      validationErrors.forEach(error => console.error(`  - ${error}`))
    }
    
    return isValid
    
  } catch (error) {
    console.error('验证sortOrder迁移时发生错误:', error)
    return false
  }
}