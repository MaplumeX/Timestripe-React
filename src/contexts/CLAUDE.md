[根目录](../../CLAUDE.md) > [src](../) > **contexts**

# React上下文模块

## 模块职责

React上下文模块提供应用级别的状态管理和全局配置功能。通过Context API实现数据共享和状态同步，避免prop drilling问题，为整个应用提供统一的数据访问和设置管理接口。

核心功能：
- **全局数据管理**：通过DataContext管理所有任务、活动日志等数据
- **用户设置管理**：通过SettingsContext管理应用配置和用户偏好
- **状态同步**：确保多个组件间的数据一致性
- **生命周期管理**：处理数据初始化、迁移和持久化

## 入口与启动

### 主要入口点
- `DataContext.tsx` - 全局数据状态管理（约300行）
- `SettingsContext.tsx` - 用户设置和偏好管理（约100行）

### 上下文层级结构
```
App.tsx
├── SettingsProvider (外层)
│   ├── 用户设置状态
│   ├── 本地存储同步
│   └── DataProvider (内层)
│       ├── 任务数据状态
│       ├── 数据服务集成
│       ├── 数据迁移逻辑
│       └── 所有应用组件
```

### 初始化流程
```typescript
// 应用启动时的初始化顺序
1. SettingsProvider 挂载
   ├── 从localStorage加载用户设置
   └── 提供设置更新方法

2. DataProvider 挂载  
   ├── 初始化DataService
   ├── 检查并执行数据迁移
   ├── 加载所有数据实体
   └── 设置定时刷新机制
```

## 对外接口

### DataContext 接口
```typescript
interface DataContextType {
  // 数据状态
  tasks: Task[]
  dayTasks: DayTask[]
  weekTasks: WeekTask[]
  monthTasks: MonthTask[]
  yearTasks: YearTask[]
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  boards: Board[]
  
  // 应用状态
  loading: boolean
  error: string | null
  
  // 操作方法
  refreshData: () => Promise<void>
  createTask: (task: CreateTaskData) => Promise<Task>
  createDayTask: (task: CreateDayTaskData) => Promise<DayTask>
  // ... 其他类型化任务创建方法
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  getTaskById: (id: string) => Promise<Task | null>
  
  // 层级管理
  createSubTask: (parentId: string, taskData: CreateSubTaskData) => Promise<Task>
  getChildTasks: (parentId: string) => Promise<Task[]>
  getRootTasks: () => Promise<Task[]>
  moveTaskToParent: (taskId: string, newParentId?: string) => Promise<void>
  
  // Curation功能
  pinItem: (item: CreatePinnedItemData) => Promise<void>
  unpinItem: (id: string) => Promise<void>
  favoriteItem: (item: CreateFavoriteItemData) => Promise<void>
  unfavoriteItem: (id: string) => Promise<void>
  
  // 活动日志
  getActivityLogs: (limit?: number, offset?: number) => Promise<ActivityLog[]>
}
```

### SettingsContext 接口
```typescript
interface SettingsContextType {
  // 当前设置
  dateDisplayMode: DateDisplayMode  // 'chinese' | 'english'
  
  // 设置更新方法
  setDateDisplayMode: (mode: DateDisplayMode) => void
  
  // 未来扩展
  theme?: 'light' | 'dark'
  autoSave?: boolean
  language?: 'zh-CN' | 'en-US'
}
```

### Hook使用模式
```typescript
// 标准使用模式
const MyComponent = () => {
  const { tasks, createTask, loading } = useData()
  const { dateDisplayMode } = useSettings()
  
  // 组件逻辑...
}
```

## 关键依赖与配置

### 内部依赖
- `../services/DataService` - 底层数据服务
- `../types/index.ts` - 类型定义
- `../utils/dataMigration` - 数据迁移工具
- `../utils/taskTimeUtils` - 时间字段处理

### 数据迁移集成
```typescript
// DataProvider中的迁移检查
useEffect(() => {
  const initializeData = async () => {
    try {
      await dataService.init()
      
      // 检查是否需要数据迁移
      if (await needsMigration()) {
        setLoading(true)
        await migrateAllTasks()
        console.log('数据迁移完成')
      }
      
      await refreshData()
    } catch (error) {
      setError('数据初始化失败')
    }
  }
  
  initializeData()
}, [])
```

### 本地存储同步
```typescript
// SettingsProvider中的持久化
const setDateDisplayMode = (mode: DateDisplayMode) => {
  setDateDisplayModeState(mode)
  localStorage.setItem('dateDisplayMode', mode)
}
```

