[根目录](../../../CLAUDE.md) > [src](../../) > [components](../) > **task**

# 任务管理模块

## 模块职责

任务管理模块是 OpenHorizons 的核心业务逻辑模块，负责任务的完整生命周期管理。支持复杂的层级任务结构、实时编辑、智能排序和丰富的交互功能。

核心特性：
- **层级任务系统**：父子任务关系，支持无限嵌套
- **内联编辑**：双击即可编辑任务标题和描述
- **智能排序**：基于时间段的 sortOrder 系统
- **颜色标记**：自定义任务背景色，提升视觉识别
- **菜单操作**：丰富的右键菜单和快捷操作
- **性能优化**：React.memo、useCallback 等优化手段

## 入口与启动

### 主要入口点
- `TaskItem.tsx` - 任务显示和交互的核心组件（308行）
- `index.ts` - 模块统一导出入口
- `TaskMenu.tsx` - 任务操作菜单组件
- `TaskInlineEdit.tsx` - 内联编辑功能组件

### 组件层级关系
```
TaskItem (主任务)
├── TaskHierarchy Controls (层级控制)
├── Task Checkbox (完成状态)
├── Task Content (点击编辑)
├── TaskMenu (操作菜单)
│   ├── TaskColorPicker (颜色选择)
│   └── Menu Actions (编辑/删除/添加子任务)
├── Child TaskItems (递归子任务)
├── TaskInput (添加子任务输入框)
└── TaskEditModal (详细编辑弹窗)
```

### 关键Hooks集成
- `useTaskState` - 任务本地状态管理
- `useTaskActions` - 任务操作封装
- `useTaskHierarchy` - 层级管理逻辑

## 对外接口

### TaskItem Props
```typescript
interface TaskItemProps {
  task: Task                    // 任务数据对象
  onTaskUpdated?: () => void   // 任务更新回调
  showDate?: boolean           // 是否显示日期信息
  level?: number               // 层级深度（影响缩进）
  onTaskSwitch?: (task: Task) => void  // 任务切换回调
}
```

### 任务操作接口
```typescript
// TaskMenu 回调接口
interface TaskMenuCallbacks {
  onEdit: () => void
  onAddSubTask: () => void  
  onDelete: () => void
  onColorChange: (color: string) => void
}
```

### 层级管理接口
```typescript
// useTaskHierarchy 返回接口
interface TaskHierarchyState {
  hasChildren: boolean
  showChildren: boolean
  childTasks: Task[]
  loading: boolean
  showAddSubTaskInput: boolean
  toggleChildrenVisibility: () => void
  toggleAddSubTaskInput: () => void
  handleChildTaskUpdated: () => void
}
```

## 关键依赖与配置

### 内部依赖
- `../../types/index.ts` - Task 类型定义
- `../../hooks/task/` - 任务相关自定义 Hooks
- `../../contexts/DataContext` - 全局数据管理
- `../common/TaskInput` - 任务输入组件
- `../common/TaskEditModal` - 任务编辑弹窗

### 状态管理架构
```typescript
// 三层状态管理架构
1. 全局状态 (DataContext)
   ├── 任务数据 CRUD
   └── 活动日志记录

2. 组件状态 (useTaskState)  
   ├── UI 状态 ('idle' | 'editing' | 'loading')
   ├── 编辑表单状态
   ├── 菜单显示状态
   └── 颜色选择器状态

3. 操作封装 (useTaskActions)
   ├── 完成状态切换
   ├── 批量更新操作
   └── 删除操作
```

## 数据模型

### Task 实体结构
```typescript
interface Task extends BaseTask {
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
  
  // 层级管理字段
  parentId?: string        // 父任务ID
  childrenIds: string[]    // 子任务ID数组
  level: number           // 层级深度 (0=根任务)
  sortOrder: number       // 时间段内排序序号
  
  // 时间字段（递增精度设计）
  plannedYear: number         // 必选：年份
  plannedMonth?: number       // 可选：月级及以下精度
  plannedWeek?: number        // 可选：周级任务
  plannedDay?: Date          // 可选：日级任务
  
  // 基础字段
  backgroundColor?: string    // 自定义背景色
  completed: boolean         // 完成状态
  title: string             // 任务标题
  description?: string      // 任务描述
}
```

