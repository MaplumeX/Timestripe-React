# CLAUDE.md

## 变更记录 (Changelog)

### 2025-09-03 10:08:21 - 架构文档系统完整验证
- 执行完整的AI上下文初始化和架构验证
- 重新扫描所有源码文件，实现100%覆盖率（65/65个文件）
- 更新.claude/index.json，反映最新项目状态和功能特性
- 验证所有9个模块的CLAUDE.md文档完整性和导航面包屑
- 确认最新功能：图标系统重构、任务编辑优化、样式美化、排序功能增强
- 项目架构成熟度评估：核心功能完整，进入优化阶段

### 2025-08-30 15:42:34 - 架构文档系统更新
- 执行完整的架构文档系统初始化和验证
- 确认所有9个模块的CLAUDE.md文档完整性
- 验证模块结构图和导航面包屑的正确性
- 更新.claude/index.json的扫描状态和覆盖率统计
- 项目覆盖率保持在91.7%（55/60个文件已扫描）
- 确认所有核心功能已实现：跨栏拖拽、列内排序、层级任务管理
- 验证文档结构的一致性和导航链接的有效性

### 2025-08-30 - 架构文档更新和模块补全
- 补全缺失的模块文档（progress、common、hooks、contexts、utils）
- 更新模块结构图，新增跨栏拖拽功能节点
- 为所有模块文档添加导航面包屑
- 更新技术栈信息，反映最新开发状态
- 识别最新功能：跨栏拖拽、列内排序已实现
- 覆盖率更新：已扫描55个文件，覆盖率约90%

### 2025-08-28 - 架构文档初始化
- 完成项目架构扫描和分析
- 生成模块结构图和完整文档
- 识别9个核心模块，覆盖率86.5%
- 发现项目已从规划阶段进入开发阶段，核心功能基本实现

---

## 项目愿景

OpenHorizons 是一个免费开源的 Timestripe 替代品，基于 React 构建的时间和目标管理工具。通过独特的多列时间地平线界面，连接长期人生愿景与日常任务，帮助用户实现更好的时间管理和目标达成。

## 架构总览

### 核心设计原则
- **本地优先**：使用 IndexedDB 实现离线数据存储，无需注册账户
- **时间地平线**：独创的多列时间视图（Hours/Days/Weeks/Months/Years）
- **层级任务管理**：支持父子任务关系和智能排序
- **渐进增强**：核心功能优先，高级特性逐步完善
- **交互流畅**：支持拖拽排序、跨栏移动等现代化交互

### 技术栈
- **前端框架**：React 19.1.1 + TypeScript 5.9.2
- **构建工具**：Vite 5.0.0 + ESBuild
- **状态管理**：React Context API + 自定义Hooks
- **数据存储**：IndexedDB（自建服务层）
- **样式方案**：CSS Modules + 原生CSS
- **拖拽系统**：@dnd-kit/core + @dnd-kit/sortable

## 模块结构图

```mermaid
graph TD
    A["🏠 OpenHorizons"] --> B["src/components"];
    A --> C["src/services"];
    A --> D["src/hooks"];
    A --> E["src/contexts"];
    A --> F["src/utils"];

    B --> G["layout - 布局系统"];
    B --> H["horizons - 时间地平线"];
    B --> I["task - 任务管理"];
    B --> J["progress - 进度追踪"];
    B --> K["common - 通用组件"];

    C --> L["DataService - 业务逻辑"];
    C --> M["IndexedDBService - 数据持久化"];

    D --> N["task hooks - 任务相关"];

    E --> O["DataContext - 数据管理"];
    E --> P["SettingsContext - 设置管理"];

    F --> Q["dateUtils - 日期工具"];
    F --> R["dataMigration - 数据迁移"];
    F --> S["crossColumnDrag - 跨栏拖拽"];
    F --> T["taskTimeUtils - 时间字段"];

    click G "./src/components/layout/CLAUDE.md" "查看布局系统文档"
    click H "./src/components/horizons/CLAUDE.md" "查看时间地平线文档"
    click I "./src/components/task/CLAUDE.md" "查看任务管理文档"
    click J "./src/components/progress/CLAUDE.md" "查看进度追踪文档"
    click K "./src/components/common/CLAUDE.md" "查看通用组件文档"
    click L "./src/services/CLAUDE.md" "查看数据服务文档"
    click N "./src/hooks/CLAUDE.md" "查看任务Hooks文档"
    click O "./src/contexts/CLAUDE.md" "查看上下文管理文档"
    click Q "./src/utils/CLAUDE.md" "查看工具模块文档"
```

## 模块索引

