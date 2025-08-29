/**
 * 跨列拖拽功能问题诊断和测试指南
 */

# 跨列拖拽功能测试和调试

## 当前状态
✅ 已实现跨列拖拽基础架构
✅ 添加了详细的调试日志
✅ TypeScript编译通过
✅ 开发服务器正常运行

## 测试步骤

### 1. 打开应用
- 访问 http://localhost:3001
- 确保在Dashboard视图（显示4个时间列：Day/Week/Month/Year）

### 2. 打开浏览器开发者工具
- 按F12打开开发者工具
- 切换到Console标签页
- 清空控制台输出

### 3. 观察初始化日志
应该看到以下日志输出：
```
Generated container IDs: {
  day: "day-2025-08-29",
  week: "week-2025-34", 
  month: "month-2025-8",
  year: "year-2025"
}

Container tasks: {
  "day-2025-08-29": [...],
  "week-2025-34": [...],
  "month-2025-8": [...], 
  "year-2025": [...]
}
```

### 4. 创建测试任务
- 在Day列中添加一个测试任务（如："测试任务1"）
- 在Week列中添加一个测试任务（如："测试任务2"）
- 刷新页面确认任务正确显示

### 5. 测试拖拽启动
- 将鼠标悬停在Day列的任务上
- 开始拖拽任务
- 观察控制台输出，应该看到：
```
Drag started: [任务ID]
```

### 6. 测试拖拽悬停
- 将任务拖拽到Week列上方
- 观察控制台输出，应该看到：
```
Drag over: {
  active: "[任务ID]",
  over: "[容器ID或任务ID]", 
  activeContainer: "day-2025-08-29",
  overContainer: "week-2025-34"
}
Valid cross-column move detected
```

### 7. 测试拖拽结束
- 将任务放置到Week列中
- 观察控制台输出，应该看到：
```
Drag end - Active container: day-2025-08-29 Over container: week-2025-34
Moving task across columns: {
  task: "测试任务1",
  from: "day-2025-08-29", 
  to: "week-2025-34"
}
Time field updates: {
  horizon: "weeks",
  plannedDay: undefined,
  plannedWeek: 34,
  plannedMonth: 8,
  plannedYear: 2025
}
```

## 常见问题和解决方法

### 问题1：拖拽无法启动
**症状**：鼠标拖拽任务时没有拖拽效果，无控制台输出
**可能原因**：
- SortableTaskItem组件配置问题
- DndContext传感器配置问题
**解决方法**：
- 检查任务是否用SortableTaskItem包装
- 确认containerId正确传递

### 问题2：拖拽到目标区域无响应  
**症状**：能拖拽但放置到其他列无效果
**可能原因**：
- useDroppable配置问题
- 容器ID不匹配
**解决方法**：
- 检查每个时间列的useDroppable配置
- 验证containerId是否正确设置

### 问题3：over.id不是容器ID
**症状**：控制台显示over.id是任务ID而不是容器ID
**可能原因**：
- 拖拽到任务上而不是空白区域
- SortableContext ID设置问题
**解决方法**：
- 拖拽到列的空白区域
- 确认SortableContext设置了正确的id属性

### 问题4：时间字段更新失败
**症状**：任务移动后时间字段没有正确更新
**可能原因**：
- updateTaskTimeFields函数逻辑错误
- 数据库更新失败
**解决方法**：
- 检查控制台中的错误信息
- 验证时间字段转换逻辑

## 调试技巧

### 1. 检查容器设置
在浏览器控制台中运行：
```javascript
// 检查容器DOM元素
document.querySelectorAll('[data-rbd-droppable-context-id]')

// 检查DndContext
window.containerIds = // 从HorizonsDashboard组件获取
```

### 2. 手动验证拖拽事件
```javascript
// 监听所有拖拽事件
window.addEventListener('dragstart', (e) => console.log('HTML5 drag start:', e.target))
window.addEventListener('dragend', (e) => console.log('HTML5 drag end:', e.target))
```

### 3. 检查React组件状态
使用React DevTools：
1. 找到HorizonsDashboard组件
2. 检查containerIds、containerTasks、activeTaskId状态
3. 监控状态变化

## 预期修复

如果发现问题，可能需要调整：

1. **容器识别逻辑**：修改handleDragEnd中的over容器识别
2. **拖拽区域设置**：调整useDroppable和SortableContext配置  
3. **事件处理顺序**：优化拖拽事件的处理流程
4. **数据同步**：确保任务数据正确更新和刷新

## 成功指标

✅ 控制台显示完整的拖拽生命周期日志
✅ 任务能够从一个时间列拖拽到另一个时间列
✅ 任务的时间字段正确更新
✅ 页面刷新后任务在正确的列中显示
✅ 没有JavaScript错误

---

*请按照此指南进行测试，并记录遇到的任何问题和控制台输出*