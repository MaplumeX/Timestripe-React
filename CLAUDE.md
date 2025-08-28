# CLAUDE.md

## 变更记录 (Changelog)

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

### 技术栈
- **前端框架**：React 19.1.1 + TypeScript 5.9.2
- **构建工具**：Vite 5.0.0 + ESBuild
- **状态管理**：React Context API
- **数据存储**：IndexedDB（自建服务层）
- **样式方案**：CSS Modules + 原生CSS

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
    F --> S["sortOrderMigration - 排序迁移"];

    click G "./src/components/layout/CLAUDE.md" "查看布局系统文档"
    click H "./src/components/horizons/CLAUDE.md" "查看时间地平线文档"
    click I "./src/components/task/CLAUDE.md" "查看任务管理文档"
    click J "./src/components/progress/CLAUDE.md" "查看进度追踪文档"
    click L "./src/services/CLAUDE.md" "查看数据服务文档"
```

## 模块索引

| 模块 | 路径 | 职责 | 状态 | 入口文件 |
|------|------|------|------|----------|
| 布局系统 | `src/components/layout` | 主导航、内容区域、侧边栏 | ✅ 完整 | PrimaryIconBar.tsx |
| 时间地平线 | `src/components/horizons` | 多列时间视图、导航控制 | ✅ 完整 | HorizonsDashboard.tsx |
| 任务管理 | `src/components/task` | 任务CRUD、层级管理 | ✅ 完整 | TaskItem.tsx |
| 进度追踪 | `src/components/progress` | 活动日志、数据分析 | ✅ 完整 | ProgressView.tsx |
| 通用组件 | `src/components/common` | 共享UI组件 | ✅ 完整 | TaskInput.tsx |
| 数据服务 | `src/services` | 业务逻辑、数据访问 | ✅ 完整 | DataService.ts |
| 任务Hooks | `src/hooks/task` | 状态管理、性能优化 | ✅ 完整 | useTaskActions.ts |
| 上下文管理 | `src/contexts` | 全局状态、设置 | ✅ 完整 | DataContext.tsx |
| 工具模块 | `src/utils` | 日期处理、数据迁移 | ✅ 完整 | dateUtils.ts |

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
```

### 开发服务器配置
- **端口**: 3000（Vite配置）
- **自动打开**: 已启用
- **热重载**: 支持
- **TypeScript**: 完整支持

## 测试策略

### 当前状态
- **手动测试**: 提供5个测试脚本和详细测试指南
- **重点测试区域**: sortOrder排序系统、任务层级管理、数据迁移
- **测试文档**: `SORTORDER_TEST_GUIDE.md`

### 推荐改进
- 引入 Vitest + React Testing Library
- 建立单元测试覆盖（当前仅5%）
- 添加E2E测试（Playwright推荐）

## 编码规范

### TypeScript 使用
- 严格模式启用
- 完整类型定义（Task、ActivityLog等）
- 接口优先于类型别名
- 泛型合理使用

### React 最佳实践
- 函数组件 + Hooks
- React.memo 性能优化
- useCallback/useMemo 防止重渲染
- 错误边界待添加

### 文件组织
- 按功能模块分组
- 清晰的导入/导出结构
- index.ts 文件作为模块入口

## AI 使用指引

### 开发重点
1. **保持架构一致性**: 遵循现有的模块划分和命名约定
2. **优先性能**: 特别关注任务列表渲染和时间视图切换
3. **数据完整性**: 确保 IndexedDB 操作的原子性
4. **向后兼容**: 数据迁移机制必须可靠

### 待实现功能
- 日历模块（目前为占位符）
- 拖拽排序功能
- Curation系统完整实现
- Hours视图功能恢复

### 技术债务
- 单元测试覆盖率提升
- CSS样式模块化
- 错误处理机制完善
- 国际化支持

---

*本文档由 Claude Code 架构师自适应版生成 - 2025年08月28日 22:28:32*