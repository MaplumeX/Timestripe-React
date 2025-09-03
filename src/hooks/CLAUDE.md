[根目录](../../CLAUDE.md) > [src](../) > **hooks**

# Hooks 模块 - 自定义React钩子

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化钩子模块文档

## 模块职责

Hooks模块提供Timestripe React应用的自定义React钩子，封装复杂的业务逻辑和状态管理。主要包含任务操作钩子、拖拽处理钩子、数据优化钩子和UI状态钩子，为组件提供可复用的逻辑抽象和性能优化方案。

## 入口与启动

**模块组织结构**:
```
hooks/
├── task/           # 任务相关钩子
│   ├── index.ts    # 任务钩子导出索引
│   ├── useTaskActions.ts
│   ├── useTaskState.ts
│   └── ...
├── useContainerTasks.ts
├── useViewDragHandling.ts
└── ...
```

**使用模式**:
```typescript
// 从task子模块导入
import { useTaskActions, useTaskCollapseState } from '../hooks/task'

// 从根模块导入
import { useViewDragHandling, useSortState } from '../hooks'
```

## 对外接口

### 任务管理钩子 (task/)

**useTaskActions** - 任务操作逻辑
```typescript
interface TaskActionsReturn {
  createTask: (data: TaskInput) => Promise<void>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  toggleComplete: (task: Task) => Promise<void>
  duplicateTask: (task: Task) => Promise<void>
}
```

**useTaskCollapseState** - 任务折叠状态管理
```typescript
interface CollapseStateReturn {
  collapsedTasks: Set<string>
  toggleCollapse: (taskId: string) => void
  isCollapsed: (taskId: string) => boolean
  expandAll: () => void
  collapseAll: () => void
}
```

**useTaskHierarchy** - 任务层级处理
```typescript
interface HierarchyReturn {
  getTaskLevel: (taskId: string) => number
  getChildTasks: (taskId: string) => Task[]
  canMoveToParent: (taskId: string, parentId?: string) => boolean
  moveTaskToParent: (taskId: string, parentId?: string) => Promise<void>
}
```

**useOptimizedData** - 数据性能优化
```typescript
interface OptimizedDataReturn {
  filteredTasks: Task[]
  sortedTasks: Task[]
  groupedTasks: Record<string, Task[]>
  loading: boolean
  refresh: () => Promise<void>
}
```

### 拖拽交互钩子

**useViewDragHandling** - 视图拖拽处理
```typescript
interface ViewDragReturn {
  previewContainerTasks: Record<string, Task[]>
  activeTask: Task | null
  dropAnimation: DropAnimation | null
  handleDragStart: (event: DragStartEvent) => void
  handleDragOver: (event: DragOverEvent) => void
  handleDragEnd: (event: DragEndEvent) => void
}
```

**useHorizonsSortHandling** - 时间地平线排序处理
```typescript
interface SortHandlingReturn {
  handleSortChange: (column: string, type: SortType, direction: SortDirection) => void
  previewSort: (column: string, type: SortType, direction: SortDirection) => void
  resetSort: (column: string) => void
}
```

### UI状态管理钩子

**useSortState** - 排序状态管理
```typescript
interface SortStateReturn {
  sortType: SortType
  sortDirection: SortDirection
  handleSortChange: (type: SortType, direction?: SortDirection) => void
  resetSort: () => void
}
```

**useContainerTasks** - 容器任务管理
```typescript
interface ContainerTasksReturn {
  containerTasks: Record<string, Task[]>
  updateContainerTasks: (containerId: string, tasks: Task[]) => void
  refreshContainer: (containerId: string) => Promise<void>
}
```

## 关键依赖与配置

### 外部依赖
- `@dnd-kit/core` - 拖拽事件类型和工具
- `react` - React Hooks API
- `contexts/` - DataContext和SettingsContext

### 内部依赖
- `utils/` - 工具函数库，特别是排序和时间处理
- `types/` - 完整的类型定义
- `services/DataService` - 数据操作服务

### 性能优化策略
- `useMemo` 缓存计算密集型结果
- `useCallback` 避免函数重新创建
- 防抖处理频繁操作
- 增量更新减少重渲染

## 数据模型

### Hook参数和返回值类型

