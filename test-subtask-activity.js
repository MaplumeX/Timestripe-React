/**
 * 测试子任务活动日志记录的验证脚本
 * 这个脚本验证 DataService 中子任务操作的活动日志记录是否正确
 */

// 测试场景：
// 1. 创建父任务
// 2. 创建子任务 - 应该记录 task_created, entityType: 'subtask'
// 3. 更新子任务 - 应该记录 task_updated, entityType: 'subtask'  
// 4. 完成子任务 - 应该记录 task_completed, entityType: 'subtask'
// 5. 删除子任务 - 应该记录 task_deleted, entityType: 'subtask'

import { dataService } from './src/services/DataService'

async function testSubTaskActivityLogging() {
  console.log('开始测试子任务活动日志记录...')
  
  try {
    // 初始化数据服务
    await dataService.init()
    
    // 1. 创建父任务
    const parentTask = await dataService.createTask({
      title: '测试父任务',
      description: '这是一个测试父任务',
      completed: false,
      tags: [],
      horizon: 'days'
    })
    console.log('✅ 父任务创建成功:', parentTask.id)
    
    // 2. 创建子任务
    const subTask = await dataService.createSubTask(parentTask.id, {
      title: '测试子任务',
      description: '这是一个测试子任务',
      completed: false,
      tags: []
    })
    console.log('✅ 子任务创建成功:', subTask.id)
    
    // 3. 更新子任务
    await dataService.updateTask(subTask.id, {
      title: '更新后的子任务标题'
    })
    console.log('✅ 子任务更新成功')
    
    // 4. 完成子任务
    await dataService.updateTask(subTask.id, {
      completed: true
    })
    console.log('✅ 子任务完成成功')
    
    // 5. 删除子任务
    await dataService.deleteTask(subTask.id)
    console.log('✅ 子任务删除成功')
    
    // 获取活动日志验证
    const activityLogs = await dataService.getActivityLogs(100)
    console.log('📊 活动日志记录:')
    
    const subTaskActivities = activityLogs.filter(log => 
      log.entityId === subTask.id || 
      (log.metadata?.parentTaskId === parentTask.id && log.entityType === 'subtask')
    )
    
    console.log(`找到 ${subTaskActivities.length} 条子任务活动记录:`)
    subTaskActivities.forEach((log, index) => {
      console.log(`${index + 1}. ${log.type} - ${log.entityType} - ${log.title} (${log.metadata?.parentTaskId ? '父任务: ' + log.metadata.parentTaskId : '无父任务'})`)
    })
    
    // 验证期望的活动记录
    const expectedTypes = ['task_created', 'task_updated', 'task_completed', 'task_deleted']
    const actualTypes = subTaskActivities.map(log => log.type)
    
    console.log('\n🔍 验证结果:')
    console.log('期望的活动类型:', expectedTypes)
    console.log('实际的活动类型:', actualTypes)
    
    const hasAllExpectedTypes = expectedTypes.every(type => actualTypes.includes(type))
    const allAreSubTasks = subTaskActivities.every(log => log.entityType === 'subtask')
    const allHaveParentId = subTaskActivities.every(log => log.metadata?.parentTaskId === parentTask.id)
    
    console.log('\n✅ 验证通过:')
    console.log('- 包含所有期望的活动类型:', hasAllExpectedTypes)
    console.log('- 所有记录都是子任务类型:', allAreSubTasks)
    console.log('- 所有记录都有正确的父任务ID:', allHaveParentId)
    
    if (hasAllExpectedTypes && allAreSubTasks && allHaveParentId) {
      console.log('\n🎉 子任务活动日志记录测试完全通过!')
    } else {
      console.log('\n❌ 子任务活动日志记录测试存在异常!')
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error)
  }
}

// 导出测试函数供手动调用
export { testSubTaskActivityLogging }

// 如果直接运行此脚本，自动执行测试
if (typeof window !== 'undefined') {
  // 在浏览器环境中，可以通过控制台调用测试
  (window as any).testSubTaskActivityLogging = testSubTaskActivityLogging
  console.log('子任务活动日志测试脚本已加载，在浏览器控制台中运行 testSubTaskActivityLogging() 来执行测试')
}