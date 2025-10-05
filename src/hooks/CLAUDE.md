[根目录](../../CLAUDE.md) > [src](../) > **hooks**

# Hooks 模块 - 自定义React钩子

## 变更记录 (Changelog)
- **2025-09-11 14:01:21** - 更新钩子模块文档，新增数据处理和洞察钩子
- **2025-09-03 16:38:34** - 初始化钩子模块文档

## 模块职责

Hooks模块提供Timestripe React应用的自定义React钩子库，封装复杂的业务逻辑和状态管理，提高代码复用性和组件可维护性。包含目标操作钩子、UI交互钩子、数据处理钩子和拖拽处理钩子等，为组件层提供高效的逻辑抽象。

## 入口与启动

**钩子组织结构**:
```
hooks/
├── goal/              # 目标相关钩子
│   ├── useGoalActions.ts     # 目标操作钩子
│   ├── useGoalHierarchy.ts   # 目标层级管理
│   ├── useOptimizedData.ts   # 数据优化钩子
│   ├── useGoalCache.ts       # 目标缓存
│   ├── useGoalState.ts       # 目标状态管理
│   ├── useGoalCollapseState.ts # 折叠状态
│   ├── useMenuPosition.ts    # 菜单定位
│   └── index.ts              # 统一导出
├── useViewDragHandling.ts    # 视图拖拽处理
├── useHorizonsSortHandling.ts # 时间地平线排序
├── useContainerGoals.ts      # 容器目标管理
├── useCalendarData.ts        # 日历数据处理
├── useCalendarGoals.ts       # 日历目标处理
├── useInsightData.ts         # 洞察数据处理
└── useSortState.ts           # 排序状态管理
```

**使用模式**:
```typescript
// 按功能域导入
import { useGoalActions, useGoalHierarchy } from './hooks/goal'
import { useViewDragHandling } from './hooks/useViewDragHandling'
import { useOptimizedData } from './hooks/goal/useOptimizedData'
```

## 对外接口

### 目标管理钩子

**useGoalActions** - 目标操作钩子
```typescript
interface UseGoalActionsReturn {
  // 基础操作
  handleCreateGoal: (goalData: GoalInput) => Promise<void>
  handleUpdateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  handleDeleteGoal: (id: string) => Promise<void>
  handleToggleComplete: (id: string, completed: boolean) => Promise<void>
  
  // 层级操作
  handleCreateSubGoal: (parentId: string, goalData: SubGoalInput) => Promise<void>
  handleMoveGoal: (goalId: string, newParentId?: string) => Promise<void>
  
  // 状态
  isLoading: boolean
  error: string | null
}

const useGoalActions = (): UseGoalActionsReturn
```

**useGoalHierarchy** - 目标层级管理
```typescript
interface UseGoalHierarchyReturn {
  // 层级查询
  getGoalChildren: (parentId: string) => Goal[]
  getGoalDepth: (goalId: string) => number
  getGoalPath: (goalId: string) => Goal[]
  
  // 层级操作
  expandGoal: (goalId: string) => void
  collapseGoal: (goalId: string) => void
  toggleExpansion: (goalId: string) => void
  
  // 状态
  expandedGoals: Set<string>
  isExpanded: (goalId: string) => boolean
}

const useGoalHierarchy = (goals: Goal[]): UseGoalHierarchyReturn
```

**useOptimizedData** - 数据优化钩子
```typescript
interface UseOptimizedDataReturn {
  // 优化的目标数据
  optimizedGoals: Goal[]
  goalById: Map<string, Goal>
  goalsByParent: Map<string, Goal[]>
  
  // 性能统计
  cacheHitRate: number
  lastUpdateTime: Date
}

const useOptimizedData = (goals: Goal[]): UseOptimizedDataReturn
```

### UI交互钩子

