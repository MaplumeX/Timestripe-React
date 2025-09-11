[根目录](../../CLAUDE.md) > [src](../) > **types**

# Types 模块 - TypeScript类型定义

## 变更记录 (Changelog)
- **2025-09-11 14:01:21** - 初始化类型模块文档

## 模块职责

Types模块提供Timestripe React应用的完整TypeScript类型定义系统，确保整个应用的类型安全。包含核心业务模型、UI状态类型、工具函数类型和钩子接口类型等，为应用的类型系统提供统一的类型契约和类型安全保障。

## 入口与启动

**类型组织结构**:
```
types/
└── index.ts           # 统一类型导出文件
```

**使用模式**:
```typescript
// 从统一入口导入类型
import { Task, ActivityLog, ActiveModule } from '../types'
import type { DayTask, WeekTask, MonthTask, YearTask } from '../types'

// 类型扩展和组合
interface ExtendedTask extends Task {
  customField: string
}
```

**类型导出策略**:
- 所有类型通过 `index.ts` 统一导出
- 使用 `export type` 进行类型导出，确保编译优化
- 支持接口继承和类型组合

## 对外接口

### 核心业务类型

**模块和视图类型**:
```typescript
export type ActiveModule = 'horizons' | 'calendar' | 'progress' | 'workspace' | 'insights'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'
```

**排序相关类型**:
```typescript
export type SortDirection = 'asc' | 'desc'
export type SortType = 'createdAt' | 'updatedAt' | 'alphabetical' | 'backgroundColor' | 'custom'
```

### 任务数据模型

**基础任务接口**:
```typescript
export interface BaseTask {
  id: string
  title: string
  description?: string
  completed: boolean
  createdAt: Date
  updatedAt: Date
  backgroundColor?: string  // 任务背景颜色
  workspaceId: string        // 工作空间ID
  
  // 递增时间字段设计
  plannedYear: number         // 必选：所有任务都有年份
  plannedMonth?: number       // 可选：月级及以下精度任务才有 (1-12)
  plannedWeek?: number        // 可选：周级任务才有（年内第几周）
  plannedDay?: Date          // 可选：日级任务才有（完整日期）
  
  // 层级管理字段
  parentId?: string        // 父任务ID
  childrenIds: string[]    // 子任务ID数组
  level: number           // 层级深度 (0=根任务, 1=一级子任务...)
  
  // 排序字段
  customOrder?: number    // 用户拖拽排序后的自定义序号
}
```

**任务类型变体**:
```typescript
export interface Task extends BaseTask {
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
}

export interface DayTask extends BaseTask {
  horizon: 'days'
}

export interface WeekTask extends BaseTask {
  horizon: 'weeks'
}

export interface MonthTask extends BaseTask {
  horizon: 'months'
}

export interface YearTask extends BaseTask {
  horizon: 'years'
}
```

### 管理和策展类型

**置顶和收藏**:
```typescript
export interface PinnedItem {
  id: string
  type: 'task'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  pinnedAt: Date
}

export interface FavoriteItem {
  id: string
  type: 'task'
  itemId: string
  title: string
  description?: string
  createdAt: Date
  favoritedAt: Date
}
```

**看板管理**:
```typescript
export interface Board {
  id: string
  title: string
  description?: string
  color?: string
  items: string[]
  createdAt: Date
  updatedAt: Date
}
```

### 活动日志类型

**活动日志模型**:
```typescript
export interface ActivityLog {
  id: string
  type: 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  entityType: 'task' | 'subtask'
  entityId: string
  title: string
  description?: string
  timestamp: Date
  workspaceId: string  // 添加工作空间ID字段
  metadata?: {
    parentTaskId?: string
    timeSpent?: number
  }
}
```

### 工作空间类型

**工作空间模型**:
```typescript
export interface Workspace {
  id: string
  name: string
  description?: string
  color?: string
  createdAt: Date
  updatedAt: Date
  isDefault?: boolean  // 标记是否为默认工作空间
}

export interface WorkspaceStats {
  id: string
  totalTasks: number
  completedTasks: number
  activeTasks: number
  lastActivity: Date
}
```

