/**
 * 测试父任务标题显示的验证脚本
 * 验证子任务活动记录中父任务标题的显示是否正确
 */

// 测试场景：
// 1. 创建父任务
// 2. 创建子任务
// 3. 在Progress模块中查看活动记录，确认显示"父任务: 父任务标题"

import { dataService } from './src/services/DataService'

async function testParentTaskTitleDisplay() {
  console.log('开始测试父任务标题显示...')
  
  try {
    // 初始化数据服务
    await dataService.init()
    
    // 1. 创建父任务
    const parentTask = await dataService.createTask({
      title: '测试父任务标题显示',
      description: '这是一个用于测试父任务标题显示的父任务',
      completed: false,
      tags: ['测试'],
      horizon: 'days'
    })
    console.log('✅ 父任务创建成功:', parentTask.title, '(ID:', parentTask.id + ')')
    
    // 2. 创建子任务
    const subTask = await dataService.createSubTask(parentTask.id, {
      title: '测试子任务',
      description: '这是一个测试父任务标题显示的子任务',
      completed: false,
      tags: ['测试']
    })
    console.log('✅ 子任务创建成功:', subTask.title, '(ID:', subTask.id + ')')
    
    // 3. 获取活动日志验证
    const activityLogs = await dataService.getActivityLogs(100)
    console.log('📊 活动日志记录:')
    
    // 查找刚创建的子任务活动
    const subTaskActivity = activityLogs.find(log => 
      log.entityId === subTask.id && log.type === 'task_created'
    )
    
    if (subTaskActivity) {
      console.log('\n📋 子任务创建活动详情:')
      console.log('- 活动类型:', subTaskActivity.type)
      console.log('- 实体类型:', subTaskActivity.entityType)
      console.log('- 子任务标题:', subTaskActivity.title)
      console.log('- 父任务ID:', subTaskActivity.metadata?.parentTaskId)
      console.log('- 期望的父任务标题:', parentTask.title)
      
      // 验证父任务ID是否正确
      if (subTaskActivity.metadata?.parentTaskId === parentTask.id) {
        console.log('✅ 父任务ID记录正确')
        
        // 模拟Progress模块中的显示逻辑
        const expectedDisplay = `父任务: ${parentTask.title}`
        console.log('\n🎨 预期的显示效果:')
        console.log(`"${subTaskActivity.title}"`)
        console.log(`📝 ${subTaskActivity.entityType === 'subtask' ? '子任务' : '任务'}`)
        console.log(`➕ ${subTaskActivity.type === 'task_created' ? '创建了' : '操作了'}`)
        console.log(`⏰ ${new Date(subTaskActivity.timestamp).toLocaleTimeString('zh-CN')}`)
        console.log(`👆 ${expectedDisplay}`)
        
        console.log('\n🎉 父任务标题显示测试设置成功!')
        console.log('请在Progress模块中验证子任务活动记录显示:')
        console.log(`- 应该显示: "${expectedDisplay}"`)
        console.log('- 而不是: "父任务ID: ' + parentTask.id)
        
      } else {
        console.log('❌ 父任务ID记录不正确')
      }
    } else {
      console.log('❌ 未找到子任务创建活动记录')
    }
    
    // 更新子任务测试更新活动的显示
    console.log('\n🔄 测试子任务更新活动...')
    await dataService.updateTask(subTask.id, {
      title: '更新后的子任务标题'
    })
    
    const updatedActivityLogs = await dataService.getActivityLogs(100)
    const updateActivity = updatedActivityLogs.find(log => 
      log.entityId === subTask.id && log.type === 'task_updated'
    )
    
    if (updateActivity) {
      console.log('✅ 子任务更新活动记录找到')
      console.log('更新后的预期显示: `父任务: ' + parentTask.title + '`')
    } else {
      console.log('❌ 未找到子任务更新活动记录')
    }
    
    // 完成子任务测试完成活动的显示
    console.log('\n✅ 测试子任务完成活动...')
    await dataService.updateTask(subTask.id, {
      completed: true
    })
    
    const completedActivityLogs = await dataService.getActivityLogs(100)
    const completeActivity = completedActivityLogs.find(log => 
      log.entityId === subTask.id && log.type === 'task_completed'
    )
    
    if (completeActivity) {
      console.log('✅ 子任务完成活动记录找到')
      console.log('完成时的预期显示: `父任务: ' + parentTask.title + '`')
    } else {
      console.log('❌ 未找到子任务完成活动记录')
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error)
  }
}

// 导出测试函数供手动调用
export { testParentTaskTitleDisplay }

// 如果直接运行此脚本，自动执行测试
if (typeof window !== 'undefined') {
  // 在浏览器环境中，可以通过控制台调用测试
  (window as any).testParentTaskTitleDisplay = testParentTaskTitleDisplay
  console.log('父任务标题显示测试脚本已加载，在浏览器控制台中运行 testParentTaskTitleDisplay() 来执行测试')
}