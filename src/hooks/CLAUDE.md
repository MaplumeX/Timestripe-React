[根目录](../../CLAUDE.md) > [src](../) > **hooks**

# 任务相关Hooks模块

## 模块职责

任务相关Hooks模块提供完整的任务状态管理、操作封装和性能优化功能。通过React Hooks模式将复杂的任务逻辑进行合理拆分，提供可复用、易测试的状态管理方案。

核心职责：
- **状态管理**：任务UI状态、编辑状态、加载状态管理
- **操作封装**：任务CRUD操作的Hook化封装
- **性能优化**：缓存、批量更新、重渲染优化
- **层级管理**：父子任务关系的状态管理
- **交互增强**：菜单定位、拖拽支持等UI交互逻辑

## 入口与启动

### 主要入口点
- `index.ts` - 统一导出入口，提供所有任务相关Hook
- `useTaskActions.ts` - 任务操作封装，核心业务逻辑Hook
- `useTaskState.ts` - 任务UI状态管理
- `useTaskHierarchy.ts` - 层级任务管理逻辑

### Hook依赖关系
```
useTaskActions (核心操作层)
├── 依赖 DataContext
├── 封装所有CRUD操作
└── 提供批量更新能力

useTaskState (UI状态层)
├── 管理编辑状态
├── 控制菜单显示
└── 处理加载状态

useTaskHierarchy (层级管理层)
├── 使用 useTaskActions
├── 管理子任务显示/隐藏
└── 处理层级相关状态

useOptimizedUpdates (性能优化层)
├── 批量更新优化
├── 防抖处理
└── 重渲染控制
```

## 对外接口

### useTaskActions 接口
```typescript
interface UseTaskActionsReturn {
  // 基础操作
  toggleComplete: (task: Task) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  updateBatch: (updates: Partial<Task>) => Promise<void>
  
  // 层级操作
  createSubTask: (taskData: CreateTaskData) => Promise<Task>
  moveToParent: (newParentId?: string) => Promise<void>
  
  // 状态
  isLoading: boolean
  error: string | null
}
```

### useTaskState 接口
```typescript
interface UseTaskStateReturn {
  // 编辑状态
  uiState: 'idle' | 'editing' | 'loading'
  editTitle: string
  editDescription: string
  
  // 菜单状态
  showMenu: boolean
  showColorPicker: boolean
  
  // 操作方法
  startEditing: () => void
  cancelEditing: () => void
  saveEditing: () => Promise<void>
  toggleMenu: () => void
  setEditTitle: (title: string) => void
  setEditDescription: (description: string) => void
}
```

### useTaskHierarchy 接口
```typescript
interface UseTaskHierarchyReturn {
  // 层级信息
  hasChildren: boolean
  showChildren: boolean
  childTasks: Task[]
  
  // 输入状态
  showAddSubTaskInput: boolean
  
  // 操作方法
  toggleChildrenVisibility: () => void
  toggleAddSubTaskInput: () => void
  handleChildTaskUpdated: () => void
  
  // 加载状态
  loading: boolean
}
```

## 关键依赖与配置

### 内部依赖
- `../../contexts/DataContext` - 数据操作和状态获取
- `../../types/index.ts` - Task类型定义
- `../../utils/taskTimeUtils` - 时间字段处理工具

### 性能优化配置
```typescript
// useCallback 依赖优化
const toggleComplete = useCallback(async () => {
  // 最小化依赖数组，避免不必要的重新创建
}, [task.id, task.completed, updateTask])

// useMemo 计算优化
const computedProps = useMemo(() => {
  return heavyComputation(task, children)
}, [task.id, task.title, children.length])

// 防抖配置
const debouncedUpdate = useMemo(() => 
  debounce(updateTask, 300), [updateTask]
)
```

### 错误处理策略
```typescript
// 统一错误处理模式
try {
  await taskOperation()
} catch (error) {
  console.error('Task operation failed:', error)
  setError(error.message)
  // 不阻断UI，显示错误提示
}
```

