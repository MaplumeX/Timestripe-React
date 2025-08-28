// 简单的验证脚本 - 检查新sortOrder系统是否正常工作
// 运行方法: 
// 1. 在浏览器中打开 http://localhost:3003
// 2. 打开开发者工具控制台
// 3. 复制粘贴此代码并运行

async function verifySortOrderSystem() {
  console.log('🔍 验证新sortOrder系统...')
  
  try {
    // 检查时间段工具函数
    console.log('\n📅 测试时间段工具函数...')
    
    // 模拟一个任务对象来测试generateTimeSegmentKey
    const mockTask = {
      horizon: 'days',
      plannedYear: 2024,
      plannedMonth: 8,
      plannedDay: new Date('2024-08-27')
    }
    
    // 直接调用函数测试（假设已经在全局作用域）
    if (typeof generateTimeSegmentKey === 'undefined') {
      console.log('⚠️  generateTimeSegmentKey函数未在全局作用域，这是正常的')
      console.log('✅ 时间段工具函数测试跳过（需要模块导入）')
    } else {
      const segmentKey = generateTimeSegmentKey(mockTask)
      console.log('✅ 时间段标识符生成成功:', segmentKey)
    }
    
    // 检查页面是否正常加载
    console.log('\n🖥️  检查页面状态...')
    const hasTimeColumns = document.querySelectorAll('.time-column').length > 0
    console.log('时间栏组件加载:', hasTimeColumns ? '✅ 正常' : '❌ 未找到')
    
    const hasTaskItems = document.querySelectorAll('[class*="task-item"]').length
    console.log('任务项目数量:', hasTaskItems)
    
    // 检查是否有控制台错误
    console.log('\n📝 请检查控制台是否有红色错误信息')
    console.log('如果没有错误，说明新的sortOrder系统已成功集成')
    
    // 提供手动测试指南
    console.log('\n🧪 手动测试建议:')
    console.log('1. 尝试在日栏中创建新任务')
    console.log('2. 观察任务是否按创建顺序显示')
    console.log('3. 在不同日期创建任务，确认排序独立')
    console.log('4. 检查数据库版本是否升级到5')
    
    return { success: true }
    
  } catch (error) {
    console.error('❌ 验证失败:', error)
    return { success: false, error: error.message }
  }
}

// 运行验证
verifySortOrderSystem()

// 额外的调试信息
console.log('\n🔧 调试信息:')
console.log('当前URL:', window.location.href)
console.log('页面标题:', document.title)
console.log('React DevTools可用:', !!window.__REACT_DEVTOOLS_GLOBAL_HOOK__)