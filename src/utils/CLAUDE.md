[根目录](../../CLAUDE.md) > [src](../) > **utils**

# Utils 模块 - 工具函数库

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化工具模块文档

## 模块职责

Utils模块提供Timestripe React应用的纯函数工具库，包含时间处理、任务排序、拖拽操作、数据迁移等核心算法。这些工具函数独立于React组件，具有良好的可测试性和复用性，为应用的业务逻辑提供稳定的基础设施。

## 入口与启动

**模块组织方式**:
```
utils/
├── dateUtils.ts          # 日期处理基础函数
├── dateFilters.ts        # 日期筛选和过滤
├── taskTimeUtils.ts      # 任务时间字段处理
├── timeNavigationUtils.ts # 时间导航计算
├── taskSorting.ts        # 任务排序算法
├── crossColumnDrag.ts    # 跨列拖拽逻辑
├── dataMigration.ts      # 数据迁移工具
└── ...
```

**使用模式**:
```typescript
// 按需导入具体工具函数
import { formatDate, addDays } from '../utils/dateUtils'
import { sortTasksByField, reorderTasks } from '../utils/taskSorting'
import { createTaskTimeFields, matchesTimeContext } from '../utils/taskTimeUtils'
```

## 对外接口

### 时间处理工具

**dateUtils.ts** - 基础日期操作
```typescript
// 日期格式化
formatDate(date: Date, format: string): string
formatWeekRange(date: Date): string
formatMonthYear(date: Date): string

// 日期计算
addDays(date: Date, days: number): Date
addWeeks(date: Date, weeks: number): Date
addMonths(date: Date, months: number): Date
getWeekNumber(date: Date): number
```

**taskTimeUtils.ts** - 任务时间字段处理
```typescript
// 时间字段生成
createTaskTimeFields(date: Date, precision: TimePrecision): TimeFields
matchesTimeContext(task: Task, referenceDate: Date, horizon: string): boolean
generateTimeSegmentKey(date: Date, horizon: string): string

// 时间上下文验证
isTaskInTimeRange(task: Task, startDate: Date, endDate: Date): boolean
getTaskTimeContext(task: Task): TimeContext
```

**timeNavigationUtils.ts** - 时间导航工具
```typescript
// 边界检查
isDateAtMinBoundary(date: Date): boolean
isDateAtMaxBoundary(date: Date): boolean
isTodayDisabled(currentDate: Date, unit: TimeUnit): boolean

// 安全导航
addDaysWithBoundary(date: Date, days: number): Date
addMonthsWithBoundary(date: Date, months: number): Date
addYearsWithBoundary(year: number, years: number): Date
```

### 任务处理工具

**taskSorting.ts** - 任务排序和重排序
```typescript
// 排序功能
sortTasksByField<T>(tasks: T[], sortType: SortType, direction: SortDirection): T[]
sortTasksByCreatedAt<T>(tasks: T[]): T[]

// 拖拽重排序
reorderTasks<T>(tasks: T[], activeId: string, overId: string): T[]
arrayMove<T>(array: T[], from: number, to: number): T[]

// 排序类型
type SortType = 'createdAt' | 'updatedAt' | 'alphabetical' | 'backgroundColor' | 'custom'
type SortDirection = 'asc' | 'desc'
```

**crossColumnDrag.ts** - 跨列拖拽逻辑
```typescript
// 容器ID生成
generateContainerIds(referenceDate: Date): ContainerIds

// 拖拽上下文检测
detectDragContext(activeId: string, overId: string, containers: ContainerIds): DragContext
calculateTimeTransition(fromContainer: string, toContainer: string): TimeTransition
```

### 数据处理工具

**dataMigration.ts** - 数据迁移和版本升级
```typescript
// 迁移检测
needsMigration(task: Task): boolean
migrateAllTasks(tasks: Task[]): Task[]

// 数据版本处理
migrateTaskTimeFields(task: Task): Task
validateTaskData(task: Task): ValidationResult
```

**timeSegmentUtils.ts** - 时间段工具
```typescript
// 时间段处理
parseTimeSegmentKey(key: string): TimeSegmentInfo
createTimeSegmentKey(date: Date, horizon: string): string
getTimeSegmentTasks(tasks: Task[], segmentKey: string): Task[]
```

## 关键依赖与配置

### 外部依赖
- **无外部运行时依赖** - 所有工具函数使用原生JavaScript API
- **类型依赖**: `types/index.ts` - 为了类型安全

### 设计原则
1. **纯函数**: 无副作用，便于测试和推理
2. **类型安全**: 完整的TypeScript类型支持
3. **性能优化**: 针对大数据量的算法优化
4. **边界处理**: 完善的边界条件和错误处理

### 常用配置常量

**时间边界配置**:
```typescript
const TIME_BOUNDARIES = {
  MIN_YEAR: 2020,
  MAX_YEAR: 2030,
  DEFAULT_TIME_ZONE: 'Asia/Shanghai'
}
```