## 数据模型

### Hook状态结构
```typescript
// useTaskState 内部状态
interface TaskStateInternal {
  uiState: 'idle' | 'editing' | 'loading'
  editTitle: string
  editDescription: string
  showMenu: boolean
  showColorPicker: boolean
  originalTitle: string     // 编辑回滚用
  originalDescription: string
}

// useTaskHierarchy 内部状态
interface TaskHierarchyInternal {
  childTasks: Task[]
  showChildren: boolean
  showAddSubTaskInput: boolean
  loading: boolean
  error: string | null
}
```

### 缓存策略
```typescript
// useTaskCache 缓存设计
interface TaskCache {
  tasks: Map<string, Task>
  children: Map<string, Task[]>  // parentId -> children
  lastFetch: Map<string, number> // 缓存时间戳
  
  // 缓存失效策略
  TTL: number  // 5分钟
  maxSize: number  // 最大缓存任务数
}
```

## 测试与质量

### 当前测试状态
- 通过组件集成测试间接覆盖
- 重点测试复杂交互流程（层级操作、批量更新）
- 性能优化效果通过React DevTools验证

### Hook测试策略
```typescript
// 建议的Hook测试结构
describe('useTaskActions', () => {
  test('应该正确切换任务完成状态', async () => {
    const { result } = renderHook(() => useTaskActions(mockTask))
    await act(async () => {
      await result.current.toggleComplete()
    })
    expect(mockUpdateTask).toHaveBeenCalledWith(
      mockTask.id, 
      { completed: !mockTask.completed }
    )
  })
})
```

### 性能监控点
- Hook重新执行频率
- 不必要的重渲染计数
- 内存泄漏检查（useEffect清理）
- 异步操作竞态条件

## 常见问题 (FAQ)

### Q: 如何添加新的任务操作Hook？
A: 遵循现有模式：
1. 在 `hooks/task/` 目录创建新Hook文件
2. 实现Hook逻辑，封装DataContext操作
3. 在 `index.ts` 中导出
4. 在相关组件中使用

### Q: Hook的错误处理最佳实践？
A: 
- 在Hook内部捕获错误，设置错误状态
- 返回错误信息给组件决定如何展示
- 不在Hook中直接显示错误UI
- 记录详细错误日志用于调试

### Q: 如何优化Hook的性能？
A: 
- 使用useCallback缓存函数，减少子组件重渲染
- 使用useMemo缓存计算结果
- 最小化useEffect的依赖数组
- 合理使用React.memo包装使用Hook的组件

### Q: useTaskCache何时清理缓存？
A: 
- 任务更新/删除时立即清理相关缓存
- 组件卸载时清理所有相关缓存
- 达到TTL时间时自动失效
- 内存压力时LRU策略清理

## 相关文件清单

```
src/hooks/task/
├── index.ts                   # Hook导出入口
├── useTaskActions.ts          # 任务操作封装（85行）
├── useTaskState.ts            # UI状态管理
├── useTaskHierarchy.ts        # 层级管理逻辑
├── useTaskCache.ts            # 数据缓存优化
├── useOptimizedData.ts        # 数据查询优化
├── useOptimizedUpdates.ts     # 更新操作优化
└── useMenuPosition.ts         # 菜单定位逻辑
```

### 代码统计
- **总行数**: 约700行
- **Hook数量**: 8个专用Hook
- **TypeScript**: 100%类型安全
- **复用率**: 高（多组件共用）

## 变更记录 (Changelog)

### 2025-08-30 - 当前状态
- ✅ 核心任务操作Hook完整实现
- ✅ 性能优化Hook正常工作
- ✅ 层级管理Hook稳定运行
- ✅ 缓存策略基础实现

### 待改进项目
- 🔄 添加Hook单元测试
- 🔄 实现错误边界Hook
- 🔄 优化缓存清理策略  
- 🔄 添加Hook使用文档和示例
- 🔄 实现通用的加载状态Hook

---

*最后更新: 2025年08月30日 9:41:51*