### 设置和偏好类型

**主题和显示类型**:
```typescript
export type DateDisplayMode = 'chinese' | 'english'
export type ThemeMode = 'light' | 'dark' | 'system'
```

**排序状态类型**:
```typescript
// 列排序状态类型 - 全局默认状态（用于HorizonsDashboard）
export type ColumnSortStates = {
  day: { type: SortType; direction: SortDirection }
  week: { type: SortType; direction: SortDirection }
  month: { type: SortType; direction: SortDirection }
  year: { type: SortType; direction: SortDirection }
}

// 视图级排序状态类型 - 按照HorizonsDashboard模式重构
export type ViewSortStates = {
  // DaysView: 5个日列 + 1个周上下文列
  daysView: {
    day0: { type: SortType; direction: SortDirection }  // 前2天
    day1: { type: SortType; direction: SortDirection }  // 前1天
    day2: { type: SortType; direction: SortDirection }  // 今天/中心
    day3: { type: SortType; direction: SortDirection }  // 后1天
    day4: { type: SortType; direction: SortDirection }  // 后2天
    weekContext: { type: SortType; direction: SortDirection }  // 周上下文
  }
  // WeeksView: 5个周列 + 1个月上下文列
  weeksView: {
    week0: { type: SortType; direction: SortDirection }
    week1: { type: SortType; direction: SortDirection }
    week2: { type: SortType; direction: SortDirection }  // 中心周
    week3: { type: SortType; direction: SortDirection }
    week4: { type: SortType; direction: SortDirection }
    monthContext: { type: SortType; direction: SortDirection }
  }
  // MonthsView: 5个月列 + 1个年上下文列
  monthsView: {
    month0: { type: SortType; direction: SortDirection }
    month1: { type: SortType; direction: SortDirection }
    month2: { type: SortType; direction: SortDirection }  // 中心月
    month3: { type: SortType; direction: SortDirection }
    month4: { type: SortType; direction: SortDirection }
    yearContext: { type: SortType; direction: SortDirection }
  }
  // YearsView: 5个年列（暂时预留）
  yearsView: {
    year0: { type: SortType; direction: SortDirection }
    year1: { type: SortType; direction: SortDirection }
    year2: { type: SortType; direction: SortDirection }  // 中心年
    year3: { type: SortType; direction: SortDirection }
    year4: { type: SortType; direction: SortDirection }
  }
}

// 容器级排序状态类型 - 保持向后兼容
export type ContainerSortStates = {
  [containerId: string]: { type: SortType; direction: SortDirection }
}
```

### 数据分析类型

**统计数据类型**:
```typescript
export interface TaskStats {
  total: number
  completed: number
  pending: number
  overdue: number
  completionRate: number
}

export interface TrendData {
  date: Date
  completed: number
  created: number
  trend: 'up' | 'down' | 'stable'
}

export interface HeatmapData {
  date: Date
  value: number
  level: 0 | 1 | 2 | 3 | 4 // 活动强度级别
}

export interface MonthlyStats {
  month: Date
  taskCount: number
  completionRate: number
  averageCompletionTime: number
}

export interface YearlyStats {
  year: number
  taskCount: number
  completionRate: number
  monthlyBreakdown: MonthlyStats[]
}
```

### UI组件类型

**拖拽相关类型**:
```typescript
export interface DragState {
  isDragging: boolean
  activeId: string | null
  overId: string | null
  dragType: 'task' | 'sort'
}

export interface DropAnimation {
  duration: number
  easing: string
  transform: string
  opacity: number
}

export interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
}
```

**菜单和导航类型**:
```typescript
export interface MenuPosition {
  x: number
  y: number
  anchor: 'top' | 'bottom' | 'left' | 'right'
}

export interface NavigationState {
  canGoBack: boolean
  canGoForward: boolean
  currentPath: string[]
}
```

### 工具函数类型