**useViewDragHandling** - 视图拖拽处理
```typescript
interface UseViewDragHandlingParams {
  containerGoals: Record<string, Goal[]>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  refreshData: () => Promise<void>
  timeSlices: TimeSlice[]
  currentDate: Date
  viewType: 'dashboard' | 'single'
  updateColumnSort: (column: string, sortType: SortType, direction: SortDirection) => void
}

interface UseViewDragHandlingReturn {
  // 拖拽状态
  previewContainerGoals: Record<string, Goal[]>
  activeGoal: Goal | null
  dropAnimation: DropAnimation | null
  
  // 事件处理
  handleDragStart: (event: DragStartEvent) => void
  handleDragOver: (event: DragOverEvent) => void
  handleDragEnd: (event: DragEndEvent) => void
}

const useViewDragHandling = (params: UseViewDragHandlingParams): UseViewDragHandlingReturn
```

**useHorizonsSortHandling** - 时间地平线排序处理
```typescript
interface UseHorizonsSortHandlingParams {
  previewContainerGoals: Record<string, Goal[]>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  refreshData: () => Promise<void>
  updateSort: (columnType: string, sortType: SortType, direction: SortDirection) => void
  getContainerIdForColumn: (columnType: string) => string
  viewName: string
}

interface UseHorizonsSortHandlingReturn {
  handleSortChange: (columnType: string, sortType: SortType, direction: SortDirection) => void
}

const useHorizonsSortHandling = (params: UseHorizonsSortHandlingParams): UseHorizonsSortHandlingReturn
```

### 数据处理钩子

**useContainerGoals** - 容器目标管理
```typescript
interface UseContainerGoalsParams {
  goals: Goal[]
  containerIds: ContainerIds
  currentDate: Date
  sortStates: SortStates
}

interface UseContainerGoalsReturn {
  containerGoals: Record<string, Goal[]>
  goalCounts: Record<string, number>
  isEmpty: boolean
}

const useContainerGoals = (params: UseContainerGoalsParams): UseContainerGoalsReturn
```

**useCalendarData** - 日历数据处理
```typescript
interface UseCalendarDataReturn {
  // 日历数据
  calendarGoals: Record<string, Goal[]> // 按日期分组
  monthGoals: Goal[]
  yearGoals: Goal[]
  
  // 导航状态
  currentMonth: Date
  currentYear: number
  
  // 操作方法
  goToMonth: (date: Date) => void
  goToYear: (year: number) => void
  getGoalsForDate: (date: Date) => Goal[]
}

const useCalendarData = (): UseCalendarDataReturn
```

**useCalendarGoals** - 日历目标处理
```typescript
interface UseCalendarGoalsParams {
  currentMonth: Date
  currentYear: number
}

interface UseCalendarGoalsReturn {
  // 目标数据
  dayGoals: DayGoal[]
  monthGoals: MonthGoal[]
  yearGoals: YearGoal[]
  
  // 过滤和分组
  getGoalsForDate: (date: Date) => Goal[]
  getMonthlyGoals: () => Goal[]
  getYearlyGoals: () => Goal[]
  
  // 加载状态
  loading: boolean
  error: string | null
}

const useCalendarGoals = (params: UseCalendarGoalsParams): UseCalendarGoalsReturn
```

**useInsightData** - 洞察数据处理
```typescript
interface UseInsightDataParams {
  workspaceId: string
  dateRange?: { start: Date, end: Date }
}

interface UseInsightDataReturn {
  // 统计数据
  goalStats: GoalStats
  completionTrends: TrendData[]
  activityHeatmap: HeatmapData
  monthlyStats: MonthlyStats[]
  yearlyStats: YearlyStats[]
  
  // 加载状态
  loading: boolean
  error: string | null
  
  // 刷新方法
  refreshInsights: () => Promise<void>
}

const useInsightData = (params: UseInsightDataParams): UseInsightDataReturn
```

### 状态管理钩子

**useSortState** - 排序状态管理
```typescript
interface UseSortStateReturn {
  sortType: SortType
  sortDirection: SortDirection
  setSortType: (type: SortType) => void
  setSortDirection: (direction: SortDirection) => void
  toggleDirection: () => void
  resetSort: () => void
}

const useSortState = (
  defaultType: SortType = 'createdAt',
  defaultDirection: SortDirection = 'asc'
): UseSortStateReturn
```

