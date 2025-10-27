# Project Context

## Purpose
- 开源的时间与目标管理应用（Timestripe 风格的多视图：Horizons/Calendar/Progress/Workspace/Insights），支持离线优先、本地持久化、可选云同步与多工作空间分隔。
- 目标：提供流畅的分层目标管理、跨时间维度规划与复盘；在无网络时可用，有网络时增量同步；保持实现简洁、可维护、可扩展。

## Tech Stack
- 前端与构建
  - TypeScript 5.9、React 19、Vite 5（开发端口 3000，自动打开浏览器）见 `vite.config.ts:1`、`vite.config.ts:4`。
  - 样式：SCSS + CSS 变量主题（浅色/深色，系统跟随）见 `src/styles/themes.scss:1`、`src/components/common/ThemeToggle.tsx:1`。
  - 组件交互：`@dnd-kit/*` 用于拖拽与排序。
- 本地持久化与同步
  - IndexedDB 本地存储（`TimestripeDB`，多个 object store）见 `src/services/IndexedDBService.ts:1`。
  - 可选 Supabase 云同步（Postgres + Auth + RLS + Realtime）见 `src/services/SupabaseClient.ts:1`、`src/services/SupabaseSyncService.ts:1`、`docs/cloud-sync.md:1`。
- 项目脚本与质量
  - 脚本：`npm run dev|build|preview|lint` 见 `package.json:1`。
  - Lint：ESLint（零警告策略）见 `AGENTS.md:17` 与 `package.json:10`。

## Project Conventions

### Code Style
- 语言与风格：TypeScript + React 19；缩进 2 空格；单引号；尽量无多余分号；导入顺序一致。
- 命名：组件/类型 `PascalCase`，变量/函数 `camelCase`，常量 `SCREAMING_SNAKE_CASE`，Hook `useXxx`。见 `AGENTS.md:21`。
- 结构：UI 放 `src/components/...`；跨域纯函数放 `src/utils/...`；副作用/数据访问放 `src/services/...`；全局状态放 `src/contexts/...`；样式在 `src/styles/`。见 `AGENTS.md:7`。

### Architecture Patterns
- UI 组成
  - 视图模块：`horizons`（天/周/月/年列视图）、`calendar`（日期容器）、`progress`（活动时间线）、`workspace`、`insights`（热力与统计）。入口 `src/App.tsx:1`、`src/main.tsx:1`。
  - 拖拽排序：`@dnd-kit/core` + `@dnd-kit/sortable`，按容器与项实现排序与跨列拖拽，相关工具见 `src/utils/crossColumnDrag.ts`、`src/utils/singleViewCrossColumnDrag.ts`。
- 状态与上下文
  - `DataContext`：聚合领域数据与写操作（创建/更新/删除/层级/收藏/活动日志/工作空间）见 `src/contexts/DataContext.tsx:1` 与 `src/services/DataService.ts:1`。
  - `SettingsContext`：主题、时间显示模式、列/视图/容器排序状态与全局筛选，见 `src/contexts/SettingsContext.tsx:1`。
  - `NotificationContext`：统一通知提示，见 `src/contexts/NotificationContext.tsx:1`。
  - `AuthContext`：Supabase 客户端会话与登录方式（密码、OTP、OAuth），见 `src/contexts/AuthContext.tsx:1`。
  - `SyncContext`：同步状态机与触发点（online/visibility/interval/realtime），见 `src/contexts/SyncContext.tsx:1`。
- 数据访问与同步
  - IndexedDB：统一由 `IndexedDBService` 管理，表包含 `goals`/`workspaces`/`activityLogs`/`sync_outbox`/`sync_state` 等，见 `src/services/IndexedDBService.ts:1`。
  - 领域服务：`DataService` 负责编排领域操作与日志记录，并入队出站（Outbox）以支持异步云同步，见 `src/services/DataService.ts:1`。
  - 同步编排：`SyncOutboxService`（出站）、`SyncStateService`（游标）、`SupabaseSyncService`（push/pull/LWW/删除优先/批处理），见 `src/services/SyncOutboxService.ts:1`、`src/services/SyncStateService.ts:1`、`src/services/SupabaseSyncService.ts:1`。
