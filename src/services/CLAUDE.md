[根目录](../../CLAUDE.md) > [src](../) > **services**

# Services 模块 - 数据服务层

## 变更记录 (Changelog)
- **2025-09-11 14:01:21** - 更新服务模块文档，新增工作空间管理和InsightService
- **2025-09-03 16:38:34** - 初始化服务模块文档

## 模块职责

Services模块是Timestripe React应用的数据服务层，负责数据持久化、业务逻辑处理和外部API集成。通过分层架构设计，提供统一的数据访问接口，支持IndexedDB本地存储、数据迁移、活动日志追踪、工作空间管理和数据分析服务。

## 入口与启动

**服务初始化流程**:
```typescript
// DataService初始化
await dataService.init() // 初始化IndexedDBService

// 服务依赖关系
DataService → IndexedDBService → IndexedDB浏览器API
InsightService → DataService → 数据聚合和统计
```

**核心服务实例**:
- `dataService`: 主数据服务单例
- `dbService`: IndexedDB操作服务
- `insightService`: 数据分析服务

## 对外接口

### DataService - 主数据服务

**目标CRUD操作**:
```typescript
// 目标管理
async createGoal(goalData: GoalInput): Promise<Goal>
async getGoals(): Promise<Goal[]>
async getGoalById(id: string): Promise<Goal | null>
async updateGoal(id: string, updates: Partial<Goal>): Promise<void>
async deleteGoal(id: string): Promise<void>

// 层级管理
async createSubGoal(parentId: string, goalData: SubGoalInput): Promise<Goal>
async getChildGoals(parentId: string): Promise<Goal[]>
async getRootGoals(): Promise<Goal[]>
async moveGoalToParent(goalId: string, newParentId?: string): Promise<void>

// 时间段管理
async getGoalsInTimeSegment(timeSegmentKey: string): Promise<Goal[]>
async moveGoalToTimeSegment(goalId: string, newTimeSegmentKey: string): Promise<void>
```

**工作空间管理**:
```typescript
async createWorkspace(workspaceData: WorkspaceInput): Promise<Workspace>
async getWorkspaces(): Promise<Workspace[]>
async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<void>
async deleteWorkspace(id: string): Promise<void>
async getGoalsByWorkspace(workspaceId: string): Promise<Goal[]>
async getWorkspaceStats(workspaceId: string): Promise<WorkspaceStats>
```

**活动日志**:
```typescript
async getActivityLogs(limit?: number, offset?: number): Promise<ActivityLog[]>
async getActivityLogsByWorkspace(workspaceId: string, limit?: number, offset?: number): Promise<ActivityLog[]>
async logActivity(activityData: ActivityInput): Promise<void>
async getActivityLogsByType(type: ActivityType, limit?: number): Promise<ActivityLog[]>
async getActivityLogsByDateRange(startDate: Date, endDate: Date): Promise<ActivityLog[]>
```

### IndexedDBService - 数据库操作服务

**数据库管理**:
```typescript
async init(): Promise<void> // 初始化数据库连接和表结构
async addGoal(goalData: GoalData): Promise<string> // 添加目标返回ID
async getAllGoals(): Promise<Goal[]> // 获取所有目标
async updateGoal(id: string, updates: Partial<Goal>): Promise<void>
async deleteGoal(id: string): Promise<void> // 级联删除子目标

// 索引查询
async getGoalsByWorkspace(workspaceId: string): Promise<Goal[]>
async getChildGoals(parentId: string): Promise<Goal[]>
async getRootGoals(): Promise<Goal[]> // parentId为null的目标

// 工作空间操作
async addWorkspace(workspaceData: WorkspaceData): Promise<string>
async getAllWorkspaces(): Promise<Workspace[]>
async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<void>
async deleteWorkspace(id: string): Promise<void>
```

**数据库版本管理**:
- 当前版本: v9 (支持活动日志工作空间索引)
- 支持自动数据库升级和索引创建
- 向后兼容旧版本数据结构

### InsightService - 数据分析服务

**统计分析**:
```typescript
async getGoalStatsByPeriod(period: 'week' | 'month' | 'year'): Promise<GoalStats[]>
async getCompletionTrends(workspaceId: string, days: number): Promise<TrendData[]>
async getActivityHeatmap(workspaceId: string, year: number): Promise<HeatmapData>
async getWorkspaceInsights(workspaceId: string): Promise<WorkspaceInsights>
```

## 关键依赖与配置

### 技术依赖
- **IndexedDB API**: 浏览器原生数据库，支持事务和索引
- **TypeScript**: 完整类型支持，确保数据安全
- **nanoid**: 生成唯一ID标识符

### 数据库配置
```typescript
// IndexedDB配置
const DB_CONFIG = {
  name: 'TimestripeDB',
  version: 9,
  stores: {
    goals: {
      keyPath: 'id',
      indexes: ['createdAt', 'completed', 'parentId', 'level', 'workspaceId']
    },
    activityLogs: {
      keyPath: 'id', 
      indexes: ['timestamp', 'type', 'workspaceId']
    },
    workspaces: {
      keyPath: 'id',
      indexes: ['createdAt']
    }
  }
}
```

### 服务配置
- **自动初始化**: 首次调用时自动初始化数据库
- **错误处理**: 完整的异常捕获和错误传播
- **事务支持**: 复杂操作使用数据库事务确保一致性
- **批量操作**: 支持批量数据处理提升性能

