[根目录](../../../CLAUDE.md) > [src](../../) > [components](../) > **progress**

# 进度追踪模块

## 模块职责

进度追踪模块提供全面的活动监控和数据分析功能，帮助用户了解任务执行历史、时间投入分布和工作模式。通过可视化的时间线展示和灵活的过滤系统，让用户深入了解自己的任务执行效率。

核心功能：
- **活动时间线**：按时间倒序显示所有任务操作历史
- **类型过滤**：支持按操作类型筛选（创建/完成/删除/更新）
- **时间范围过滤**：今天/本周/本月/自定义范围
- **任务快速编辑**：点击活动项可直接编辑关联任务
- **数据统计**：活动计数、完成率分析

## 入口与启动

### 主要入口点
- `ProgressView.tsx` - 进度视图主控制器
- `ActivityTimeline.tsx` - 活动时间线组件
- `components/ActivityItem.tsx` - 单个活动项显示
- `components/TimelineGroup.tsx` - 时间分组显示

### 组件层级关系
```
ProgressView
├── FilterMenu (类型过滤)
├── DateRangeMenu (时间范围过滤)
├── ActivityTimeline
│   └── TimelineGroup[]
│       └── ActivityItem[]
│           ├── 活动类型图标
│           ├── 任务标题（可点击编辑）
│           ├── 时间戳显示
│           └── 描述信息
└── TaskEditModal (编辑弹窗)
```

## 对外接口

### ProgressView Props
```typescript
// 无props，完全自包含的功能模块
export const ProgressView: React.FC = () => {}
```

### ActivityItem Props
```typescript
interface ActivityItemProps {
  activity: ActivityLog
  onTaskClick: (task: Task) => void
}
```

### TimelineGroup Props
```typescript
interface TimelineGroupProps {
  date: string
  activities: ActivityLog[]
  onTaskClick: (task: Task) => void
}
```

## 关键依赖与配置

### 内部依赖
- `../../contexts/DataContext` - 获取活动日志和任务数据
- `../../types/index.ts` - ActivityLog和Task类型定义
- `../../utils/dateFilters.ts` - 时间范围过滤工具
- `../common/TaskEditModal` - 任务编辑弹窗

### 过滤器配置
```typescript
// 活动类型过滤选项
const typeFilters = ['all', 'task_created', 'task_completed', 'task_deleted', 'task_updated']

// 时间范围过滤选项
const dateFilters = [
  { type: 'today', label: '今天', icon: '📅' },
  { type: 'thisWeek', label: '本周', icon: '📅' },
  { type: 'thisMonth', label: '本月', icon: '📅' },
  { type: 'last7days', label: '过去7天', icon: '📅' },
  { type: 'last30days', label: '过去30天', icon: '📅' },
  { type: 'custom', label: '自定义', icon: '📅' }
]
```

### 数据流设计
```typescript
// 数据获取流程
useEffect(() => {
  const loadActivities = async () => {
    // 1. 根据时间过滤器获取活动记录
    const data = await getActivityLogs(1000) // 最近1000条
    
    // 2. 应用类型过滤
    const typeFiltered = applyTypeFilter(data, typeFilter)
    
    // 3. 应用时间范围过滤
    const dateFiltered = applyDateFilter(typeFiltered, dateFilter)
    
    setFilteredActivities(dateFiltered)
  }
}, [typeFilter, dateFilter])
```

## 数据模型

### ActivityLog 实体结构
```typescript
interface ActivityLog {
  id: string
  type: 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  entityType: 'task' | 'subtask'
  entityId: string        // 关联任务ID
  title: string          // 任务标题快照
  description?: string   // 任务描述快照
  timestamp: Date        // 操作时间戳
  metadata?: {
    parentTaskId?: string  // 子任务场景下的父任务ID
    timeSpent?: number     // 未来功能：时间消耗
  }
}
```

### 时间分组逻辑
```typescript
// 按日期分组活动记录
const groupedActivities = activities.reduce((groups, activity) => {
  const dateKey = activity.timestamp.toDateString()
  if (!groups[dateKey]) {
    groups[dateKey] = []
  }
  groups[dateKey].push(activity)
  return groups
}, {} as Record<string, ActivityLog[]>)
```

## 测试与质量

### 当前测试状态
- 手动功能测试覆盖基础过滤功能
- 时间范围过滤器验证
- 活动记录展示准确性检查

### 性能考虑
- 活动日志分页加载（当前限制1000条）
- 时间分组的内存优化
- 大量活动时的虚拟化滚动（待实现）

### 已知问题
- 自定义时间范围选择器功能未完整实现
- 活动删除功能缺失
- 数据统计面板为占位符实现

## 常见问题 (FAQ)

### Q: 如何清理历史活动记录？
A: 当前版本暂无清理功能。建议未来添加：
- 按时间范围批量删除
- 自动清理超过N天的记录
- 导出后清理选项

### Q: 活动记录何时自动生成？
A: 在以下操作时自动记录：
- 创建任务/子任务 → task_created
- 完成/取消完成任务 → task_completed  
- 删除任务 → task_deleted
- 编辑任务标题/描述 → task_updated

### Q: 如何添加新的活动类型？
A: 需要同时修改：
1. `types/index.ts` 扩展ActivityLog.type
2. `DataService.ts` 在相应操作中记录新类型
3. `FilterMenu.tsx` 添加过滤选项
4. `ActivityItem.tsx` 添加对应图标和样式

### Q: 为什么活动记录显示任务标题而不是实时获取？
A: 采用快照设计，避免任务被删除后活动记录失效。同时提供历史状态追踪能力。

## 相关文件清单

```
src/components/progress/
├── ProgressView.tsx            # 主视图控制器
├── ActivityTimeline.tsx        # 时间线组件
├── FilterMenu.tsx             # 类型过滤菜单
├── DateRangeMenu.tsx          # 时间范围过滤
├── ProgressView.css           # 样式文件
├── components/
│   ├── ActivityItem.tsx       # 活动项组件
│   ├── ActivityItem.css       # 活动项样式
│   └── TimelineGroup.tsx      # 时间分组组件
```

### 代码统计
- **总行数**: 约600行
- **TypeScript**: 100%类型覆盖
- **组件数量**: 6个主要组件
- **样式文件**: 2个CSS文件

## 变更记录 (Changelog)

### 2025-08-30 - 当前状态
- ✅ 活动时间线基础功能完整
- ✅ 类型和时间范围过滤正常工作
- ✅ 任务编辑集成完善
- ✅ 时间分组显示优化

### 待改进项目
- 🔄 实现自定义时间范围选择器
- 🔄 添加活动记录删除功能
- 🔄 实现数据统计面板
- 🔄 添加活动记录导出功能
- 🔄 优化大量记录时的性能

---

*最后更新: 2025年08月30日 9:41:51*