**时间处理类型**:
```typescript
export type TimePrecision = 'year' | 'month' | 'week' | 'day'

export interface TimeFields {
  plannedYear: number
  plannedMonth?: number
  plannedWeek?: number
  plannedDay?: Date
}

export interface TimeContext {
  year: number
  month?: number
  week?: number
  day?: Date
  horizon: string
}

export type TimeUnit = 'day' | 'week' | 'month' | 'year'
```

**拖拽上下文类型**:
```typescript
export interface DragContext {
  isTimeTransition: boolean
  fromHorizon: string
  toHorizon: string
  requiresTimeUpdate: boolean
}

export interface ContainerIds {
  day: string
  week: string
  month: string
  year: string
  [key: string]: string
}
```

### 钩子接口类型

**数据钩子类型**:
```typescript
export interface UseOptimizedDataReturn {
  optimizedTasks: Task[]
  taskById: Map<string, Task>
  tasksByParent: Map<string, Task[]>
  cacheHitRate: number
  lastUpdateTime: Date
}

export interface UseTaskActionsReturn {
  handleCreateTask: (taskData: Partial<Task>) => Promise<void>
  handleUpdateTask: (id: string, updates: Partial<Task>) => Promise<void>
  handleDeleteTask: (id: string) => Promise<void>
  handleToggleComplete: (id: string, completed: boolean) => Promise<void>
  isLoading: boolean
  error: string | null
}
```

**UI钩子类型**:
```typescript
export interface UseViewDragHandlingParams {
  containerTasks: Record<string, Task[]>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refreshData: () => Promise<void>
  timeSlices: TimeSlice[]
  currentDate: Date
  viewType: 'dashboard' | 'single'
  updateColumnSort: (column: string, sortType: SortType, direction: SortDirection) => void
}

export interface UseViewDragHandlingReturn {
  previewContainerTasks: Record<string, Task[]>
  activeTask: Task | null
  dropAnimation: DropAnimation | null
  handleDragStart: (event: any) => void
  handleDragOver: (event: any) => void
  handleDragEnd: (event: any) => void
}
```

## 关键依赖与配置

### TypeScript配置
- 严格模式启用 (`"strict": true`)
- 完整的类型检查和推断
- 接口继承和类型组合支持
- 泛型约束和条件类型使用

### 类型设计原则
```typescript
// 1. 接口优于类型别名（除简单类型外）
interface Task {
  // 更好的扩展性和错误提示
}

// 2. 使用联合类型确保类型安全
type ActiveModule = 'horizons' | 'calendar' | 'progress' | 'workspace' | 'insights'

// 3. 可选属性明确标注
interface Task {
  id: string              // 必需
  description?: string    // 可选
}

// 4. 泛型约束提高复用性
interface ApiResponse<T> {
  data: T
  error?: string
}
```

### 类型验证策略
- 运行时类型检查（考虑使用zod或io-ts）
- 接口边界类型断言
- 类型守卫函数实现
- 严格的null/undefined检查

## 数据模型

### 类型关系图

**继承关系**:
```
BaseTask (基础任务接口)
├── Task (通用任务)
├── DayTask (日任务)
├── WeekTask (周任务)  
├── MonthTask (月任务)
└── YearTask (年任务)
```

**组合关系**:
```
Workspace (工作空间)
├── Task[] (包含任务)
├── ActivityLog[] (活动日志)
└── WorkspaceStats (统计信息)
```

### 类型约束设计

**时间字段约束**:
```typescript
// 递增精度设计确保数据一致性
interface BaseTask {
  plannedYear: number        // 总是存在
  plannedMonth?: number      // month及以下精度才有
  plannedWeek?: number       // week精度才有  
  plannedDay?: Date         // day精度才有
}
```

**层级约束**:
```typescript
// 层级关系约束
interface BaseTask {
  level: number            // 0=根任务
  parentId?: string       // level>0时必须有父任务
  childrenIds: string[]   // 子任务ID列表
}
```

### 类型工具函数

**类型守卫**:
```typescript
export function isTask(obj: any): obj is Task {
  return typeof obj === 'object' && 
         typeof obj.id === 'string' &&
         typeof obj.title === 'string' &&
         typeof obj.horizon === 'string'
}

export function isDayTask(task: Task): task is DayTask {
  return task.horizon === 'days'
}
```