**通用参数模式**:
```typescript
// 配置型参数
interface HookConfig {
  enabled?: boolean
  debounceMs?: number
  cacheSize?: number
}

// 依赖注入型参数  
interface HookDeps {
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refreshData: () => Promise<void>
  containerTasks: Record<string, Task[]>
}
```

**状态管理模式**:
```typescript
// 本地状态 + Context状态结合
const useTaskActions = () => {
  const { updateTask, refreshData } = useData() // Context
  const [loading, setLoading] = useState(false) // 本地状态
  const [error, setError] = useState<string | null>(null)
  
  // 操作逻辑...
}
```

### 缓存和优化机制

**useOptimizedData缓存策略**:
- 使用Map缓存计算结果
- 依赖变更时自动失效缓存
- 支持配置缓存大小限制

**拖拽预览优化**:
- 预计算拖拽目标位置
- 视觉反馈与数据更新分离
- 支持拖拽取消回滚

## 测试与质量

**当前状态**: 无专门的Hook测试

**建议测试方法**:
- 使用 `@testing-library/react-hooks` 测试Hook逻辑
- Mock Context和外部依赖
- 测试异步操作和错误处理
- 验证性能优化效果

**关键测试场景**:
1. **任务操作**: CRUD操作的状态变更和副作用
2. **拖拽逻辑**: 拖拽事件处理和预览状态
3. **性能优化**: 缓存机制和重渲染控制
4. **错误处理**: 异常情况的状态恢复
5. **内存泄漏**: Hook清理和订阅管理

## 常见问题 (FAQ)

### Q: 如何创建新的自定义Hook？
A: 
1. 确定Hook的职责范围和抽象层级
2. 定义清晰的参数和返回值接口
3. 使用适当的React Hooks API
4. 考虑性能优化和错误处理
5. 添加到对应的子模块并导出

### Q: 拖拽Hook是如何工作的？
A: 
- 监听 `@dnd-kit` 的拖拽事件
- 维护预览状态 (`previewContainerTasks`)
- 计算拖拽目标和时间上下文
- 执行数据更新和视觉反馈
- 支持跨时间维度拖拽

### Q: 任务折叠状态如何持久化？
A: 
- 使用 `useState` 管理折叠状态集合
- 可扩展为使用localStorage持久化
- 支持全展开/全折叠操作
- 与任务层级显示逻辑集成

### Q: 如何优化Hook的性能？
A: 
- 合理使用 `useMemo` 和 `useCallback`
- 避免在Hook内部创建不必要的对象
- 使用防抖处理频繁操作
- 考虑将大型Hook拆分为更小的Hook

## 相关文件清单

### 任务管理钩子 (task/)

**index.ts** - 任务钩子导出索引
- 统一导出所有任务相关钩子
- 便于其他模块批量引用

**useTaskActions.ts** - 任务操作钩子
- 封装任务CRUD操作
- 统一错误处理和加载状态
- 与DataContext集成

**useTaskState.ts** - 任务状态管理
- 本地任务状态缓存
- 状态同步和更新逻辑

**useTaskCollapseState.ts** - 任务折叠状态
- 管理任务层级展开/折叠
- 支持批量操作
- 与任务层级显示集成

**useTaskHierarchy.ts** - 任务层级处理
- 层级关系计算和验证
- 支持任务移动操作
- 层级约束检查

**useOptimizedData.ts** - 数据优化钩子
- 数据缓存和性能优化
- 计算密集型操作优化
- 减少不必要的重渲染

**useTaskCache.ts** - 任务缓存管理
- 任务数据缓存策略
- 缓存失效和更新机制

### 拖拽和交互钩子

**useViewDragHandling.ts** - 视图拖拽处理
- 跨时间维度拖拽逻辑
- 预览状态管理
- 与排序功能集成

**useHorizonsSortHandling.ts** - 时间地平线排序
- 多列排序状态管理
- 排序预览和应用
- 与设置上下文集成

**useContainerTasks.ts** - 容器任务管理
- 按容器组织任务数据
- 容器间任务移动
- 任务筛选和分组

### UI状态钩子

**useSortState.ts** - 排序状态管理
- 排序类型和方向管理
- 排序状态持久化
- 排序逻辑抽象

**useMenuPosition.ts** - 菜单位置计算
- 上下文菜单位置计算
- 视口边界检测
- 响应式位置调整

---

*本文档详细介绍了Hooks模块的设计理念和实现细节，为AI理解和维护自定义Hook逻辑提供完整参考。*