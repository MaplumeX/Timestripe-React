[根目录](../../../CLAUDE.md) > [src](../../) > [components](../) > **common**

# 通用组件模块

## 模块职责

通用组件模块提供跨模块复用的UI组件和交互功能，确保应用界面的一致性和代码复用效率。这些组件被各个功能模块广泛使用，是整个应用的UI基础设施。

核心组件：
- **任务输入**：标准化的任务创建输入框
- **任务编辑弹窗**：详细任务信息编辑界面
- **视图导航**：时间视图切换控制
- **设置管理**：全局设置配置界面
- **可排序任务项**：支持拖拽排序的任务组件

## 入口与启动

### 主要入口点
- `TaskInput.tsx` - 任务输入组件，用于创建新任务
- `TaskEditModal.tsx` - 任务编辑弹窗，提供详细编辑功能
- `ViewNavigation.tsx` - 视图导航控制组件
- `SettingsModal.tsx` - 设置管理弹窗
- `SortableTaskItem.tsx` - 可排序任务项组件

### 组件使用关系
```
TaskInput
├── 被 TaskItem 使用（添加子任务）
├── 被 各时间列 使用（创建任务）
└── 被 侧边栏 使用（快速添加）

TaskEditModal  
├── 被 TaskItem 使用（详细编辑）
├── 被 ProgressView 使用（从活动记录编辑）
└── 被 任务菜单 调用

ViewNavigation
├── 被 SecondarySidebar 使用
└── 提供视图切换控制

SortableTaskItem
├── 被 DnD Kit 集成
└── 支持拖拽排序功能
```

## 对外接口

### TaskInput Props
```typescript
interface TaskInputProps {
  placeholder?: string
  defaultHorizon?: 'hours' | 'days' | 'weeks' | 'months' | 'years'
  defaultDate?: Date
  parentTaskId?: string  // 用于创建子任务
  onTaskCreated?: (task: Task) => void
  onCancel?: () => void
  autoFocus?: boolean
}
```

### TaskEditModal Props
```typescript
interface TaskEditModalProps {
  task: Task | null
  isOpen: boolean
  onClose: () => void
  onSave: (id: string, updates: Partial<Task>) => Promise<void>
  onDelete?: (id: string) => Promise<void>
}
```

### ViewNavigation Props
```typescript
interface ViewNavigationProps {
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  module: ActiveModule
}
```

### SortableTaskItem Props
```typescript
interface SortableTaskItemProps {
  task: Task
  onTaskUpdated?: () => void
  showDate?: boolean
  level?: number
}
```

## 关键依赖与配置

### 内部依赖
- `../../contexts/DataContext` - 数据操作和状态管理
- `../../contexts/SettingsContext` - 用户设置获取
- `../../types/index.ts` - 类型定义
- `../../utils/taskTimeUtils` - 时间字段处理

### 外部依赖
- `@dnd-kit/core` - 拖拽功能支持
- `@dnd-kit/sortable` - 排序拖拽实现
- React Hook Form - 表单状态管理（TaskEditModal）

### 样式配置
- CSS Modules 模式
- 一致的设计系统（颜色、间距、字体）
- 响应式设计支持

## 数据模型

### TaskInput 状态管理
```typescript
interface TaskInputState {
  title: string
  description: string
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
  defaultDate: Date
  isSubmitting: boolean
}
```

### TaskEditModal 表单结构
```typescript
interface TaskEditForm {
  title: string
  description: string
  completed: boolean
  backgroundColor: string
  plannedYear: number
  plannedMonth?: number
  plannedWeek?: number  
  plannedDay?: Date
}
```

### 设置数据结构
```typescript
interface AppSettings {
  dateDisplayMode: 'chinese' | 'english'
  theme: 'light' | 'dark'  // 未来功能
  autoSave: boolean        // 未来功能
  notifications: boolean   // 未来功能
}
```

## 测试与质量

### 当前测试状态
- 通过功能模块的集成测试间接覆盖
- 任务输入和编辑流程手动验证
- 拖拽排序功能通过专门测试指南验证

### 质量保障措施
```typescript
// 1. 输入验证
const validateTaskInput = (title: string) => {
  if (!title.trim()) {
    throw new Error('任务标题不能为空')
  }
  if (title.length > 200) {
    throw new Error('任务标题过长')
  }
}

// 2. 错误边界
// 建议在每个通用组件外包装错误边界

// 3. 性能优化
export const TaskInput = React.memo(({ 
  placeholder, onTaskCreated, ... 
}) => {
  // 使用 useCallback 缓存事件处理函数
}, (prevProps, nextProps) => {
  // 浅比较优化重渲染
})
```

### 可访问性考虑
- 键盘导航支持
- ARIA标签完整性
- 颜色对比度合规
- 屏幕阅读器兼容性

## 常见问题 (FAQ)

### Q: 如何自定义TaskInput的样式？
A: TaskInput使用CSS类名，可以通过传递className prop或修改对应的CSS文件来自定义样式。

### Q: TaskEditModal支持哪些字段编辑？
A: 支持编辑所有Task字段：
- 基础信息：标题、描述、完成状态
- 时间字段：年/月/周/日（根据horizon）
- 视觉：背景颜色
- 层级：父任务关系（高级功能）

### Q: 如何在新模块中使用这些通用组件？
A: 直接导入使用：
```typescript
import { TaskInput, TaskEditModal } from '../common'
// 或具体导入
import { TaskInput } from '../common/TaskInput'
```

### Q: SortableTaskItem与TaskItem的区别？
A: SortableTaskItem是TaskItem的拖拽增强版本，集成了@dnd-kit的排序功能。在需要拖拽排序的场景使用SortableTaskItem。

## 相关文件清单

```
src/components/common/
├── TaskInput.tsx              # 任务输入组件
├── TaskEditModal.tsx          # 任务编辑弹窗
├── ViewNavigation.tsx         # 视图导航控制
├── SettingsModal.tsx          # 设置管理弹窗
└── SortableTaskItem.tsx       # 可排序任务项
```

### 代码统计
- **总行数**: 约800行
- **TypeScript**: 100%类型覆盖
- **组件数量**: 5个核心组件
- **复用度**: 高（被多个模块使用）

## 变更记录 (Changelog)

### 2025-08-30 - 当前状态
- ✅ 核心通用组件功能完整
- ✅ 任务输入和编辑流程稳定
- ✅ 拖拽排序集成完成
- ✅ 设置管理基础实现

### 待改进项目
- 🔄 添加错误边界组件
- 🔄 完善可访问性支持
- 🔄 实现组件故事书（Storybook）
- 🔄 添加单元测试覆盖
- 🔄 主题系统集成

---

*最后更新: 2025年08月30日 9:41:51*