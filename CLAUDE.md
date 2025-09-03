# Timestripe React - AI开发指南

## 变更记录 (Changelog)
- **2025-09-03 16:38:34** - 初始化项目架构文档生成

## 项目愿景

Timestripe React（OpenHorizons）是一个基于React的现代时间管理应用，采用创新的"时间地平线"概念，帮助用户在不同时间尺度上规划和管理任务。项目核心理念是通过分层时间管理（小时/天/周/月/年），让用户能够同时关注短期执行与长期目标，实现时间管理的全景化视图。

## 架构总览

### 技术栈
- **前端框架**: React 19.1.1 + TypeScript 5.9.2
- **构建工具**: Vite 5.0.0
- **状态管理**: Context API (DataContext, SettingsContext)
- **数据存储**: IndexedDB (客户端本地存储)
- **拖拽交互**: @dnd-kit/core (支持跨时间尺度任务移动)
- **开发工具**: ESLint, TypeScript严格模式

### 核心设计概念
1. **时间地平线 (Time Horizons)**: 将时间分为5个尺度层级
   - Hours: 小时级精细管理
   - Days: 日常任务规划
   - Weeks: 周度目标追踪
   - Months: 月度项目管理
   - Years: 年度愿景规划

2. **层级任务管理**: 支持任务与子任务的无限嵌套
3. **跨时间维度拖拽**: 任务可在不同时间尺度间自由移动
4. **活动日志追踪**: 完整的任务操作历史记录

## 模块结构图

```mermaid
graph TD
    A["(根) Timestripe React"] --> B["src"];
    B --> C["components"];
    B --> D["contexts"];
    B --> E["services"];
    B --> F["hooks"];
    B --> G["utils"];
    B --> H["types"];
    
    C --> I["layout"];
    C --> J["horizons"];
    C --> K["progress"];
    C --> L["common"];
    C --> M["icons"];
    C --> N["task"];
    
    D --> O["DataContext"];
    D --> P["SettingsContext"];
    
    E --> Q["DataService"];
    E --> R["IndexedDBService"];
    
    F --> S["task hooks"];
    F --> T["ui hooks"];
    
    G --> U["time utils"];
    G --> V["sorting utils"];
    G --> W["drag utils"];

    click C "./src/components/CLAUDE.md" "查看组件模块文档"
    click D "./src/contexts/CLAUDE.md" "查看上下文模块文档"
    click E "./src/services/CLAUDE.md" "查看服务模块文档"
    click F "./src/hooks/CLAUDE.md" "查看钩子模块文档"
    click G "./src/utils/CLAUDE.md" "查看工具模块文档"
```

## 模块索引

| 模块路径 | 职责描述 | 关键文件 |
|---------|----------|----------|
| [src/components](./src/components/) | React组件库 | 布局、时间视图、任务组件、图标系统 |
| [src/contexts](./src/contexts/) | 全局状态管理 | DataContext、SettingsContext |
| [src/services](./src/services/) | 数据服务层 | DataService、IndexedDBService |
| [src/hooks](./src/hooks/) | 自定义钩子 | 任务操作、拖拽处理、状态管理 |
| [src/utils](./src/utils/) | 工具函数库 | 时间计算、排序、拖拽、数据迁移 |
| [src/types](./src/types/) | TypeScript类型定义 | 任务模型、界面状态、日志类型 |

## 运行与开发

### 开发环境启动
```bash
npm run dev        # 启动开发服务器 (localhost:3000)
npm run build      # 构建生产版本
npm run preview    # 预览生产构建
npm run lint       # 代码风格检查
```

### 项目结构
```
src/
├── components/     # React组件
│   ├── layout/     # 布局组件 (PrimaryIconBar, MainContent等)
│   ├── horizons/   # 时间地平线视图组件
│   ├── progress/   # 进度追踪组件
│   ├── common/     # 通用组件 (模态框、输入框等)
│   ├── icons/      # SVG图标组件
│   └── task/       # 任务相关组件
├── contexts/       # React Context状态管理
├── services/       # 数据服务与API层
├── hooks/          # 自定义React Hooks
├── utils/          # 纯函数工具库
├── types/          # TypeScript类型定义
└── styles/         # 全局样式
```

## 测试策略

**当前状态**: 项目尚未建立完善的测试体系

**建议测试框架**:
- 单元测试: Vitest (与Vite生态整合)
- 组件测试: @testing-library/react
- E2E测试: Playwright 或 Cypress

**优先测试范围**:
1. 核心业务逻辑: DataService, 时间计算utils
2. 复杂交互组件: 拖拽功能, 任务层级管理
3. 数据迁移逻辑: dataMigration utils

## 编码规范

### 代码组织原则
- **组件**: 使用函数式组件 + React Hooks
- **状态管理**: Context API，避免过度props drilling
- **类型安全**: 严格TypeScript，禁用any类型
- **文件命名**: PascalCase用于组件，camelCase用于工具函数
- **导入顺序**: React → 第三方库 → 本地模块

### 命名约定
- 组件: `PascalCase` (如: `TaskItem`, `HorizonsDashboard`)
- Hooks: `use` + `PascalCase` (如: `useTaskActions`, `useOptimizedData`)
- 工具函数: `camelCase` (如: `sortTasksByField`, `generateTimeSegmentKey`)
- 类型定义: `PascalCase` + Interface (如: `Task`, `ActivityLog`)

### 性能优化指导
- 使用 `useMemo` 缓存计算密集型操作
- 使用 `useCallback` 避免不必要的组件重渲染
- 合理使用 `React.memo` 包装纯组件
- IndexedDB操作采用批量处理模式

## AI使用指引

### 开发助手提示
- **添加功能**: 优先考虑时间地平线概念的一致性
- **重构代码**: 保持组件职责单一，避免God Component
- **性能优化**: 关注大量任务场景下的渲染性能
- **用户体验**: 拖拽操作需提供清晰的视觉反馈

### 常见开发场景
1. **新增时间视图**: 继承现有Column组件模式
2. **扩展任务属性**: 更新Task接口并处理数据迁移
3. **添加交互功能**: 使用现有拖拽hooks，避免重复实现
4. **优化查询性能**: 利用IndexedDB索引和缓存策略

### 代码审查要点
- 是否正确处理时间字段 (plannedYear, plannedMonth等)
- 任务层级操作是否维护了数据一致性
- 拖拽操作是否支持所有时间维度
- 新功能是否添加了相应的活动日志记录

---

*本文档由AI架构师自动生成，最后更新: 2025-09-03 16:38:34*