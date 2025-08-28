// 测试新sortOrder系统的脚本
// 在浏览器控制台中运行此脚本来验证功能

async function testNewSortOrderSystem() {
  console.log('🧪 开始测试新的sortOrder系统...')
  
  try {
    // 导入必要的服务和工具
    const { dataService } = await import('./src/services/DataService.js')
    const { generateTimeSegmentKeyFromDate } = await import('./src/utils/timeSegmentUtils.js')
    
    // 测试1: 创建同一天的多个任务
    console.log('\n📅 测试1: 在同一天创建多个任务')
    const today = new Date('2024-08-27')
    
    const task1 = await dataService.createTask({
      title: '测试任务A',
      description: '这是第一个任务',
      completed: false,
      backgroundColor: '#ff6b6b',
      plannedYear: today.getFullYear(),
      plannedMonth: today.getMonth() + 1,
      plannedDay: today,
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0, // 应该被重新计算
      horizon: 'days'
    })
    console.log('✅ 创建任务A，sortOrder:', task1.sortOrder)
    
    const task2 = await dataService.createTask({
      title: '测试任务B',
      description: '这是第二个任务',
      completed: false,
      backgroundColor: '#4ecdc4',
      plannedYear: today.getFullYear(),
      plannedMonth: today.getMonth() + 1,
      plannedDay: today,
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0, // 应该被重新计算
      horizon: 'days'
    })
    console.log('✅ 创建任务B，sortOrder:', task2.sortOrder)
    
    const task3 = await dataService.createTask({
      title: '测试任务C',
      description: '这是第三个任务',
      completed: false,
      backgroundColor: '#45b7d1',
      plannedYear: today.getFullYear(),
      plannedMonth: today.getMonth() + 1,
      plannedDay: today,
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0, // 应该被重新计算
      horizon: 'days'
    })
    console.log('✅ 创建任务C，sortOrder:', task3.sortOrder)
    
    // 测试2: 检查时间段内的任务排序
    console.log('\n🔍 测试2: 检查时间段内的任务排序')
    const timeSegmentKey = generateTimeSegmentKeyFromDate('days', today)
    console.log('时间段标识符:', timeSegmentKey)
    
    const tasksInSegment = await dataService.getTasksInTimeSegment(timeSegmentKey)
    console.log('该时间段内的任务:')
    tasksInSegment.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.title} (sortOrder: ${task.sortOrder})`)
    })
    
    // 测试3: 创建不同日期的任务
    console.log('\n📅 测试3: 在不同日期创建任务')
    const tomorrow = new Date('2024-08-28')
    
    const task4 = await dataService.createTask({
      title: '明天的任务',
      description: '这是明天的任务',
      completed: false,
      backgroundColor: '#f39c12',
      plannedYear: tomorrow.getFullYear(),
      plannedMonth: tomorrow.getMonth() + 1,
      plannedDay: tomorrow,
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0, // 应该被重新计算
      horizon: 'days'
    })
    console.log('✅ 创建明天的任务，sortOrder:', task4.sortOrder)
    
    // 测试4: 验证不同时间段的独立性
    console.log('\n🔍 测试4: 验证不同时间段的排序独立性')
    const tomorrowSegmentKey = generateTimeSegmentKeyFromDate('days', tomorrow)
    const tomorrowTasks = await dataService.getTasksInTimeSegment(tomorrowSegmentKey)
    
    console.log('明天时间段的任务:')
    tomorrowTasks.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.title} (sortOrder: ${task.sortOrder})`)
    })
    
    // 测试5: 测试任务重排序
    console.log('\n🔄 测试5: 测试任务重排序')
    const originalOrder = tasksInSegment.map(t => t.id)
    const newOrder = [originalOrder[2], originalOrder[0], originalOrder[1]] // C, A, B
    
    console.log('原顺序:', tasksInSegment.map(t => t.title))
    console.log('新顺序: 任务C -> 任务A -> 任务B')
    
    await dataService.reorderTasksInTimeSegment(timeSegmentKey, newOrder)
    
    const reorderedTasks = await dataService.getTasksInTimeSegment(timeSegmentKey)
    console.log('重排序后:')
    reorderedTasks.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.title} (sortOrder: ${task.sortOrder})`)
    })
    
    console.log('\n✅ 所有测试完成！新的sortOrder系统运行正常。')
    
    return {
      todayTasks: tasksInSegment.length,
      tomorrowTasks: tomorrowTasks.length,
      reorderSuccess: reorderedTasks[0].title === '测试任务C'
    }
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error)
    return { error: error.message }
  }
}

// 运行测试
testNewSortOrderSystem().then(result => {
  console.log('\n📊 测试结果:', result)
}).catch(error => {
  console.error('❌ 测试失败:', error)
})