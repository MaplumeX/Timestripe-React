[根目录](../../CLAUDE.md) > [src](../) > **contexts**

# Contexts 模块 - 全局状态管理

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化上下文模块文档

## 模块职责

Contexts模块负责Timestripe React应用的全局状态管理，通过React Context API提供数据共享和状态同步。主要包含数据管理上下文（DataContext）和用户设置上下文（SettingsContext），为整个应用提供统一的状态访问接口。

## 入口与启动

**初始化顺序**:
```tsx
<SettingsProvider>
  <DataProvider>
    <App />
  </DataProvider>
</SettingsProvider>
```

**启动流程**:
1. `SettingsProvider` 初始化用户偏好设置
2. `DataProvider` 初始化数据服务，执行数据迁移
3. 通过 `refreshData()` 加载所有目标和相关数据
4. 提供全局状态访问hooks

## 对外接口

### DataContext 接口

**核心状态**:
```typescript
interface DataContextType {
  // 目标状态
  goals: Goal[]
  dayGoals: DayGoal[]
  weekGoals: WeekGoal[]
  monthGoals: MonthGoal[]
  yearGoals: YearGoal[]
  
  // 管理数据
  pinnedItems: PinnedItem[]
  favoriteItems: FavoriteItem[]
  boards: Board[]
  
  // 系统状态
  loading: boolean
  error: string | null
  
  // 操作方法
  refreshData: () => Promise<void>
  createGoal: (goal: GoalInput) => Promise<Goal>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  deleteGoal: (id: string) => Promise<void>
  
  // 层级管理
  createSubGoal: (parentId: string, goalData: SubGoalInput) => Promise<Goal>
  getChildGoals: (parentId: string) => Promise<Goal[]>
  getRootGoals: () => Promise<Goal[]>
  moveGoalToParent: (goalId: string, newParentId?: string) => Promise<void>
  
  // 活动日志
  getActivityLogs: (limit?: number, offset?: number) => Promise<ActivityLog[]>
}
```

**Hook使用**:
```typescript
const { goals, createGoal, updateGoal } = useData()
```

### SettingsContext 接口

**用户设置状态**:
```typescript
interface SettingsContextType {
  columnSortStates: Record<string, { type: SortType, direction: SortDirection }>
  updateColumnSort: (column: string, type: SortType, direction: SortDirection) => void
  // 可扩展更多设置项
}
```

## 关键依赖与配置

### 核心依赖
- `services/DataService` - 数据操作服务
- `utils/dataMigration` - 数据迁移逻辑
- `utils/goalTimeUtils` - 时间字段处理
- `types/` - 完整类型定义

### 数据持久化
- 通过 `DataService` 与 `IndexedDBService` 交互
- 支持数据迁移和版本升级
- 自动执行数据一致性检查

## 数据模型

### 状态结构
```typescript
// DataProvider内部状态
const [goals, setGoals] = useState<Goal[]>([])
const [dayGoals, setDayGoals] = useState<DayGoal[]>([])
const [weekGoals, setWeekGoals] = useState<WeekGoal[]>([])
const [monthGoals, setMonthGoals] = useState<MonthGoal[]>([])
const [yearGoals, setYearGoals] = useState<YearGoal[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)
```

### 数据同步策略
1. **全量刷新**: `refreshData()` 重新加载所有数据
2. **增量更新**: 创建操作后直接更新对应state
3. **乐观更新**: 部分操作采用乐观更新提升体验
4. **错误处理**: 操作失败时回滚状态并显示错误

### 时间字段处理
- 创建目标时自动计算时间字段 (`plannedYear`, `plannedMonth`等)
- 支持通过 `defaultDate` 参数自定义时间上下文
- 子目标继承父目标的时间字段设置

## 测试与质量

**当前状态**: 无专门的Context测试

**建议测试场景**:
- Context Provider初始化流程
- 数据CRUD操作的状态同步
- 错误状态的处理和恢复
- 数据迁移逻辑的正确性
- 目标层级操作的数据一致性

**性能优化**:
- 使用 `useMemo` 缓存计算密集型状态
- 避免不必要的Context重新渲染
- 合理拆分Context避免过度耦合

## 常见问题 (FAQ)

### Q: 如何添加新的全局状态？
A: 
1. 在对应Context接口中添加状态类型
2. 在Provider中添加useState管理
3. 更新Context value对象
4. 在相关操作方法中处理状态更新

### Q: 数据迁移是如何工作的？
A: 
- 在 `refreshData()` 中检查是否需要迁移
- 使用 `migrateAllGoals()` 处理旧数据格式
- 批量更新到数据库并同步到状态
- 确保向后兼容性

### Q: 目标层级关系如何维护？
A: 
- 创建子目标时更新父目标的 `childrenIds`
- 同步更新全局goals状态和分类目标状态
- 删除目标时级联处理子目标关系
- 通过 `level` 字段控制显示层级

### Q: 如何处理Context性能问题？
A: 
- 考虑将大型Context拆分为多个小Context
- 使用 `React.memo` 包装消费组件
- 避免在Context value中创建新对象
- 合理使用 `useCallback` 缓存回调函数

## 相关文件清单

### 核心文件
- `DataContext.tsx` - 数据管理上下文，533行代码
  - 目标CRUD操作
  - 层级管理功能
  - 数据迁移处理
  - 活动日志管理
  
- `SettingsContext.tsx` - 用户设置上下文
  - 列排序状态管理
  - 用户偏好设置
  - 可扩展设置框架

### 关键特性

**DataContext核心功能**:
- 分类目标管理 (按时间地平线分类)
- 增量状态更新优化
- 完整的错误处理机制
- 数据迁移自动化执行
- 活动日志追踪

**性能优化措施**:
- 创建操作使用增量更新而非全量刷新
- 子目标创建时同步更新父目标的 `childrenIds`
- 批量操作减少数据库访问次数
- 合理的错误边界处理

---

*本文档详细描述了Contexts模块的状态管理架构，为AI开发提供完整的上下文信息。*