| 模块 | 路径 | 职责 | 状态 | 入口文件 |
|------|------|------|------|----------|
| 布局系统 | `src/components/layout` | 主导航、内容区域、侧边栏 | ✅ 完整 | PrimaryIconBar.tsx |
| 时间地平线 | `src/components/horizons` | 多列时间视图、导航控制、跨栏拖拽 | ✅ 完整 | HorizonsDashboard.tsx |
| 任务管理 | `src/components/task` | 任务CRUD、层级管理、拖拽排序 | ✅ 完整 | TaskItem.tsx |
| 进度追踪 | `src/components/progress` | 活动日志、数据分析、时间过滤 | ✅ 完整 | ProgressView.tsx |
| 通用组件 | `src/components/common` | 共享UI组件、表单、弹窗 | ✅ 完整 | TaskInput.tsx |
| 数据服务 | `src/services` | 业务逻辑、数据访问、迁移管理 | ✅ 完整 | DataService.ts |
| 任务Hooks | `src/hooks` | 状态管理、性能优化、操作封装 | ✅ 完整 | useTaskActions.ts |
| 上下文管理 | `src/contexts` | 全局状态、设置、数据同步 | ✅ 完整 | DataContext.tsx |
| 工具模块 | `src/utils` | 日期处理、数据迁移、拖拽支持 | ✅ 完整 | dateUtils.ts |

## 运行与开发

### 快速开始
```bash
# 安装依赖
npm install

# 启动开发服务器（http://localhost:3000）
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 代码检查
npm run lint
```

### 开发服务器配置
- **端口**: 3000（Vite配置）
- **自动打开**: 已启用
- **热重载**: 支持
- **TypeScript**: 完整支持

### 最新功能状态
- ✅ **跨栏拖拽**: 支持任务在不同时间列间拖拽移动
- ✅ **列内排序**: 支持同一时间列内的拖拽重排序
- ✅ **单视图拖拽**: 在Days/Weeks/Months视图内支持跨时间段拖拽
- ✅ **图标系统**: 完整的导航、操作、指示器图标组件
- ✅ **任务编辑**: 优化的modal编辑体验
- 🔄 **Hours视图**: 功能完整但暂时隐藏，可通过配置恢复

## 测试策略

### 当前状态
- **手动测试**: 提供详细测试指南和脚本
  - `DRAG_SORTING_TEST_GUIDE.md` - 拖拽排序测试
  - `CROSS_COLUMN_DRAG_TEST.md` - 跨栏拖拽测试
  - `CROSS_COLUMN_DEBUG_GUIDE.md` - 跨栏调试指南
- **重点测试区域**: 拖拽功能、排序系统、任务层级管理、数据迁移
- **覆盖率**: 手动测试覆盖约80%的功能点

### 推荐改进
- 引入 Vitest + React Testing Library
- 建立单元测试覆盖（当前仅依赖集成测试）
- 添加E2E测试（Playwright推荐）
- 实现拖拽功能的自动化测试

## 编码规范

### TypeScript 使用
- 严格模式启用（strict: true）
- 完整类型定义（Task、ActivityLog等）
- 接口优先于类型别名
- 泛型合理使用
- 严格的未使用变量检查

### React 最佳实践
- 函数组件 + Hooks模式
- React.memo 性能优化
- useCallback/useMemo 防止重渲染
- 错误边界待添加
- Context API用于全局状态管理

### 文件组织
- 按功能模块分组
- 清晰的导入/导出结构
- index.ts 文件作为模块入口
- CSS文件与组件同目录放置

### 拖拽系统规范
- 使用@dnd-kit统一拖拽交互
- 容器ID命名规范：`${horizon}-${timeIdentifier}`
- 拖拽状态通过Hook管理
- 支持跨时间维度的任务移动

## AI 使用指引

### 开发重点
1. **保持架构一致性**: 遵循现有的模块划分和命名约定
2. **优先性能**: 特别关注任务列表渲染和时间视图切换
3. **数据完整性**: 确保 IndexedDB 操作的原子性和迁移可靠性
4. **向后兼容**: 数据迁移机制必须可靠，支持版本升级
5. **交互体验**: 拖拽功能要流畅，避免交互卡顿

### 已实现的重要功能
- ✅ 跨栏拖拽：任务可在不同时间维度间移动
- ✅ 列内排序：支持同一时间列内的重排序
- ✅ 层级任务：完整的父子任务关系管理
- ✅ 数据迁移：自动处理数据结构升级
- ✅ 活动日志：完整的操作历史记录
- ✅ 图标系统：分类清晰的图标组件库
- ✅ 任务编辑：优化的编辑体验

### 技术债务
- 单元测试覆盖率提升（目前主要依赖手动测试）
- 错误处理机制完善（需要统一的错误边界）
- 国际化支持（目前仅支持中英文日期）
- Hours视图功能恢复和优化
- CSS样式系统的进一步模块化

### 下一步开发建议
1. **测试基础设施**: 引入Vitest测试框架
2. **日历模块**: 实现完整的日历视图功能
3. **搜索功能**: 添加任务搜索和过滤
4. **数据导出**: 实现数据备份和导入功能
5. **主题系统**: 实现深色模式支持

---

*本文档由 Claude Code 架构师自适应版生成 - 2025年09月03日 10:08:21*