**排序配置**:
```typescript
const SORT_CONFIG = {
  CACHE_SIZE: 100,
  DEBOUNCE_MS: 300,
  PERFORMANCE_THRESHOLD: 1000 // 任务数量阈值
}
```

## 数据模型

### 核心数据结构

**时间字段模型**:
```typescript
interface TimeFields {
  plannedYear: number
  plannedMonth?: number
  plannedWeek?: number  
  plannedDay?: Date
}

type TimePrecision = 'year' | 'month' | 'week' | 'day'
```

**时间上下文**:
```typescript
interface TimeContext {
  year: number
  month?: number
  week?: number
  day?: Date
  horizon: string
}
```

**拖拽上下文**:
```typescript
interface DragContext {
  isTimeTransition: boolean
  fromHorizon: string
  toHorizon: string
  requiresTimeUpdate: boolean
}
```

### 算法复杂度

**排序算法**:
- `sortTasksByField`: O(n log n) - 使用原生sort
- `reorderTasks`: O(n) - 线性查找和移动
- 大数据集优化: 使用缓存和增量更新

**时间计算**:
- `matchesTimeContext`: O(1) - 简单比较操作
- `createTaskTimeFields`: O(1) - 直接计算
- 周数计算使用高效算法

## 测试与质量

**当前状态**: 部分工具函数有测试文件
- 发现测试文件: `test-collapse-state-sync.js`, `test-description-icon.js`

**建议测试覆盖**:
```typescript
// 时间处理函数测试
describe('dateUtils', () => {
  test('formatDate handles various formats', () => {})
  test('addDays respects month boundaries', () => {})
  test('getWeekNumber follows ISO standard', () => {})
})

// 排序算法测试
describe('taskSorting', () => {
  test('sortTasksByField maintains stability', () => {})
  test('reorderTasks handles edge cases', () => {})
  test('performance with large datasets', () => {})
})
```

**性能基准测试**:
- 1000+任务的排序性能
- 跨时间维度拖拽响应时间
- 数据迁移的内存使用

## 常见问题 (FAQ)

### Q: 如何添加新的排序类型？
A: 
1. 更新 `SortType` 类型定义
2. 在 `sortTasksByField` 中添加排序逻辑
3. 更新相关UI组件的排序选项
4. 添加对应的测试用例

### Q: 时间地平线如何处理时区？
A: 
- 当前使用本地时区进行计算
- 所有时间比较在同一时区内进行
- 未来可考虑支持多时区

### Q: 数据迁移的策略是什么？
A: 
- 检测旧数据格式 (`needsMigration`)
- 批量迁移避免性能问题
- 保持向后兼容性
- 迁移过程中的错误恢复

### Q: 如何优化大量任务的排序性能？
A: 
- 使用缓存避免重复计算
- 实现增量排序算法
- 考虑虚拟滚动减少DOM操作
- 使用Web Workers进行后台计算

## 相关文件清单

### 时间处理工具

**dateUtils.ts** - 基础日期操作函数
- 日期格式化和显示
- 日期算术计算
- 周数和月份处理

**dateFilters.ts** - 日期筛选和过滤
- 日期范围过滤
- 时间段筛选器
- 日期匹配算法

**taskTimeUtils.ts** - 任务时间字段处理
- 时间字段生成和验证
- 时间上下文匹配
- 时间段键值生成

**timeNavigationUtils.ts** - 时间导航计算
- 时间边界检查和限制
- 安全的时间导航操作
- 今天按钮状态计算

**timeSegmentUtils.ts** - 时间段工具
- 时间段解析和生成
- 时间段任务筛选
- 跨时间段数据处理

### 任务处理工具

**taskSorting.ts** - 任务排序核心算法
- 多种排序策略实现
- 拖拽重排序逻辑
- 排序性能优化

**crossColumnDrag.ts** - 跨列拖拽处理
- 容器ID生成和管理
- 拖拽上下文检测
- 时间转换计算

**singleViewCrossColumnDrag.ts** - 单视图跨列拖拽
- 单一时间视图的拖拽逻辑
- 简化的跨列操作
- 视图特定优化

### 数据管理工具

**dataMigration.ts** - 数据迁移和升级
- 数据版本检测
- 自动迁移逻辑
- 数据完整性验证

**sortPreviewTexts.ts** - 排序预览文本
- 排序操作的用户提示
- 多语言支持准备
- 操作反馈文案

### 特色算法

**高效排序算法**:
- 支持多字段排序组合
- 缓存机制减少重复计算
- 稳定排序保证相对顺序

**智能时间匹配**:
- 递增精度时间字段匹配
- 跨时间尺度任务查询
- 时区感知的时间计算

**安全拖拽机制**:
- 拖拽边界检测
- 无效操作预防
- 拖拽状态恢复

---

*本文档全面介绍了Utils模块的工具函数设计和实现，为AI理解应用核心算法提供详细技术参考。*