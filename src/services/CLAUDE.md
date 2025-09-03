[根目录](../../CLAUDE.md) > [src](../) > **services**

# Services 模块 - 数据服务层

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化服务模块文档

## 模块职责

Services模块是Timestripe React应用的数据服务层，负责数据持久化、业务逻辑处理和数据访问抽象。主要包含DataService（业务逻辑层）和IndexedDBService（数据存储层），为应用提供完整的数据管理能力，包括任务CRUD操作、层级管理、活动日志记录等核心功能。

## 入口与启动

**服务初始化流程**:
```typescript
// DataService 单例模式
export const dataService = new DataService()

// 初始化调用链
dataService.init() → dbService.init() → IndexedDB数据库创建
```

**数据库结构**:
- 使用IndexedDB作为客户端存储
- 支持离线数据操作
- 数据版本管理和迁移机制

## 对外接口

### DataService 核心API

**任务管理**:
```typescript
// 基础CRUD操作
createTask(taskData: TaskInput): Promise<Task>
getTasks(): Promise<Task[]>
getTaskById(id: string): Promise<Task | null>
updateTask(id: string, updates: Partial<Task>): Promise<void>
deleteTask(id: string): Promise<void>

// 层级管理
createSubTask(parentId: string, taskData: SubTaskInput): Promise<Task>
getChildTasks(parentId: string): Promise<Task[]>
getRootTasks(): Promise<Task[]>
moveTaskToParent(taskId: string, newParentId?: string): Promise<void>
getTaskWithChildren(taskId: string): Promise<Task[]> // 递归获取
```

**时间段管理**:
```typescript
getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]>
moveTaskToTimeSegment(taskId: string, newTimeSegmentKey: string): Promise<void>
```

**活动日志**:
```typescript
logActivity(activityData: ActivityInput): Promise<void>
getActivityLogs(limit?: number, offset?: number): Promise<ActivityLog[]>
getActivityLogsByType(type: ActivityType, limit?: number): Promise<ActivityLog[]>
getActivityLogsByDateRange(startDate: Date, endDate: Date): Promise<ActivityLog[]>
```

**策展功能**:
```typescript
// 置顶和收藏 (部分实现)
getPinnedItems(): Promise<PinnedItem[]>
createPinnedItem(itemData: PinnedItemInput): Promise<PinnedItem>
getFavoriteItems(): Promise<FavoriteItem[]>
createFavoriteItem(itemData: FavoriteItemInput): Promise<FavoriteItem>
```

## 关键依赖与配置

### 核心依赖
- `IndexedDBService` - 底层数据存储服务
- `types/` - 完整的数据模型类型定义
- 浏览器 IndexedDB API

### 业务逻辑处理

**自动化操作**:
1. **活动日志记录**: 所有任务操作自动记录到ActivityLog
2. **时间字段管理**: 创建任务时自动计算时间字段
3. **层级关系维护**: 子任务创建/移动时自动更新父子关系
4. **数据一致性**: 删除任务时级联处理相关数据

**时间段解析**:
```typescript
// 时间段key格式: "horizon:timeValue"
// 例: "days:2025-09-03", "weeks:2025-W36", "months:2025-09"
moveTaskToTimeSegment(taskId, "months:2025-09")
// 自动解析并更新 plannedYear=2025, plannedMonth=9
```

## 数据模型

### 任务数据结构
```typescript
interface Task {
  id: string
  title: string
  description?: string
  completed: boolean
  backgroundColor?: string
  
  // 时间字段 (递增精度设计)
  plannedYear: number         // 必选
  plannedMonth?: number       // 可选 (1-12)
  plannedWeek?: number        // 可选 (年内周数)
  plannedDay?: Date          // 可选 (完整日期)
  
  // 层级字段
  parentId?: string
  childrenIds: string[]
  level: number
  
  // 系统字段
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
  customOrder?: number
  createdAt: Date
  updatedAt: Date
}
```

### 活动日志结构
```typescript
interface ActivityLog {
  id: string
  type: 'task_created' | 'task_completed' | 'task_deleted' | 'task_updated'
  entityType: 'task' | 'subtask'
  entityId: string
  title: string
  timestamp: Date
  metadata?: {
    parentTaskId?: string
    timeSpent?: number
  }
}
```

## 测试与质量

**当前状态**: 无专门的服务层测试

**建议测试框架**:
- 单元测试: Vitest
- 数据库操作测试: 使用内存IndexedDB模拟
- 集成测试: 测试DataService与IndexedDBService交互

**关键测试场景**:
1. **CRUD操作**: 任务创建、读取、更新、删除
2. **层级管理**: 子任务创建、父子关系维护、级联删除
3. **时间段操作**: 时间字段解析、任务移动、时间上下文匹配
4. **活动日志**: 操作记录的准确性和完整性
5. **数据迁移**: 旧数据格式的升级处理
6. **错误处理**: 异常情况的恢复机制

## 常见问题 (FAQ)

### Q: 如何扩展新的任务属性？
A: 
1. 更新 `types/index.ts` 中的Task接口
2. 在DataService中添加相应的处理逻辑
3. 在IndexedDBService中更新数据库结构
4. 编写数据迁移逻辑处理现有数据

### Q: 活动日志是如何工作的？
A: 
- 所有任务操作（CRUD）都会自动调用 `logActivity()`
- 记录操作类型、实体信息、时间戳等
- 支持按类型、时间范围查询日志
- 为进度追踪和用户行为分析提供数据基础

### Q: 时间字段的设计理念是什么？
A: 
- **递增精度**: plannedYear → plannedMonth → plannedWeek → plannedDay
- **兼容性**: 不同时间地平线任务可共存
- **可扩展**: 支持未来添加更精细的时间单位
- **查询友好**: 便于按时间范围筛选任务

### Q: 如何处理大量任务的性能问题？
A: 
- IndexedDB天然支持索引和分页查询
- 实现批量操作减少数据库访问
- 在Context层实现缓存机制
- 考虑虚拟滚动优化大列表渲染

## 相关文件清单

### 核心服务文件

**DataService.ts** (385行) - 业务逻辑服务
- 任务CRUD操作，支持完整的生命周期管理
- 层级管理功能，支持无限嵌套任务结构
- 时间段管理，支持跨时间维度任务移动
- 自动活动日志记录，追踪所有用户操作
- 策展功能基础框架 (部分实现)

**IndexedDBService.ts** - 数据存储服务
- IndexedDB封装和抽象
- 数据库结构定义和版本管理
- 底层CRUD操作实现
- 索引和查询优化

### 特色功能

**智能层级管理**:
- 子任务自动继承父任务时间字段
- 父任务删除时级联处理子任务
- 支持任务在层级间移动
- 维护childrenIds双向关系

**活动日志系统**:
- 操作类型区分: task_created, task_completed, task_deleted, task_updated
- 实体类型区分: task vs subtask
- 元数据支持: 父任务关系、操作时长等
- 为后续数据分析和用户洞察提供基础

**时间段解析引擎**:
- 支持多种时间格式解析
- 自动计算和更新时间字段
- 跨时间维度数据迁移
- 时间上下文匹配算法

---

*本文档全面描述了Services模块的数据管理架构，为AI理解业务逻辑和数据流提供详细指南。*