**useGoalCollapseState** - 目标折叠状态
```typescript
interface UseGoalCollapseStateReturn {
  collapsedGoals: Set<string>
  isCollapsed: (goalId: string) => boolean
  toggleCollapse: (goalId: string) => void
  collapseAll: () => void
  expandAll: () => void
}

const useGoalCollapseState = (): UseGoalCollapseStateReturn
```

## 关键依赖与配置

### React依赖
- **React Hooks**: useState, useEffect, useMemo, useCallback
- **Custom Hooks**: 钩子间相互依赖和组合
- **Context集成**: 与DataContext和SettingsContext紧密结合

### 外部依赖
- `@dnd-kit/core` - 拖拽事件类型和工具
- `contexts/` - DataContext和SettingsContext
- `utils/` - 工具函数库，特别是排序和时间处理
- `services/` - DataService和InsightService

### 性能优化配置
```typescript
// 缓存配置
const CACHE_CONFIG = {
  maxSize: 1000, // 最大缓存目标数
  ttl: 5 * 60 * 1000, // 缓存生存时间(5分钟)
  enableMetrics: true // 启用性能指标
}

// 拖拽配置
const DRAG_CONFIG = {
  debounceMs: 100, // 拖拽事件防抖
  previewOpacity: 0.7, // 预览透明度
  animationDuration: 200 // 动画持续时间
}

// 数据处理配置
const DATA_CONFIG = {
  paginationSize: 50, // 分页大小
  updateDebounceMs: 300, // 更新防抖时间
  cacheInvalidationThreshold: 100 // 缓存失效阈值
}
```

### 错误处理机制
- **错误边界**: 每个钩子内部处理错误状态
- **重试机制**: 网络请求失败时自动重试
- **降级策略**: 功能不可用时的备选方案

## 数据模型

### 钩子状态结构

**拖拽状态模型**:
```typescript
interface DragState {
  isDragging: boolean
  activeId: string | null
  overId: string | null
  dragType: 'goal' | 'sort'
  previewData: Goal | null
  dropZone: DropZone | null
}

interface DropAnimation {
  duration: number
  easing: string
  transform: string
  opacity: number
}
```

**缓存状态模型**:
```typescript
interface CacheEntry<T> {
  data: T
  timestamp: number
  accessCount: number
  key: string
}

interface CacheMetrics {
  hitRate: number
  missCount: number
  evictionCount: number
  totalRequests: number
}
```

**排序状态模型**:
```typescript
interface SortConfig {
  type: SortType
  direction: SortDirection
  customComparator?: (a: Goal, b: Goal) => number
  stableSort: boolean
}
```

**洞察数据模型**:
```typescript
interface GoalStats {
  total: number
  completed: number
  pending: number
  overdue: number
  completionRate: number
}

interface TrendData {
  date: Date
  completed: number
  created: number
  trend: 'up' | 'down' | 'stable'
}

interface HeatmapData {
  date: Date
  value: number
  level: 0 | 1 | 2 | 3 | 4 // 活动强度级别
}
```

### 钩子间通信

**事件传递机制**:
```typescript
// 使用自定义事件进行钩子间通信
const useGoalEvents = () => {
  const emit = (event: string, data: any) => {
    window.dispatchEvent(new CustomEvent(event, { detail: data }))
  }
  
  const on = (event: string, callback: (data: any) => void) => {
    const handler = (e: CustomEvent) => callback(e.detail)
    window.addEventListener(event, handler as EventListener)
    return () => window.removeEventListener(event, handler as EventListener)
  }
  
  return { emit, on }
}
```

## 测试与质量

**当前状态**: 钩子层未建立专门测试

**建议测试框架**:
```typescript
// 钩子测试框架
import { renderHook, act } from '@testing-library/react-hooks'

// 钩子测试示例
describe('useGoalActions', () => {
  test('创建目标更新状态', async () => {
    const { result } = renderHook(() => useGoalActions())
    
    await act(async () => {
      await result.current.handleCreateGoal({ title: 'Test Goal' })
    })
    
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBe(null)
  })
  
  test('错误处理正确', async () => {
    // 测试错误情况
  })
})
```

