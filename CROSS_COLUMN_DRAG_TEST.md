/**
 * 跨列拖拽功能测试指南
 */

# 跨列拖拽测试步骤

## 测试环境
- 开发服务器：http://localhost:3001
- 测试视图：Dashboard视图（显示4列：Day/Week/Month/Year）

## 基础功能测试

### 1. 拖拽启动测试
- [ ] 鼠标悬停在任务卡片上，光标变为拖拽手型
- [ ] 开始拖拽时，任务卡片变为半透明状态
- [ ] DragOverlay显示拖拽预览卡片

### 2. 跨列拖拽测试
- [ ] 从Day列拖拽任务到Week列
- [ ] 从Day列拖拽任务到Month列  
- [ ] 从Day列拖拽任务到Year列
- [ ] 从Week列拖拽任务到Month列
- [ ] 从Week列拖拽任务到Year列
- [ ] 从Month列拖拽任务到Year列

### 3. 时间字段更新验证
测试任务从日列拖拽到周列后：
- [ ] 任务的horizon字段从'days'变为'weeks'
- [ ] plannedDay字段被清除
- [ ] plannedWeek字段正确设置
- [ ] plannedMonth和plannedYear保持一致

### 4. 视觉反馈测试
- [ ] 拖拽过程中目标列有高亮显示
- [ ] DragOverlay跟随鼠标移动
- [ ] 放置成功后任务出现在目标列
- [ ] 放置失败时任务返回原位置

## 边界情况测试

### 1. 无效拖拽测试
- [ ] 拖拽到相同列应无效果
- [ ] 拖拽到非拖拽区域应返回原位置
- [ ] 拖拽到无效目标应有错误处理

### 2. 数据一致性测试
- [ ] 跨列移动后数据库正确更新
- [ ] 页面刷新后任务在正确位置
- [ ] 任务层级关系保持完整

### 3. 性能测试
- [ ] 大量任务时拖拽响应流畅
- [ ] 连续快速拖拽无异常
- [ ] 内存使用正常，无内存泄漏

## 调试工具

### 浏览器控制台检查
```javascript
// 检查容器ID生成
console.log('Container IDs:', window.containerIds)

// 检查任务数据结构
console.log('Tasks:', window.tasks)

// 监听拖拽事件
window.addEventListener('dragend', (e) => {
  console.log('Drag ended:', e.target)
})
```

### 开发者工具检查
1. 打开React DevTools
2. 查找HorizonsDashboard组件
3. 检查containerIds state
4. 验证activeTaskId变化
5. 观察任务数据更新

## 预期结果

### 成功指标
- ✅ 所有跨列拖拽操作成功完成
- ✅ 任务时间字段正确转换
- ✅ 数据库数据持久化保存
- ✅ UI反馈流畅自然
- ✅ 无控制台错误或警告

### 失败排查
如果拖拽失败，检查以下项：
1. containerId是否正确传递
2. useDroppable是否正确设置
3. DndContext事件处理是否工作
4. 时间字段转换逻辑是否正确
5. 数据更新操作是否成功

## 高级测试

### 1. 子任务测试
- [ ] 父任务拖拽时子任务是否跟随
- [ ] 子任务能否独立拖拽
- [ ] 层级关系是否保持

### 2. 批量拖拽测试
- [ ] 选中多个任务拖拽（未来功能）
- [ ] Shift+选择范围拖拽（未来功能）

### 3. 撤销重做测试
- [ ] Ctrl+Z撤销拖拽操作（未来功能）
- [ ] Ctrl+Y重做拖拽操作（未来功能）

---

*测试完成后请记录结果和发现的问题*