[根目录](../../CLAUDE.md) > [src](../) > **services**

# 数据服务层

## 模块职责

数据服务层是 OpenHorizons 的核心数据访问层，提供完整的本地数据管理能力。采用分层架构设计，将业务逻辑与底层存储分离，确保数据操作的一致性和可靠性。

核心职责：
- **业务逻辑封装**：DataService 提供高级业务操作接口
- **数据持久化**：IndexedDBService 处理底层存储细节  
- **活动日志系统**：自动记录用户操作历史
- **数据迁移管理**：支持数据结构升级和历史数据兼容
- **时间段任务管理**：基于时间维度的任务查询和排序

## 入口与启动

### 主要入口点
- `DataService.ts` - 业务逻辑服务层（429行）
- `IndexedDBService.ts` - IndexedDB 操作封装（508行）

### 服务架构
```
DataContext (React层)
    ↓
DataService (业务逻辑层)
    ↓  
IndexedDBService (数据访问层)
    ↓
IndexedDB (浏览器存储)
```

### 初始化流程
```typescript
// 自动初始化流程
1. DataService.init()
   ├── IndexedDBService.init()
   ├── 数据库版本检查 (当前v5)
   ├── 对象存储创建/更新
   └── sortOrder迁移检查

2. DataContext 加载
   ├── 数据获取 (getTasks, getPinnedItems等)
   ├── 数据迁移检查 (时间字段迁移)  
   └── 状态同步到React组件
```

## 对外接口

### DataService 主要接口
```typescript
class DataService {
  // 任务管理
  async createTask(taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<Task>
  async getTasks(): Promise<Task[]>
  async updateTask(id: string, updates: Partial<Task>): Promise<void>
  async deleteTask(id: string): Promise<void>
  
  // 层级管理
  async createSubTask(parentId: string, taskData: SubTaskData): Promise<Task>
  async getChildTasks(parentId: string): Promise<Task[]>
  async getRootTasks(): Promise<Task[]>
  async moveTaskToParent(taskId: string, newParentId?: string): Promise<void>
  
  // 时间段管理
  async getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]>
  async reorderTasksInTimeSegment(timeSegmentKey: string, taskIds: string[]): Promise<void>
  async moveTaskToTimeSegment(taskId: string, newTimeSegmentKey: string): Promise<void>
  
  // 活动日志
  async logActivity(activityData: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void>
  async getActivityLogs(limit?: number, offset?: number): Promise<ActivityLog[]>
}
```

### IndexedDBService 核心接口
```typescript
class IndexedDBService {
  // 基础CRUD操作
  async addTask(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<string>
  async getTask(id: string): Promise<Task | null>
  async getAllTasks(): Promise<Task[]>
  async updateTask(id: string, updates: Partial<Task>): Promise<void>
  async deleteTask(id: string): Promise<void>
  
  // 索引查询
  async getChildTasks(parentId: string): Promise<Task[]>
  async getRootTasks(): Promise<Task[]>
  async getTasksInTimeSegment(timeSegmentKey: string): Promise<Task[]>
  async getMaxSortOrderInTimeSegment(timeSegmentKey: string): Promise<number>
}
```

## 关键依赖与配置

### 数据库配置
```typescript
// IndexedDBService 配置
const dbName = 'TimestripeDB'
const version = 5  // 当前数据库版本

// 对象存储结构
ObjectStores = {
  'tasks': {
    keyPath: 'id',
    indexes: ['createdAt', 'completed', 'parentId', 'level', 'sortOrder']
  },
  'activityLogs': {
    keyPath: 'id', 
    indexes: ['timestamp', 'type', 'entityType']
  }
}
```

### 自动迁移机制
```typescript
// 数据库升级时自动执行
request.onupgradeneeded = (event) => {
  // 1. 创建新对象存储
  // 2. 添加新索引
  // 3. 触发sortOrder迁移检查
}

// 应用启动时执行
await dataService.init()
// 1. 检查时间字段迁移需求
// 2. 执行批量数据更新
// 3. 同步到React状态
```

## 数据模型

### 核心实体关系
```typescript
Task (主实体)
├── id: string (主键)
├── parentId?: string (外键 -> Task.id) 
├── childrenIds: string[] (子任务ID列表)
├── 时间字段 (递增精度设计)
│   ├── plannedYear: number (必需)
│   ├── plannedMonth?: number (月级+)
│   ├── plannedWeek?: number (周级)
│   └── plannedDay?: Date (日级+)
├── sortOrder: number (时间段内排序)
└── horizon: 'hours'|'days'|'weeks'|'months'|'years'

ActivityLog (活动记录)
├── id: string (主键)
├── type: 'task_created'|'task_completed'|'task_deleted'|'task_updated' 
├── entityId: string (外键 -> Task.id)
├── timestamp: Date (创建时间)
└── metadata: { parentTaskId?, timeSpent? }
```

### 时间段标识系统
```typescript
// 时间段键格式规范
generateTimeSegmentKey(task: Task): string {
  switch (task.horizon) {
    case 'days':  return `days:${task.plannedDay.toISOString().split('T')[0]}`     // "days:2024-08-28"
    case 'weeks': return `weeks:${task.plannedYear}-W${task.plannedWeek.pad(2)}`  // "weeks:2024-W34"  
    case 'months': return `months:${task.plannedYear}-${task.plannedMonth.pad(2)}`// "months:2024-08"
    case 'years': return `years:${task.plannedYear}`                              // "years:2024"
  }
}
```

