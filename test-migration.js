// 测试sortOrder迁移功能
// 在浏览器控制台中运行

async function testSortOrderMigration() {
  console.log('🔄 测试sortOrder迁移功能...')
  
  try {
    const { needsSortOrderMigration, migrateSortOrderToTimeSegmentBased, validateSortOrderMigration } = await import('./src/utils/sortOrderMigration.js')
    
    console.log('\n1️⃣ 检查是否需要迁移...')
    const needsMigration = await needsSortOrderMigration()
    console.log('需要迁移:', needsMigration)
    
    if (needsMigration) {
      console.log('\n2️⃣ 开始执行迁移...')
      await migrateSortOrderToTimeSegmentBased()
      
      console.log('\n3️⃣ 验证迁移结果...')
      const isValid = await validateSortOrderMigration()
      console.log('迁移验证结果:', isValid ? '✅ 成功' : '❌ 失败')
    } else {
      console.log('✅ 不需要迁移，数据已是最新格式')
    }
    
  } catch (error) {
    console.error('❌ 迁移测试失败:', error)
  }
}

// 运行迁移测试
testSortOrderMigration()