**性能监控**:
- 钩子渲染次数统计
- 内存泄漏检测
- 缓存命中率监控
- 拖拽操作响应时间

**代码质量保证**:
- TypeScript严格模式类型检查
- 钩子依赖项检查避免无限循环
- 内存清理确保组件卸载时清理资源

## 常见问题 (FAQ)

### Q: 如何避免钩子间的循环依赖？
A: 
1. 明确钩子职责边界，避免相互调用
2. 使用事件机制进行松耦合通信
3. 通过Context传递共享状态
4. 合理设计钩子组合层次

### Q: 如何优化钩子的性能？
A: 
1. 使用useMemo缓存计算密集型数据
2. 使用useCallback缓存函数引用
3. 实现智能缓存减少重复计算
4. 避免在钩子中创建不必要的对象

### Q: 拖拽钩子如何处理复杂的业务逻辑？
A: 
- 拆分拖拽状态管理和业务逻辑处理
- 使用策略模式处理不同类型的拖拽
- 通过事件系统解耦拖拽行为和数据更新
- 提供可配置的拖拽行为选项

### Q: 如何测试包含异步操作的钩子？
A: 
- 使用@testing-library/react-hooks的act函数
- 模拟异步依赖(如Context、API)
- 测试错误状态和恢复机制
- 验证清理函数的正确执行

## 相关文件清单

### 目标管理钩子 (goal/)

**useGoalActions.ts** - 目标操作钩子
- 封装所有目标CRUD操作
- 集成错误处理和加载状态
- 提供统一的操作接口

**useGoalHierarchy.ts** - 目标层级管理
- 层级关系计算和维护
- 展开/折叠状态管理
- 目标路径和深度计算

**useOptimizedData.ts** - 数据优化钩子
- 目标数据缓存和索引
- 性能优化的查询方法
- 缓存命中率统计

**useGoalCache.ts** - 目标缓存管理
- LRU缓存实现
- 缓存失效和更新策略
- 内存使用监控

**useGoalState.ts** - 目标状态管理
- 目标选择状态
- 批量操作状态
- 目标过滤状态

**useGoalCollapseState.ts** - 目标折叠状态
- 管理目标层级展开/折叠
- 支持批量操作
- 与目标层级显示集成

**useMenuPosition.ts** - 菜单位置计算
- 上下文菜单位置计算
- 视口边界检测
- 响应式位置调整

### UI交互钩子

**useViewDragHandling.ts** - 视图拖拽处理
- 跨容器拖拽逻辑
- 拖拽预览和动画
- 时间维度转换处理

**useHorizonsSortHandling.ts** - 时间地平线排序
- 多列排序状态协调
- 排序预览和确认机制
- 性能优化的排序算法

### 数据处理钩子

**useContainerGoals.ts** - 容器目标管理
- 按容器分组目标数据
- 时间上下文过滤
- 排序状态应用

**useCalendarData.ts** - 日历数据处理
- 日历视图数据转换
- 月度/年度目标聚合
- 导航状态管理

**useCalendarGoals.ts** - 日历目标处理
- 特定时间范围的目标筛选
- 日历视图的目标分组
- 月度和年度目标提取

**useInsightData.ts** - 洞察数据处理
- 统计数据计算
- 趋势分析算法
- 热力图数据生成
- 性能指标监控

### 状态管理钩子

**useSortState.ts** - 排序状态管理
- 排序类型和方向管理
- 排序状态持久化
- 排序逻辑抽象

### 高级特性

**性能优化**:
- 智能缓存和内存管理
- 防抖和节流优化
- 虚拟滚动支持准备

**扩展性设计**:
- 插件化钩子架构
- 可配置的行为选项
- 钩子组合和复用模式

**错误恢复**:
- 优雅降级机制
- 自动重试策略
- 用户友好的错误提示

**数据分析能力**:
- 实时统计计算
- 趋势预测算法
- 活动热力图生成
- 工作效率分析

---

*本文档全面介绍了Hooks模块的自定义钩子设计，为AI理解组件逻辑抽象提供详细的技术参考。*