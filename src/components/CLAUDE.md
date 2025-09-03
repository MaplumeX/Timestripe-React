[根目录](../../CLAUDE.md) > [src](../) > **components**

# Components 模块 - React组件库

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化组件模块文档

## 模块职责

Components模块是Timestripe React应用的UI组件库，提供完整的用户界面实现。采用模块化设计，按功能域划分为布局、时间管理、进度追踪、通用组件、图标系统和任务管理等子模块。

## 入口与启动

**主要入口组件**:
- `App.tsx` - 应用根组件，管理模块路由状态
- `MainContent.tsx` - 主内容区域，负责视图切换
- `layout/` - 应用布局框架组件

**组件渲染流程**:
```
App → [PrimaryIconBar, SecondarySidebar, MainContent, RightAmbientBar]
       ↓
MainContent → 根据activeModule渲染对应视图
       ↓
HorizonsDashboard/ProgressView/Calendar
```

## 对外接口

### 主要组件导出

**布局系统** (`layout/`):
- `PrimaryIconBar` - 主导航栏组件
- `SecondarySidebar` - 二级侧边栏
- `MainContent` - 主内容区
- `RightAmbientBar` - 右侧环境栏

**时间地平线** (`horizons/`):
- `HorizonsDashboard` - 时间地平线仪表板
- `[Day/Week/Month/Year]Column` - 各时间尺度列组件
- `[Hours/Days/Weeks/Months/Years]View` - 各时间维度视图

**任务管理** (`task/`):
- `TaskItem` - 任务项组件
- `TaskHierarchy` - 任务层级显示
- `TaskEditModal` - 任务编辑模态框
- `TaskColorPicker` - 任务颜色选择器

**图标系统** (`icons/`):
- 模块化SVG图标组件
- 分类: navigation, actions, indicators
- 统一的IconBase基础组件

## 关键依赖与配置

### 外部依赖
- `@dnd-kit/core` - 拖拽功能实现
- `@dnd-kit/sortable` - 排序拖拽支持
- `react` 19.1.1 - React核心库

### 内部依赖
- `contexts/` - 使用DataContext和SettingsContext
- `hooks/` - 大量使用自定义hooks
- `utils/` - 工具函数，特别是时间处理和排序
- `types/` - 组件Props和State类型定义

### 样式配置
- 每个复杂组件配置独立CSS文件
- 使用CSS类名约定，避免样式冲突
- 响应式设计考虑，但主要针对桌面端

## 数据模型

### 组件Props接口
```typescript
// 主要组件props结构
interface MainContentProps {
  activeModule: ActiveModule
  activeView: ActiveView
}

interface TaskItemProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  level?: number // 层级缩进
}

interface ColumnProps {
  referenceDate: Date
  containerId: string
  tasks: Task[]
  sortType: SortType
  onSortChange: (type: SortType, direction: SortDirection) => void
  // 导航控制
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}
```

### 组件状态管理
- 主要使用Context API获取全局状态
- 本地状态限制在UI交互状态 (展开/折叠、编辑模式等)
- 拖拽状态通过专用hooks管理

## 测试与质量

**当前状态**: 无专门的组件测试

**测试建议**:
- 优先测试复杂交互组件: `HorizonsDashboard`, `TaskHierarchy`
- 拖拽功能的集成测试
- 图标组件的快照测试
- 模态框组件的用户交互测试

**质量保证**:
- TypeScript严格模式，确保类型安全
- ESLint规则检查组件代码风格
- 组件复用性设计，避免重复实现

## 常见问题 (FAQ)

### Q: 如何添加新的时间视图组件？
A: 
1. 在 `horizons/` 目录创建新视图组件
2. 继承现有Column组件的接口设计
3. 在 `HorizonsDashboard.tsx` 中注册新视图
4. 更新 `types/index.ts` 中的 `ActiveView` 类型

### Q: 任务拖拽功能如何工作？
A: 
- 使用 `@dnd-kit` 实现拖拽
- `TaskDragOverlay` 提供拖拽预览
- `useViewDragHandling` hook处理跨时间维度拖拽逻辑
- 支持同时间尺度内排序和跨时间尺度移动

### Q: 如何自定义任务颜色？
A: 
- 使用 `TaskColorPicker` 组件
- 颜色信息存储在Task.backgroundColor字段
- 通过DataContext更新任务颜色
- CSS变量系统支持主题色彩管理

## 相关文件清单

### 布局组件 (layout/)
- `PrimaryIconBar.tsx` - 主导航栏
- `SecondarySidebar.tsx` - 二级侧边栏
- `MainContent.tsx` - 主内容区域
- `RightAmbientBar.tsx` - 右侧环境栏

### 时间地平线组件 (horizons/)
- `HorizonsDashboard.tsx` - 时间地平线仪表板
- `[Day/Week/Month/Year]Column.tsx` - 时间列组件
- `[Hours/Days/Weeks/Months/Years]View.tsx` - 时间视图
- `CurationPanel.tsx` - 管理面板

### 进度追踪 (progress/)
- `ProgressView.tsx` + `.css` - 进度视图
- `ActivityTimeline.tsx` - 活动时间线
- `DateRangeMenu.tsx` - 日期范围选择
- `FilterMenu.tsx` - 过滤菜单
- `components/` - 进度相关子组件

### 通用组件 (common/)
- `TaskInput.tsx` - 任务输入组件
- `TaskEditModal.tsx` - 任务编辑模态框
- `SettingsModal.tsx` - 设置模态框
- `ViewNavigation.tsx` - 视图导航
- `ColumnSortMenu.tsx` + `.css` - 列排序菜单
- `TaskDragOverlay.tsx` - 拖拽覆盖层
- `SortableTaskItem.tsx` - 可排序任务项

### 图标系统 (icons/)
- `index.ts` - 图标导出索引
- `IconBase.tsx` - 基础图标组件
- `navigation/` - 导航图标 (Horizons, Calendar, Progress)
- `actions/` - 操作图标 (Add, Edit, Delete, Color等)
- `indicators/` - 指示图标 (Expand, Collapse, More等)

### 任务组件 (task/)
- `index.ts` - 任务组件导出
- `TaskItem.tsx` - 单个任务显示
- `TaskHierarchy.tsx` - 任务层级管理
- `TaskInlineEdit.tsx` - 任务行内编辑
- `TaskMenu.tsx` - 任务右键菜单
- `TaskColorPicker.tsx` - 任务颜色选择

---

*本文档记录了Components模块的完整架构信息，便于AI助手理解和维护组件系统。*