- 样式与主题
  - 运行时主题使用 CSS 变量，浅/深两套变量，组件轻依赖主题 token；编译期尺寸/圆角/断点变量在 `src/styles/_variables.scss:1`。

### Testing Strategy
- 现状：未集成测试框架（参照 `AGENTS.md:25`）。
- 推荐：Vitest + React Testing Library。
- 覆盖优先级：
  - 纯函数工具（如时间/排序/拖拽检测）见 `src/utils/*.ts`。
  - 关键 Hook 的边界条件与状态迁移（排序/过滤/同步触发）。
  - 同步编排的单元与集成：Outbox 入队/出队、删除优先与 LWW 合并、离线修改上线后自动同步。

### Git Workflow
- 提交规范：Conventional Commits（`feat|fix|chore|style|refactor|docs|test: 描述`），见 `AGENTS.md:31`。
- PR 要求：最小变更、单一职责；关联 Issue；UI 变更附截图/录屏；需通过 `npm run lint`；提供影响范围与回滚方案，见 `AGENTS.md:33`。

## Domain Context
- 核心实体
  - Goal：支持层级（父子、多级 `level`）、自定义排序、背景色、收藏标记，按时间上下文归档（年/月/周/日），见 `src/types/index.ts:9`。
  - Workspace：整型 ID，默认工作空间 id=0，其余自增；用于隔离数据与统计，见 `src/types/index.ts:52`、`docs/supabase-schema.sql:8`。
  - ActivityLog：追加式活动日志（创建/完成/删除/更新），用于 Progress/Insights，见 `src/types/index.ts:31`。
- 时间与视图
  - Horizons：Days/Weeks/Months/Years 视图与 Dashboard，映射常量见 `src/constants/viewConstants.ts:1`。
  - Calendar：日期/周容器、固定月/年面板；容器排序与跨列拖拽工具在 `src/utils/*.ts`。
- 同步语义
  - 离线优先：IndexedDB 为真源；Outbox 入队，在线后 push；服务端触发器产出 `sync_changes`，客户端按 `server_version` 拉取并 LWW 合并（删除优先），见 `docs/cloud-sync.md:1` 与 `src/services/SupabaseSyncService.ts:1`。

## Important Constraints
- 工程与质量
  - ESLint 零警告；变更最小化、单一职责；避免提交 `dist/`；敏感信息置于 `.env`，见 `AGENTS.md:39`。
  - Vite 配置保持最小化（避免生产耦合），见 `vite.config.ts:1`。
- 运行与环境
  - 无 Supabase 也可运行（同步自动禁用）；启用同步需配置：
    - `VITE_SYNC_ENABLED=true`
    - `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`
    - 可选 `VITE_SYNC_INTERVAL`（后台周期同步毫秒数），见 `src/contexts/SyncContext.tsx:1`。
  - 浏览器环境需支持 IndexedDB 与 `crypto.randomUUID()`。
- 同步约束
  - 删除优先；最终一致（记录级 LWW）；活动日志追加式同步（无删除）。
  - Realtime 可选（订阅 `public.sync_changes` 后触发增量拉取），见 `src/contexts/SyncContext.tsx:1`。

## External Dependencies
- Supabase 平台：Postgres、Auth、Row Level Security、Realtime；SQL 结构与触发器见 `docs/supabase-schema.sql:1`。
- DnD：`@dnd-kit/core`、`@dnd-kit/sortable`、`@dnd-kit/utilities`。
- 样式与字体：SCSS；Google Fonts Inter（见 `index.html:7`）。
- 部署：Vercel CLI 可选（`devDependencies` 中包含 `vercel`）。
