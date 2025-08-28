import { dbService } from '../services/IndexedDBService'
import { groupTasksByTimeSegment } from './timeSegmentUtils'

/**
 * 数据迁移：将基于层级的sortOrder转换为基于时间段的sortOrder
 * 这个迁移会在IndexedDB版本升级时自动执行
 */
export async function migrateSortOrderToTimeSegmentBased(): Promise<void> {
  console.log('开始迁移sortOrder到时间段模式...')
  
  try {
    // 获取所有现有任务
    const allTasks = await dbService.getAllTasks()
    console.log(`找到 ${allTasks.length} 个任务需要迁移`)
    
    if (allTasks.length === 0) {
      console.log('没有任务需要迁移')
      return
    }

    // 按时间段对任务进行分组
    const taskGroups = groupTasksByTimeSegment(allTasks)
    console.log(`任务被分为 ${Object.keys(taskGroups).length} 个时间段组`)
    
    let migratedCount = 0
    let errorCount = 0

    // 为每个时间段重新分配sortOrder
    for (const [timeSegmentKey, tasks] of Object.entries(taskGroups)) {
      console.log(`处理时间段: ${timeSegmentKey}, 包含 ${tasks.length} 个任务`)
      
      try {
        // 按创建时间排序，保持相对顺序
        const sortedTasks = tasks.sort((a, b) => {
          // 首先按层级排序（根任务在前，子任务在后）
          if (a.level !== b.level) {
            return a.level - b.level
          }
          // 同层级按创建时间排序
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        })
        
        // 重新分配sortOrder
        for (let i = 0; i < sortedTasks.length; i++) {
          const task = sortedTasks[i]
          const newSortOrder = i
          
          // 只有当sortOrder确实需要更新时才执行更新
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
    
    console.log(`✅ sortOrder迁移完成!`)
    console.log(`- 成功迁移: ${migratedCount} 个任务`)
    console.log(`- 跳过(无需更新): ${allTasks.length - migratedCount} 个任务`) 
    
    if (errorCount > 0) {
      console.warn(`⚠️  ${errorCount} 个时间段迁移时出现错误`)
    }
    
  } catch (error) {
    console.error('❌ sortOrder迁移失败:', error)
    throw error
  }
}

/**
 * 检查是否需要进行sortOrder迁移
 * 通过检查是否存在明显的层级排序模式来判断
 */
export async function needsSortOrderMigration(): Promise<boolean> {
  try {
    const allTasks = await dbService.getAllTasks()
    
    if (allTasks.length === 0) {
      return false // 没有任务，不需要迁移
    }

    // 简单启发式检查：如果存在大量具有相同sortOrder的任务，
    // 可能是旧的层级排序系统
    const sortOrderCounts = new Map<number, number>()
    
    for (const task of allTasks) {
      const count = sortOrderCounts.get(task.sortOrder) || 0
      sortOrderCounts.set(task.sortOrder, count + 1)
    }
    
    // 如果有超过30%的任务具有sortOrder=0，可能需要迁移
    const zeroSortOrderCount = sortOrderCounts.get(0) || 0
    const migrationThreshold = allTasks.length * 0.3
    
    const needsMigration = zeroSortOrderCount >= migrationThreshold
    
    console.log(`迁移检查: ${allTasks.length} 个任务, ${zeroSortOrderCount} 个为sortOrder=0`)
    console.log(`${needsMigration ? '需要' : '不需要'}进行sortOrder迁移`)
    
    return needsMigration
    
  } catch (error) {
    console.error('检查sortOrder迁移需求时发生错误:', error)
    return false
  }
}

/**
 * 验证迁移结果
 */
export async function validateSortOrderMigration(): Promise<boolean> {
  try {
    console.log('验证sortOrder迁移结果...')
    
    const allTasks = await dbService.getAllTasks()
    const taskGroups = groupTasksByTimeSegment(allTasks)
    
    let isValid = true
    let validationErrors: string[] = []
    
    for (const [timeSegmentKey, tasks] of Object.entries(taskGroups)) {
      // 检查sortOrder是否连续且从0开始
      const sortOrders = tasks.map(t => t.sortOrder).sort((a, b) => a - b)
      
      for (let i = 0; i < sortOrders.length; i++) {
        if (sortOrders[i] !== i) {
          isValid = false
          validationErrors.push(
            `时间段 ${timeSegmentKey}: sortOrder不连续，期望 ${i}，实际 ${sortOrders[i]}`
          )
          break
        }
      }
      
      // 检查是否有重复的sortOrder
      const uniqueSortOrders = new Set(sortOrders)
      if (uniqueSortOrders.size !== tasks.length) {
        isValid = false
        validationErrors.push(`时间段 ${timeSegmentKey}: 存在重复的sortOrder`)
      }
    }
    
    if (isValid) {
      console.log('✅ sortOrder迁移验证通过')
    } else {
      console.error('❌ sortOrder迁移验证失败:')
      validationErrors.forEach(error => console.error(`  - ${error}`))
    }
    
    return isValid
    
  } catch (error) {
    console.error('验证sortOrder迁移时发生错误:', error)
    return false
  }
}