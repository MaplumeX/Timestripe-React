// 验证子任务层级排序修复效果的测试脚本
// 在浏览器控制台中运行此脚本

async function testSubTaskHierarchicalSorting() {
  console.log('🧪 测试子任务层级排序修复效果...')
  
  try {
    const { dataService } = await import('./src/services/DataService.js')
    
    // 清理：删除所有现有任务（可选，用于干净测试）
    console.log('\n🧹 选择性清理现有数据...')
    // 取消注释下面的行来清理现有数据
    // await dataService.deleteAllTasks() // 如果有这个方法
    
    // 测试1: 创建父任务A
    console.log('\n📋 步骤1: 创建父任务A')
    const parentTaskA = await dataService.createTask({
      title: '父任务A - 测试层级排序',
      description: '用于测试子任务层级排序的父任务',
      completed: false,
      backgroundColor: '#ff6b6b',
      plannedYear: 2024,
      plannedMonth: 8,
      plannedDay: new Date('2024-08-27'),
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0,
      horizon: 'days'
    })
    console.log(`✅ 创建父任务A成功，ID: ${parentTaskA.id}，sortOrder: ${parentTaskA.sortOrder}`)
    
    // 测试2: 为父任务A创建子任务
    console.log('\n👶 步骤2: 为父任务A创建子任务')
    const subTaskA1 = await dataService.createSubTask(parentTaskA.id, {
      title: '子任务A1',
      description: '父任务A的第一个子任务',
      completed: false,
      backgroundColor: '#4ecdc4',
      childrenIds: [],
      horizon: 'days'
    })
    console.log(`✅ 创建子任务A1，sortOrder: ${subTaskA1.sortOrder}（期望：0）`)
    
    const subTaskA2 = await dataService.createSubTask(parentTaskA.id, {
      title: '子任务A2', 
      description: '父任务A的第二个子任务',
      completed: false,
      backgroundColor: '#45b7d1',
      childrenIds: [],
      horizon: 'days'
    })
    console.log(`✅ 创建子任务A2，sortOrder: ${subTaskA2.sortOrder}（期望：1）`)
    
    // 测试3: 创建父任务B
    console.log('\n📋 步骤3: 创建父任务B')
    const parentTaskB = await dataService.createTask({
      title: '父任务B - 测试独立排序',
      description: '用于验证不同父任务的子任务独立排序',
      completed: false,
      backgroundColor: '#f39c12',
      plannedYear: 2024,
      plannedMonth: 8,
      plannedDay: new Date('2024-08-27'),
      parentId: undefined,
      childrenIds: [],
      level: 0,
      sortOrder: 0,
      horizon: 'days'
    })
    console.log(`✅ 创建父任务B成功，ID: ${parentTaskB.id}，sortOrder: ${parentTaskB.sortOrder}`)
    
    // 测试4: 为父任务A再创建一个子任务
    console.log('\n👶 步骤4: 为父任务A创建第三个子任务')
    const subTaskA3 = await dataService.createSubTask(parentTaskA.id, {
      title: '子任务A3',
      description: '父任务A的第三个子任务', 
      completed: false,
      backgroundColor: '#9b59b6',
      childrenIds: [],
      horizon: 'days'
    })
    console.log(`✅ 创建子任务A3，sortOrder: ${subTaskA3.sortOrder}（期望：2）`)
    
    // 测试5: 为父任务B创建子任务
    console.log('\n👶 步骤5: 为父任务B创建子任务')
    const subTaskB1 = await dataService.createSubTask(parentTaskB.id, {
      title: '子任务B1',
      description: '父任务B的第一个子任务',
      completed: false,
      backgroundColor: '#e74c3c',
      childrenIds: [],
      horizon: 'days'
    })
    console.log(`✅ 创建子任务B1，sortOrder: ${subTaskB1.sortOrder}（期望：0）`)
    
    const subTaskB2 = await dataService.createSubTask(parentTaskB.id, {
      title: '子任务B2',
      description: '父任务B的第二个子任务',
      completed: false,
      backgroundColor: '#2ecc71',
      childrenIds: [],
      horizon: 'days'
    })
    console.log(`✅ 创建子任务B2，sortOrder: ${subTaskB2.sortOrder}（期望：1）`)
    
    // 测试6: 验证子任务排序
    console.log('\n🔍 步骤6: 验证子任务排序结果')
    const childrenA = await dataService.getChildTasks(parentTaskA.id)
    const childrenB = await dataService.getChildTasks(parentTaskB.id)
    
    console.log('\n父任务A的子任务排序:')
    childrenA.forEach((child, index) => {
      const isCorrect = child.sortOrder === index
      console.log(`  ${index + 1}. ${child.title} - sortOrder: ${child.sortOrder} ${isCorrect ? '✅' : '❌'}`)
    })
    
    console.log('\n父任务B的子任务排序:')
    childrenB.forEach((child, index) => {
      const isCorrect = child.sortOrder === index
      console.log(`  ${index + 1}. ${child.title} - sortOrder: ${child.sortOrder} ${isCorrect ? '✅' : '❌'}`)
    })
    
    // 验证结果
    const aCorrect = childrenA.every((child, index) => child.sortOrder === index)
    const bCorrect = childrenB.every((child, index) => child.sortOrder === index)
    
    console.log('\n📊 测试结果:')
    console.log(`父任务A的子任务排序: ${aCorrect ? '✅ 正确' : '❌ 错误'}`)
    console.log(`父任务B的子任务排序: ${bCorrect ? '✅ 正确' : '❌ 错误'}`)
    
    if (aCorrect && bCorrect) {
      console.log('\n🎉 子任务层级排序修复成功！')
      console.log('✅ 每个父任务的子任务都从sortOrder=0开始递增')
      console.log('✅ 不同父任务的子任务排序相互独立')
    } else {
      console.log('\n❌ 子任务层级排序仍然存在问题')
      console.log('请检查DataService.createSubTask方法的实现')
    }
    
    return {
      parentTaskA: parentTaskA.id,
      parentTaskB: parentTaskB.id,
      childrenACorrect: aCorrect,
      childrenBCorrect: bCorrect,
      overallSuccess: aCorrect && bCorrect
    }
    
  } catch (error) {
    console.error('❌ 测试过程中发生错误:', error)
    return { error: error.message }
  }
}

// 运行测试
testSubTaskHierarchicalSorting().then(result => {
  console.log('\n📋 最终测试结果:', result)
}).catch(error => {
  console.error('❌ 测试失败:', error)
})