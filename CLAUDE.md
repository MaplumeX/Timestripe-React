# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

timestripe-react 是一个开源的时间和目标管理工具，灵感来源于 Timestripe，使用 React + TypeScript + Vite 构建，采用 IndexedDB 本地存储和 Supabase 云同步。

## 开发命令

### 启动和构建
- `npm run dev` - 启动开发服务器（端口 3000，自动打开浏览器）
- `npm run build` - 类型检查 + 生产构建（输出到 dist/）
- `npm run preview` - 预览生产构建
- `npm run lint` - 运行 ESLint 检查

### TypeScript 检查
- `npx tsc --noEmit` - 仅进行类型检查，不生成文件
- `npx tsc --noEmit src/components/progress/` - 检查特定目录

## 核心架构

### 1. 数据流架构（单向数据流）

```
IndexedDBService → DataService → DataContext → Components
                                     ↓
                              SyncOutboxService → SupabaseSyncService → Supabase
```

**关键原则：**
- **唯一数据源：** 所有数据操作必须通过 `DataContext` 提供的方法
- **禁止直接访问：** 组件禁止直接调用 `DataService` 或 `IndexedDBService`
- **状态自动同步：** `DataContext` 自动刷新 `goals` 数组，组件无需手动更新状态
- **同步优先失败：** 本地操作成功后，同步失败不回滚（离线优先设计）

### 2. Context Provider 层级结构

```tsx
NotificationProvider
  └─ SettingsProvider
      └─ AuthProvider
          └─ SyncProvider
              └─ DataProvider
                  └─ App Components
```

**依赖关系：**
- `SyncProvider` 依赖 `AuthProvider`（检查用户登录状态）和 `SettingsProvider`（读取同步开关）
- `DataProvider` 独立于同步逻辑，可离线工作

### 3. 时间维度系统（Horizons）

项目使用"递增时间字段"设计管理不同时间精度的目标：

```typescript
interface BaseGoal {
  plannedYear: number          // 必选：所有目标都有年份
  plannedMonth?: number        // 可选：月级目标 (1-12)
  plannedWeek?: number         // 可选：周级目标（年内第几周）
  plannedDay?: Date           // 可选：日级目标
}
```

**Horizons 视图：**
- `days` - 周内日视图
- `weeks` - 月内周视图
- `months` - 年内月视图
- `years` - 多年视图

### 4. 目标层级系统

```typescript
interface Goal {
  parentId?: string      // 父目标ID
  childrenIds: string[]  // 子目标ID数组
  level: number         // 0=根目标, 1=一级子目标...
  customOrder?: number  // 用户拖拽后的自定义排序
}
```

**层级管理方法（DataContext 提供）：**
- `createSubGoal(parentId, goalData)` - 创建子目标
- `getChildGoals(parentId)` - 获取子目标列表
- `moveGoalToParent(goalId, newParentId?)` - 移动目标到新父级

### 5. 工作空间（Workspace）系统

- 每个目标都属于一个工作空间（`workspaceId: number`）
- 当前活跃工作空间存储在 `localStorage` 和 `DataContext.activeWorkspaceId`
- 工作空间切换会自动过滤显示的目标和活动日志

### 6. 同步机制（Sync Outbox Pattern）

**离线优先设计：**
1. 本地操作立即写入 IndexedDB
2. 同时写入 `sync_outbox` 队列（操作类型：`upsert` / `delete`）
3. 有网络时，`SupabaseSyncService` 批量推送队列
4. 推送成功后清除队列，失败则保留重试

**同步状态：**
- `idle` - 空闲
- `syncing` - 同步中
- `error` - 同步失败
- `offline` - 离线

## 关键组件结构

### Layout Components
- `PrimaryIconBar` - 左侧主导航栏（Horizons / Calendar / Progress / Workspace / Insights）
- `SecondarySidebar` - 二级侧边栏（视图切换、收藏目标）
- `MainContent` - 主内容区（根据 activeModule 和 activeView 渲染不同视图）
- `RightAmbientBar` - 右侧环境栏（时间导航、设置入口）

### View Components
- `src/components/horizons/` - Horizons 视图的 Day/Week/Month/Year 列组件
- `src/components/calendar/` - Calendar 日历视图
- `src/components/progress/` - Progress 进度视图
- `src/components/insights/` - Insights 数据洞察视图
- `src/components/workspace/` - Workspace 工作空间视图

### Goal Components
- `GoalCard` - 目标卡片（支持展开/折叠子目标）
- `GoalEditModal` - 目标编辑模态框
- `GoalMoreOptionsMenu` - 目标更多操作菜单

## 工具函数组织