### sortOrder 排序机制
```typescript
// 新任务sortOrder分配逻辑
async createTask(taskData) {
  const timeSegmentKey = generateTimeSegmentKey(taskData)
  const maxSortOrder = await dbService.getMaxSortOrderInTimeSegment(timeSegmentKey)
  taskData.sortOrder = maxSortOrder + 1  // 追加到末尾
}

// 子任务继承父任务时间字段，但参与同一时间段排序
async createSubTask(parentId, taskData) {
  const parentTask = await getTask(parentId)
  taskData.plannedYear = parentTask.plannedYear
  taskData.plannedMonth = parentTask.plannedMonth
  // ... 继承其他时间字段
  
  // 参与时间段排序，而非层级排序
  const timeSegmentKey = generateTimeSegmentKey(taskData)
  taskData.sortOrder = await getMaxSortOrderInTimeSegment(timeSegmentKey) + 1
}
```

## 测试与质量

### 当前测试状态
- **数据迁移测试**: `test-migration.js` 验证数据升级流程
- **排序系统测试**: `test-new-sortorder.js` 验证sortOrder逻辑  
- **层级关系测试**: `test-subtask-activity.js` 验证父子任务关系
- **数据一致性测试**: `verify-sortorder.js` 验证排序数据完整性

### 质量保障措施
```typescript
// 1. 事务安全
async deleteTask(id: string) {
  const transaction = db.transaction(['tasks'], 'readwrite')
  // 确保父子关系更新和任务删除在同一事务中
}

// 2. 数据完整性检查
async addTask(taskData) {
  // 自动添加默认字段
  const newTask = {
    ...taskData,
    childrenIds: taskData.childrenIds || [],
    level: taskData.level || 0,
    sortOrder: taskData.sortOrder || 0
  }
}

// 3. 错误恢复
try {
  await dbOperation()
} catch (error) {
  console.warn('Database operation failed:', error)
  // 不阻断应用运行
}
```

### 性能优化
- **分页查询**: getActivityLogs 支持 limit/offset
- **索引优化**: 关键查询字段建立复合索引
- **批量操作**: 数据迁移使用批量更新减少事务开销

## 常见问题 (FAQ)

### Q: 如何添加新的数据实体？
A: 需要同时更新：
1. `types/index.ts` 添加TypeScript接口
2. `IndexedDBService.ts` 创建对应对象存储
3. `DataService.ts` 添加业务逻辑方法
4. `DataContext.tsx` 暴露到React层

### Q: 数据库版本升级如何处理？
A: 修改 `IndexedDBService.version` 并在 `onupgradeneeded` 中添加升级逻辑。系统会自动检测版本变化并执行迁移。

### Q: 如何备份和恢复数据？
A: 当前版本暂未实现。建议未来添加：
- `exportData()` 导出IndexedDB所有数据为JSON
- `importData()` 从JSON恢复数据
- 增量同步机制

### Q: sortOrder迁移为什么必要？
A: 旧版本使用层级内排序，新版本改为时间段内排序，提供更直观的用户体验和更好的扩展性（支持未来的拖拽重排序）。

### Q: 活动日志如何清理？
A: 当前版本无自动清理机制。建议实现：
- 按时间范围清理旧日志
- 限制日志总数上限  
- 提供用户手动清理选项

## 相关文件清单

```
src/services/
├── DataService.ts          # 业务逻辑层（429行）
│   ├── 任务CRUD操作
│   ├── 层级管理逻辑
│   ├── 时间段管理
│   ├── 活动日志记录
│   └── Curation操作（占位符）
│
└── IndexedDBService.ts     # 数据访问层（508行）
    ├── IndexedDB封装
    ├── 对象存储管理
    ├── 索引查询优化
    ├── 事务处理
    └── 数据迁移支持

关联工具文件:
├── src/utils/dataMigration.ts      # 时间字段迁移
├── src/utils/sortOrderMigration.ts # 排序系统迁移
└── src/utils/timeSegmentUtils.ts   # 时间段工具函数
```

### 代码统计
- **总行数**: 937行
- **TypeScript**: 100%类型安全
- **事务操作**: 完整支持
- **错误处理**: 基础覆盖

## 变更记录 (Changelog)

### 2025-08-28 - 当前版本
- ✅ 完整的任务CRUD操作
- ✅ 层级任务管理稳定运行
- ✅ sortOrder时间段排序系统已迁移
- ✅ 活动日志自动记录
- ✅ 数据库自动升级机制
- ✅ 时间字段迁移完成

### 已知限制
- 🔄 Curation系统功能为占位符实现
- 🔄 数据导出/导入功能缺失
- 🔄 离线同步机制未实现
- 🔄 大数据量查询性能待优化
- 🔄 错误恢复机制需要完善

### 未来规划
- 完善Curation系统的数据存储
- 实现数据备份和恢复功能
- 添加数据同步和冲突解决
- 优化大数据量场景的查询性能
- 完善错误边界和恢复机制

---

*最后更新: 2025年08月28日 22:28:32*