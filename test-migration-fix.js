// 测试混合排序模式迁移功能
// 在浏览器控制台中运行

async function testMixedSortOrderMigration() {
  console.log('🔄 测试混合排序模式迁移功能...')
  
  try {
    // 导入迁移工具
    const { needsSortOrderMigration, migrateSortOrderToTimeSegmentBased, validateSortOrderMigration } = 
      await import('./src/utils/sortOrderMigration.js')
    
    console.log('\n1️⃣ 检查是否需要迁移...')
    const needsMigration = await needsSortOrderMigration()
    console.log('需要迁移:', needsMigration)
    
    if (needsMigration) {
      console.log('\n2️⃣ 开始执行混合排序模式迁移...')
      await migrateSortOrderToTimeSegmentBased()
      
      console.log('\n3️⃣ 验证迁移结果...')
      const isValid = await validateSortOrderMigration()
      console.log('迁移验证结果:', isValid ? '✅ 成功' : '❌ 失败')
      
      return { migrationExecuted: true, migrationValid: isValid }
    } else {
      console.log('✅ 不需要迁移，数据已符合混合排序模式')
      
      // 仍然验证一下当前数据状态
      console.log('\n🔍 验证当前数据状态...')
      const isValid = await validateSortOrderMigration()
      console.log('当前数据验证结果:', isValid ? '✅ 正确' : '❌ 有问题')
      
      return { migrationExecuted: false, currentDataValid: isValid }
    }
    
  } catch (error) {
    console.error('❌ 迁移测试失败:', error)
    return { error: error.message }
  }
}

// 分析当前数据库中的任务分布
async function analyzeTaskDistribution() {
  console.log('\n📊 分析当前任务分布...')
  
  try {
    const { dataService } = await import('./src/services/DataService.js')
    
    const allTasks = await dataService.getTasks()
    const rootTasks = allTasks.filter(task => !task.parentId)
    const subTasks = allTasks.filter(task => task.parentId)
    
    console.log(`\n📈 任务统计:`)
    console.log(`- 总任务数: ${allTasks.length}`)
    console.log(`- 根任务数: ${rootTasks.length}`)
    console.log(`- 子任务数: ${subTasks.length}`)
    
    // 分析根任务的时间段分布
    const timeSegmentMap = new Map()
    for (const task of rootTasks) {
      try {
        const { generateTimeSegmentKey } = await import('./src/utils/timeSegmentUtils.js')
        const segmentKey = generateTimeSegmentKey(task)
        if (!timeSegmentMap.has(segmentKey)) {
          timeSegmentMap.set(segmentKey, [])
        }
        timeSegmentMap.get(segmentKey).push(task)
      } catch (error) {
        console.warn('无法生成时间段标识符:', error)
      }
    }
    
    console.log(`\n🗓️ 根任务时间段分布:`)
    for (const [segment, tasks] of timeSegmentMap.entries()) {
      console.log(`- ${segment}: ${tasks.length} 个任务`)
      tasks.forEach(task => {
        console.log(`  • ${task.title} (sortOrder: ${task.sortOrder})`)
      })
    }
    
    // 分析子任务的父任务分布
    const parentMap = new Map()
    for (const subTask of subTasks) {
      const parentId = subTask.parentId
      if (!parentMap.has(parentId)) {
        parentMap.set(parentId, [])
      }
      parentMap.get(parentId).push(subTask)
    }
    
    console.log(`\n👨‍👩‍👧‍👦 子任务父任务分布:`)
    for (const [parentId, children] of parentMap.entries()) {
      const parent = allTasks.find(t => t.id === parentId)
      const parentTitle = parent ? parent.title : '未知父任务'
      console.log(`- ${parentTitle} (${parentId}): ${children.length} 个子任务`)
      children.sort((a, b) => a.sortOrder - b.sortOrder)
      children.forEach((child, index) => {
        const expectedOrder = index
        const isCorrect = child.sortOrder === expectedOrder
        console.log(`  ${expectedOrder + 1}. ${child.title} (sortOrder: ${child.sortOrder}) ${isCorrect ? '✅' : '❌'}`)
      })
    }
    
    return {
      totalTasks: allTasks.length,
      rootTasks: rootTasks.length,
      subTasks: subTasks.length,
      timeSegments: timeSegmentMap.size,
      parentGroups: parentMap.size
    }
    
  } catch (error) {
    console.error('❌ 分析任务分布失败:', error)
    return { error: error.message }
  }
}

// 运行完整测试套件
async function runFullTest() {
  console.log('🚀 开始完整的混合排序模式测试...')
  
  // 1. 分析当前状态
  const analysis = await analyzeTaskDistribution()
  console.log('\n📊 当前状态分析完成')
  
  // 2. 测试迁移功能
  const migrationResult = await testMixedSortOrderMigration()
  console.log('\n🔄 迁移功能测试完成')
  
  // 3. 如果有迁移，再次分析状态
  if (migrationResult.migrationExecuted) {
    console.log('\n📊 迁移后状态分析...')
    const postMigrationAnalysis = await analyzeTaskDistribution()
  }
  
  return {
    initialAnalysis: analysis,
    migrationResult: migrationResult
  }
}

// 运行测试
runFullTest().then(result => {
  console.log('\n🏁 完整测试结果:', result)
}).catch(error => {
  console.error('❌ 完整测试失败:', error)
})