## 数据模型

### 核心数据结构

**Goal数据模型**:
```typescript
interface Goal {
  id: string // 唯一标识符
  title: string
  description?: string
  completed: boolean
  backgroundColor?: string
  workspaceId: string
  
  // 时间字段 - 递增精度设计
  plannedYear: number // 必选：年份
  plannedMonth?: number // 可选：月份(1-12)
  plannedWeek?: number // 可选：周数(年内第几周)
  plannedDay?: Date // 可选：具体日期
  
  // 层级管理
  parentId?: string // 父目标ID
  childrenIds: string[] // 子目标ID数组
  level: number // 层级深度(0=根目标)
  
  // 系统字段
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
  createdAt: Date
  updatedAt: Date
  customOrder?: number // 拖拽排序
}
```

**ActivityLog数据模型**:
```typescript
interface ActivityLog {
  id: string
  type: 'goal_created' | 'goal_completed' | 'goal_deleted' | 'goal_updated'
  entityType: 'goal' | 'subgoal'
  entityId: string
  title: string
  description?: string
  workspaceId: string
  timestamp: Date
  metadata?: {
    parentGoalId?: string
    timeSpent?: number
  }
}
```

**Workspace数据模型**:
```typescript
interface Workspace {
  id: string
  name: string
  description?: string
  color?: string
  createdAt: Date
  updatedAt: Date
}
```

### 数据关系设计

**目标层级关系**:
- 父子关系通过 `parentId` 和 `childrenIds` 维护
- 支持无限层级嵌套
- 级联删除：删除父目标时自动删除所有子目标
- 层级一致性：移动目标时自动调整层级深度

**工作空间隔离**:
- 所有目标必须关联工作空间 (`workspaceId`)
- 活动日志按工作空间分组
- 支持工作空间级别的数据导出和备份

**时间段管理**:
```typescript
// 时间段key格式: "horizon:timeValue"
// 例: "days:2025-09-03", "weeks:2025-W36", "months:2025-09"
moveGoalToTimeSegment(goalId, "months:2025-09")
// 自动解析并更新 plannedYear=2025, plannedMonth=9
```

## 测试与质量

**当前状态**: 服务层未建立专门测试

**建议测试策略**:
```typescript
// 数据服务测试
describe('DataService', () => {
  test('目标CRUD操作完整性', async () => {})
  test('层级关系维护正确性', async () => {})
  test('工作空间数据隔离', async () => {})
  test('活动日志记录准确性', async () => {})
})

// 数据库服务测试
describe('IndexedDBService', () => {
  test('数据库初始化和升级', async () => {})
  test('索引查询性能', async () => {})
  test('事务完整性', async () => {})
  test('大数据量处理', async () => {})
})
```

**性能监控**:
- IndexedDB操作响应时间
- 大量目标查询性能 (1000+目标)
- 内存使用监控
- 数据迁移执行时间

**数据完整性保证**:
- 创建目标时自动记录活动日志
- 删除操作的级联处理
- 数据库事务确保原子性操作
- 定期数据一致性检查

## 常见问题 (FAQ)

### Q: 如何处理大量数据的查询性能？
A: 
1. 合理使用IndexedDB索引 (workspaceId, parentId等)
2. 分页查询减少单次数据量
3. 缓存频繁查询的结果
4. 考虑Web Worker进行后台数据处理

### Q: 数据迁移策略是什么？
A: 
- 版本检测：在DataContext中检查数据格式
- 批量迁移：`migrateAllGoals()` 处理旧格式数据
- 增量更新：只迁移需要更新的数据
- 错误恢复：迁移失败时保持原数据不变

### Q: 工作空间删除时如何处理关联数据？
A: 
- 预检查：删除前验证是否存在关联目标
- 数据清理：提示用户先迁移或删除目标
- 最后工作空间保护：至少保留一个工作空间
- 活动日志保留：保留历史日志用于审计

### Q: 如何保证跨页面的数据同步？
A: 
- 使用React Context全局状态管理
- 增量更新策略减少不必要的重新加载
- 考虑使用BroadcastChannel进行跨标签页同步

## 相关文件清单

### 核心服务文件

**DataService.ts** (483行) - 主数据服务
- 目标CRUD和层级管理
- 工作空间管理功能
- 活动日志记录
- 数据迁移协调
- 时间段目标查询

**IndexedDBService.ts** (约500行) - 数据库操作服务
- IndexedDB连接管理
- 数据库版本升级处理  
- 索引查询优化
- 事务管理
- 批量操作支持

**InsightService.ts** - 数据分析服务
- 目标统计分析
- 完成趋势计算
- 活动热力图生成
- 工作效率分析

### 服务特性

**数据持久化**:
- 完全离线工作，数据存储在本地
- 支持大量数据存储 (理论上无限制)
- 自动备份和恢复机制

**业务逻辑处理**:
- 复杂的目标层级关系管理
- 智能时间字段处理
- 工作空间数据隔离
- 完整的操作审计日志

**性能优化**:
- 索引优化的数据库查询
- 批量操作减少数据库访问
- 增量更新避免全量刷新
- 缓存策略减少重复计算

**高级功能**:
- 数据分析和洞察服务
- 多工作空间管理
- 活动热力图生成
- 目标完成趋势分析

---

*本文档详细介绍了Services模块的数据服务架构，为AI理解数据层提供完整的技术参考。*