### Date & Time Utils
- `dateUtils.ts` - 日期计算工具（获取周、月、年范围）
- `dateKey.ts` - 日期键生成（`toDateKey(date)` → `'YYYY-MM-DD'`）
- `goalTimeUtils.ts` - 目标时间字段生成（`createGoalTimeFields(date, horizon)`）
- `timeSegmentUtils.ts` - 时间段计算（周、月、年的起止日期）
- `timeNavigationUtils.ts` - 时间导航逻辑（前进/后退一天/周/月/年）

### Goal Utils
- `goalSorting.ts` - 目标排序逻辑（支持时间、字母、完成状态排序）
- `goalFilters.ts` - 目标过滤逻辑
- `crossColumnDrag.ts` - 跨列拖拽处理
- `calendarDataUtils.ts` - Calendar 视图数据转换

### Hooks
- `src/hooks/goal/` - 目标相关 hooks（状态管理、层级管理、缓存、操作）
- `src/hooks/useSortHandling.ts` - 排序处理 hook
- `src/hooks/useCalendarData.ts` - Calendar 数据 hook
- `src/hooks/useInsightData.ts` - Insights 数据 hook

## 开发注意事项

### 状态管理原则
- **禁止组件内部维护目标状态副本：** 始终从 `DataContext.goals` 读取最新数据
- **禁止直接修改 goals 数组：** 使用 `DataContext` 提供的 `updateGoal`、`deleteGoal` 等方法
- **目标编辑模态框：** 通过 `selectedGoalId` 从 `goals` 数组实时查找，避免状态不同步

### 时间字段处理
- **创建目标时：** 使用 `createGoalTimeFields(defaultDate, horizon)` 自动生成时间字段
- **日期转换：** IndexedDB 存储的 Date 对象需要在读取时转换（见 `IndexedDBService._dateToISOStrings`）
- **周计算：** 使用 `dateUtils.getWeekOfYear(date)` 获取年内周数（符合 ISO 8601）

### 拖拽排序
- **本地排序：** 拖拽后立即更新 `customOrder` 字段
- **跨列拖拽：** 同时更新 `customOrder` 和时间字段（`plannedDay`/`plannedWeek` 等）
- **层级拖拽：** 使用 `moveGoalToParent` 方法，自动处理 `parentId` 和 `level` 更新

### 同步冲突处理
- **乐观 UI 更新：** 本地操作立即生效，同步失败时显示错误通知
- **时间戳比较：** Supabase 同步时使用 `updatedAt` 判断最新版本
- **冲突策略：** 当前采用"本地优先"策略（本地修改覆盖服务器）

### 性能优化
- **虚拟化长列表：** 目标列表超过 50 项时考虑使用虚拟滚动
- **Memoization：** 使用 `useMemo` 缓存排序和过滤后的目标列表
- **批量更新：** 使用 `useOptimizedUpdates` hook 减少重渲染

## 样式系统

- 使用 Sass/SCSS（入口：`src/styles/index.scss`）
- CSS Modules 命名规范：`ComponentName.module.scss`
- 主题系统：通过 `data-theme` 属性切换（light / dark）
- 主题切换逻辑在 `App.tsx:50-60`，避免闪烁

## 数据库 Schema

### IndexedDB Stores
- `goals` - 目标存储（索引：`createdAt`, `completed`, `parentId`, `level`, `workspaceId`）
- `activityLogs` - 活动日志（索引：`timestamp`, `type`, `entityType`, `workspaceId`）
- `workspaces` - 工作空间（索引：`createdAt`）
- `sync_outbox` - 同步队列（索引：`updatedAt`, `entity`, `op`, `entityId`）
- `sync_state` - 同步状态（key-value 存储）

### Supabase Tables
- `goals` - 目标表（对应 IndexedDB `goals`）
- `activity_logs` - 活动日志表
- `workspaces` - 工作空间表

## 测试和调试

- 使用 React DevTools 查看 Context 状态
- IndexedDB 数据可在浏览器 DevTools → Application → IndexedDB 中查看
- 同步队列状态：`syncOutboxService.getStats()` 返回待同步数量和最后错误
- 网络模拟：DevTools → Network → Throttling 可测试离线场景

## 常见问题

### 目标更新后界面未刷新
- 检查是否直接修改了 `goals` 数组而非调用 `updateGoal`
- 确认组件使用的是 `DataContext.goals` 而非本地状态副本

### 同步失败但不显示错误
- 同步失败设计为静默失败（离线优先）
- 使用 `useSync().lastError` 获取最后错误信息

### 拖拽排序后刷新丢失
- 拖拽后需调用 `updateGoal` 持久化 `customOrder`
- 排序逻辑在 `goalSorting.ts:sortGoals()` 中，优先使用 `customOrder`

### 跨列拖拽时间字段错误
- 使用 `crossColumnDrag.ts:handleCrossColumnDrag()` 统一处理
- 确保传入正确的 `targetDate` 和 `targetHorizon`
