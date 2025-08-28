# sortOrder 栏内排序系统 - 测试指南

## 🚀 系统概述

新的sortOrder系统现在按**时间段**而不是**层级关系**来维护任务排序：

- **Days栏**: 每个具体日期（如8月27日）内的任务独立排序
- **Weeks栏**: 每个具体周（如2024年第34周）内的任务独立排序  
- **Months栏**: 每个具体月（如2024年8月）内的任务独立排序
- **Years栏**: 每个具体年（如2024年）内的任务独立排序

## 🧪 手动测试步骤

### 1. 基础功能测试

1. **打开应用**: http://localhost:3003
2. **创建同日任务**: 在Days栏的同一天创建3-4个任务
3. **观察排序**: 新任务应该按创建顺序显示（sortOrder: 0, 1, 2...）
4. **检查独立性**: 切换到其他日期，创建任务，观察排序从0开始

### 2. 跨时间段测试

1. **不同日期**: 在8月27日和8月28日各创建几个任务
2. **验证独立**: 每个日期的任务排序都应该从0开始
3. **切换查看**: 在日期间切换，确认每个日期的任务顺序保持正确

### 3. 子任务测试

1. **创建主任务**: 在某天创建一个主任务
2. **添加子任务**: 为该任务添加2-3个子任务
3. **观察排序**: 子任务应该也参与该时间段的排序（不再是层级内排序）

### 4. 数据迁移测试

在浏览器控制台运行以下代码测试迁移：

```javascript
// 检查是否需要迁移
import('./src/utils/sortOrderMigration.js').then(async ({ needsSortOrderMigration }) => {
  const needs = await needsSortOrderMigration()
  console.log('需要迁移:', needs)
})
```

## 🔍 预期行为

### ✅ 正确行为

- 同一天内的任务按sortOrder顺序显示
- 不同天的任务排序互不影响  
- 新任务总是添加到当天任务的最后
- 子任务参与时间段排序而不是层级排序
- 页面刷新后排序保持不变

### ❌ 问题指示

- 任务显示顺序混乱
- 新任务出现在错误位置
- 不同日期的任务排序相互影响
- 控制台出现sortOrder相关错误
- 数据库升级失败

## 🛠️ 调试工具

### 控制台检查

```javascript
// 查看数据库版本
console.log('IndexedDB版本应该是5')

// 检查时间段任务
import('./src/services/DataService.js').then(async ({ dataService }) => {
  const tasks = await dataService.getTasksInTimeSegment('days:2024-08-27')
  console.log('8月27日的任务:', tasks)
})
```

### 数据验证

```javascript
// 验证迁移结果
import('./src/utils/sortOrderMigration.js').then(async ({ validateSortOrderMigration }) => {
  const isValid = await validateSortOrderMigration()
  console.log('数据验证:', isValid ? '✅通过' : '❌失败')
})
```

## 📊 性能指标

新系统应该提供：

- **更直观的排序**: 用户可直接控制每天任务的显示顺序
- **更好的性能**: 查询和排序限制在具体时间段内
- **更强的扩展性**: 支持未来的拖拽重排序功能

## 🔄 回滚方案

如果发现问题，可以：

1. **数据库回滚**: 清除IndexedDB数据重新开始
2. **代码回滚**: 恢复到之前的层级排序实现
3. **混合模式**: 保留新代码但使用旧的排序逻辑

## 📝 反馈收集

测试时请记录：

- ✅ 哪些功能工作正常
- ❌ 发现的任何问题或异常行为  
- 💡 用户体验改进建议
- 🐛 控制台错误信息

测试完成后，新的sortOrder系统应该提供更直观、更灵活的任务排序体验！