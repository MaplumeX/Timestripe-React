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
await dataService.ensureDefaultWorkspace() // 确保默认工作空间存在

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

**任务CRUD操作**:
```typescript
// 任务管理
async createTask(taskData: TaskInput): Promise<Task>
async getTasks(): Promise<Task[]>
async getTaskById(id: string): Promise<Task | null>
async updateTask(id: string, updates: Partial<Task>): Promise<void>
async deleteTask(id: string): Promise<void>

// 层级管理
async createSubTask(parentId: string, taskData: SubTaskInput): Promise<Task>
async getChildTasks(parentId: string): Promise<Task[]>
async getRootTasks(): Promise<Task[]>
async moveTaskToParent(taskId: string, newParentId?: string): Promise<void>

// 时间段管理
async getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]>
async moveTaskToTimeSegment(taskId: string, newTimeSegmentKey: string): Promise<void>
```

**工作空间管理**:
```typescript
async createWorkspace(workspaceData: WorkspaceInput): Promise<Workspace>
async getWorkspaces(): Promise<Workspace[]>
async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<void>
async deleteWorkspace(id: string): Promise<void>
async getTasksByWorkspace(workspaceId: string): Promise<Task[]>
async getWorkspaceStats(workspaceId: string): Promise<WorkspaceStats>
async ensureDefaultWorkspace(): Promise<Workspace>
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
async addTask(taskData: TaskData): Promise<string> // 添加任务返回ID
async getAllTasks(): Promise<Task[]> // 获取所有任务
async updateTask(id: string, updates: Partial<Task>): Promise<void>
async deleteTask(id: string): Promise<void> // 级联删除子任务

// 索引查询
async getTasksByWorkspace(workspaceId: string): Promise<Task[]>
async getChildTasks(parentId: string): Promise<Task[]>
async getRootTasks(): Promise<Task[]> // parentId为null的任务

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
async getTaskStatsByPeriod(period: 'week' | 'month' | 'year'): Promise<TaskStats[]>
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
    tasks: {
      keyPath: 'id',
      indexes: ['createdAt', 'completed', 'parentId', 'level', 'workspaceId']
    },
    activityLogs: {
      keyPath: 'id', 
      indexes: ['timestamp', 'type', 'workspaceId']
    },
    workspaces: {
      keyPath: 'id',
      indexes: ['createdAt', 'isDefault']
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

**Task数据模型**:
```typescript
interface Task {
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
  parentId?: string // 父任务ID
  childrenIds: string[] // 子任务ID数组
  level: number // 层级深度(0=根任务)
  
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
  type: 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  entityType: 'task' | 'subtask'
  entityId: string
  title: string
  description?: string
  workspaceId: string
  timestamp: Date
  metadata?: {
    parentTaskId?: string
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
  isDefault?: boolean
  createdAt: Date
  updatedAt: Date
}
```

### 数据关系设计

**任务层级关系**:
- 父子关系通过 `parentId` 和 `childrenIds` 维护
- 支持无限层级嵌套
- 级联删除：删除父任务时自动删除所有子任务
- 层级一致性：移动任务时自动调整层级深度

**工作空间隔离**:
- 所有任务必须关联工作空间 (`workspaceId`)
- 活动日志按工作空间分组
- 支持工作空间级别的数据导出和备份

**时间段管理**:
```typescript
// 时间段key格式: "horizon:timeValue"
// 例: "days:2025-09-03", "weeks:2025-W36", "months:2025-09"
moveTaskToTimeSegment(taskId, "months:2025-09")
// 自动解析并更新 plannedYear=2025, plannedMonth=9
```

## 测试与质量

**当前状态**: 服务层未建立专门测试

**建议测试策略**:
```typescript
// 数据服务测试
describe('DataService', () => {
  test('任务CRUD操作完整性', async () => {})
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
- 大量任务查询性能 (1000+任务)
- 内存使用监控
- 数据迁移执行时间

**数据完整性保证**:
- 创建任务时自动记录活动日志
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
- 批量迁移：`migrateAllTasks()` 处理旧格式数据
- 增量更新：只迁移需要更新的数据
- 错误恢复：迁移失败时保持原数据不变

### Q: 工作空间删除时如何处理关联数据？
A: 
- 预检查：删除前验证是否存在关联任务
- 数据清理：提示用户先迁移或删除任务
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
- 任务CRUD和层级管理
- 工作空间管理功能
- 活动日志记录
- 数据迁移协调
- 时间段任务查询

**IndexedDBService.ts** (约500行) - 数据库操作服务
- IndexedDB连接管理
- 数据库版本升级处理  
- 索引查询优化
- 事务管理
- 批量操作支持

**InsightService.ts** - 数据分析服务
- 任务统计分析
- 完成趋势计算
- 活动热力图生成
- 工作效率分析

### 服务特性

**数据持久化**:
- 完全离线工作，数据存储在本地
- 支持大量数据存储 (理论上无限制)
- 自动备份和恢复机制

**业务逻辑处理**:
- 复杂的任务层级关系管理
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
- 任务完成趋势分析

---

*本文档详细介绍了Services模块的数据服务架构，为AI理解数据层提供完整的技术参考。*