### 排序系统 (sortOrder)
```typescript
// 基于时间段的排序系统
// 同一时间段内的任务按 sortOrder 排序，而非层级排序
generateTimeSegmentKey(task: Task): string
// 例如: "days:2024-08-28", "weeks:2024-W34", "months:2024-08"

getMaxSortOrderInTimeSegment(timeSegmentKey: string): Promise<number>
// 获取时间段内最大排序号，新任务追加到末尾
```

## 测试与质量

### 当前测试状态
- **手动测试脚本**: `test-subtask-activity.js`, `test-parent-title-display.js`
- **排序系统测试**: `test-new-sortorder.js`, `SORTORDER_TEST_GUIDE.md`
- **数据迁移测试**: `test-migration.js`, `verify-sortorder.js`

### 性能优化措施
```typescript
// 1. 组件层级优化
export const TaskItem = React.memo(({ task, onTaskUpdated, ... }) => {
  // 仅在关键依赖变化时重渲染
}, (prevProps, nextProps) => {
  return prevProps.task.id === nextProps.task.id &&
         prevProps.task.title === nextProps.task.title // ...
})

// 2. 事件处理优化  
const handleToggleComplete = useCallback(async () => {
  // 避免每次渲染创建新函数
}, [taskActions, actions])

// 3. 状态更新优化
const handleInlineEditSave = useCallback(async () => {
  // 批量更新减少重渲染
  await taskActions.updateBatch({
    title: state.editTitle.trim(),
    description: state.editDescription.trim() || undefined
  })
}, [taskActions, actions, state.editTitle, state.editDescription])
```

### 已知技术债务
- 错误边界组件缺失
- 大量子任务时的虚拟化滚动
- 拖拽排序功能未实现
- 单元测试覆盖不足

## 常见问题 (FAQ)

### Q: 如何添加新的任务操作？
A: 需要同时修改：
1. `TaskMenu.tsx` 添加新的菜单项
2. `useTaskActions.ts` 添加对应操作方法
3. `TaskItem.tsx` 添加事件处理函数
4. `DataService.ts` 实现后端逻辑（如需要）

### Q: 层级任务的深度限制是多少？
A: 理论上无限制，但实际建议不超过5层。超过3层的嵌套会影响用户体验和性能。

### Q: sortOrder 系统如何工作？
A: 新系统基于时间段而非层级：
- 同一天内的所有任务（包括子任务）共享sortOrder空间
- 新任务总是添加到时间段的末尾 (maxSortOrder + 1)
- 未来支持拖拽重排序时，会重新分配sortOrder

### Q: 如何自定义任务颜色？
A: 鼠标悬停任务菜单中的颜色图标，会显示颜色选择器。选择颜色后立即保存到 `backgroundColor` 字段。

### Q: 内联编辑如何触发？
A: 双击任务内容区域，或者通过任务菜单选择"编辑"。内联编辑支持标题和描述的快速修改。

## 相关文件清单

```
src/components/task/
├── TaskItem.tsx            # 核心任务组件（308行）
├── index.ts               # 模块导出入口
├── TaskMenu.tsx           # 任务操作菜单
├── TaskInlineEdit.tsx     # 内联编辑组件
├── TaskColorPicker.tsx    # 颜色选择器
└── TaskHierarchy.tsx      # 层级管理逻辑

src/hooks/task/            # 任务相关Hooks
├── index.ts              # Hooks导出入口
├── useTaskActions.ts     # 任务操作封装（85行）
├── useTaskState.ts       # 任务状态管理
├── useTaskHierarchy.ts   # 层级管理
├── useOptimizedUpdates.ts # 性能优化
├── useTaskCache.ts       # 数据缓存
└── useMenuPosition.ts    # 菜单定位
```

### 代码统计
- **总行数**: 约1500行
- **TypeScript**: 100%类型覆盖
- **组件数量**: 6个主要组件 + 7个Hook
- **测试文件**: 5个手动测试脚本

## 变更记录 (Changelog)

### 2025-08-28 - 当前版本
- ✅ 核心任务管理功能完整
- ✅ 层级任务系统稳定运行  
- ✅ sortOrder 时间段排序系统已迁移
- ✅ 内联编辑和菜单操作完善
- ✅ 性能优化措施已实施
- ✅ 颜色标记功能正常工作

### 待改进项目
- 🔄 添加拖拽重排序功能
- 🔄 实现任务搜索和过滤
- 🔄 添加任务模板功能
- 🔄 完善错误处理机制
- 🔄 建立单元测试覆盖
- 🔄 实现大量任务时的虚拟化滚动

---

*最后更新: 2025年08月28日 22:28:32*