## 数据模型

### DataContext 状态结构
```typescript
interface DataState {
  // 核心数据
  tasks: Task[]                 // 所有任务
  dayTasks: DayTask[]          // 日级任务（类型化视图）
  weekTasks: WeekTask[]        // 周级任务
  monthTasks: MonthTask[]      // 月级任务  
  yearTasks: YearTask[]        // 年级任务
  
  // Curation数据
  pinnedItems: PinnedItem[]    // 置顶项目
  favoriteItems: FavoriteItem[] // 收藏项目
  boards: Board[]              // 看板（未来功能）
  
  // 应用状态
  loading: boolean             // 全局加载状态
  error: string | null         // 错误信息
  initialized: boolean         // 初始化完成标志
}
```

### SettingsContext 状态结构
```typescript
interface SettingsState {
  dateDisplayMode: DateDisplayMode
  // 未来扩展字段
  theme: 'light' | 'dark'
  autoSave: boolean
  notifications: boolean
  language: 'zh-CN' | 'en-US'
}
```

### 状态更新模式
```typescript
// 乐观更新模式
const optimisticUpdate = async (taskId: string, updates: Partial<Task>) => {
  // 1. 立即更新本地状态
  setTasks(prev => prev.map(t => 
    t.id === taskId ? { ...t, ...updates } : t
  ))
  
  try {
    // 2. 同步到数据库
    await dataService.updateTask(taskId, updates)
  } catch (error) {
    // 3. 失败时回滚状态
    await refreshData()
    throw error
  }
}
```

## 测试与质量

### 当前测试状态
- 通过组件集成测试验证Context功能
- 数据迁移流程手动测试
- 设置持久化功能验证

### 质量保障措施
```typescript
// 1. 类型安全
export const useData = (): DataContextType => {
  const context = useContext(DataContext)
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}

// 2. 错误边界集成
const DataProvider = ({ children }) => {
  const [error, setError] = useState<string | null>(null)
  
  if (error) {
    return <ErrorBoundary error={error} onReset={() => setError(null)} />
  }
  
  // 正常渲染...
}

// 3. 性能监控
const refreshData = useCallback(async () => {
  const startTime = performance.now()
  // 数据加载...
  console.log(`Data refresh took ${performance.now() - startTime}ms`)
}, [])
```

### 内存管理
- Context值的memorization防止不必要重渲染
- 大数据结构的分片加载
- 组件卸载时的状态清理

## 常见问题 (FAQ)

### Q: 为什么使用Context而不是状态管理库？
A: 
- 项目规模适中，Context API足够
- 减少外部依赖，保持轻量级
- React 18+的Context性能已大幅优化
- 简化架构，降低学习成本

### Q: 如何避免Context重渲染性能问题？
A: 
- 使用React.memo包装消费组件
- 合理拆分Context（数据与设置分离）
- 使用useMemo缓存Context value
- 避免在Context中存储频繁变化的状态

### Q: 数据迁移如何与Context集成？
A: 
- 在DataProvider初始化时执行迁移检查
- 迁移期间显示loading状态
- 迁移完成后刷新所有数据
- 迁移失败时显示错误信息

### Q: 如何添加新的全局设置？
A: 
1. 扩展SettingsContextType接口
2. 在SettingsProvider中添加状态管理
3. 实现localStorage持久化
4. 在相关组件中使用useSettings获取

## 相关文件清单

```
src/contexts/
├── DataContext.tsx            # 全局数据管理（约300行）
│   ├── 任务数据状态管理
│   ├── 数据服务集成
│   ├── 数据迁移逻辑
│   ├── CRUD操作封装
│   ├── 层级管理接口
│   └── 错误处理机制
│
└── SettingsContext.tsx        # 用户设置管理（约100行）
    ├── 日期显示模式
    ├── 本地存储持久化
    └── 设置更新接口
```

### 代码统计
- **总行数**: 约400行
- **Context数量**: 2个主要Context
- **TypeScript**: 100%类型安全
- **覆盖组件**: 全应用组件

## 变更记录 (Changelog)

### 2025-08-30 - 当前状态
- ✅ 数据Context功能完整稳定
- ✅ 设置Context基础实现
- ✅ 数据迁移集成完成
- ✅ 类型安全保障到位

### 待改进项目
- 🔄 添加错误边界Context
- 🔄 实现主题设置Context
- 🔄 优化大数据场景的性能
- 🔄 添加Context使用监控
- 🔄 实现离线状态管理

---

*最后更新: 2025年08月30日 9:41:51*