**类型转换工具**:
```typescript
export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'workspaceId'>
export type TaskUpdate = Partial<Pick<Task, 'title' | 'description' | 'completed' | 'backgroundColor'>>
export type SubTaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'parentId' | 'level' | 'workspaceId'>
```

## 测试与质量

**当前状态**: 类型定义无专门测试

**建议类型测试**:
```typescript
// 类型测试示例
import { Task, DayTask, isTask } from '../types'

// 编译时类型检查
const testTask: Task = {
  id: 'test',
  title: 'Test Task',
  horizon: 'days',
  // 其他必需字段...
}

// 运行时类型检查
describe('Type Guards', () => {
  test('isTask correctly identifies Task objects', () => {
    expect(isTask(testTask)).toBe(true)
    expect(isTask({})).toBe(false)
  })
})
```

**类型质量保证**:
- TypeScript编译器严格检查
- 类型覆盖率监控
- 接口一致性验证
- 类型文档同步检查

## 常见问题 (FAQ)

### Q: 如何扩展现有的类型定义？
A: 
1. 使用接口继承：`interface ExtendedTask extends Task`
2. 使用交叉类型：`type EnhancedTask = Task & { customField: string }`
3. 使用模块声明扩展：适用于第三方库类型扩展
4. 保持向后兼容性

### Q: 何时使用interface vs type？
A: 
- **使用interface**：对象结构定义，需要扩展的场景
- **使用type**：联合类型、基本类型别名、复杂类型操作
- **原则**：优先使用interface，复杂类型操作使用type

### Q: 如何处理可选属性和null值？
A: 
- 使用 `?:` 标记可选属性
- 明确区分 `undefined` 和 `null` 的语义
- 启用 `strictNullChecks` 编译选项
- 提供类型守卫和默认值处理

### Q: 如何维护类型定义的一致性？
A: 
- 所有类型通过统一入口导出
- 使用 `Pick` 和 `Omit` 工具类型避免重复
- 定期审查类型定义的使用情况
- 建立类型命名约定

## 相关文件清单

### 核心文件

**index.ts** (110行) - 统一类型导出
- 完整的业务模型类型定义
- UI状态和交互类型
- 工具函数和钩子接口类型
- 设置和偏好配置类型

### 类型分类

**业务核心类型**:
- `ActiveModule`, `ActiveView` - 应用模块和视图状态
- `BaseTask`, `Task`, `DayTask` 等 - 任务数据模型
- `Workspace`, `WorkspaceStats` - 工作空间管理
- `ActivityLog` - 操作审计日志

**UI交互类型**:
- `SortDirection`, `SortType` - 排序相关
- `DragState`, `DropAnimation` - 拖拽交互
- `MenuPosition` - 菜单定位
- `TimeSlice` - 时间片段

**数据分析类型**:
- `TaskStats`, `TrendData` - 统计分析
- `HeatmapData` - 活动热力图
- `MonthlyStats`, `YearlyStats` - 时间段统计

**工具函数类型**:
- `TimePrecision`, `TimeFields` - 时间处理
- `DragContext`, `ContainerIds` - 拖拽上下文
- `TimeContext` - 时间上下文匹配

**钩子接口类型**:
- `UseTaskActionsReturn` - 任务操作钩子
- `UseViewDragHandlingParams` - 拖拽处理钩子
- `UseOptimizedDataReturn` - 数据优化钩子

### 特色设计

**递增精度时间模型**:
- 支持从年到日的递增精度时间字段
- 确保不同时间尺度任务的兼容性
- 优化时间范围查询性能

**层级任务系统**:
- 完整的父子关系建模
- 支持无限层级嵌套
- 层级约束和验证

**工作空间隔离**:
- 完整的多租户类型支持
- 工作空间级别的数据隔离
- 统计和分析的工作空间感知

**类型安全保障**:
- 严格的TypeScript配置
- 完整的类型覆盖
- 运行时类型检查支持

---

*本文档详细介绍了Types模块的类型系统设计，为AI理解应用的类型安全机制提供完整的技术参考。*