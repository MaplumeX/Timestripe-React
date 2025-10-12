# 云同步设计方案（Supabase 版）

面向经验丰富开发者的工程化设计，遵循 SOLID、KISS、DRY、YAGNI 原则：采用 Supabase（Postgres + Auth + RLS + Realtime）作为后端，最小增量打通离线优先的双向同步。

## 1. 目标与非目标
- 目标
  - 离线优先：IndexedDB 为本地真源，网络可用时与 Supabase 增量同步
  - 多设备一致性：最终一致，记录级 LWW + 删除优先
  - 可靠投递：客户端 Outbox + 服务端触发器产出统一的 `server_version`
  - 安全隔离：RLS 以 `auth.uid()` 隔离每个用户的数据
  - 最小侵入：保留现有 `DataService` API；Phase 1 覆盖 `Goal` 与 `Workspace`
- 非目标（Phase 1 不做）
  - 实时协作（可在 Phase 3 利用 Supabase Realtime 订阅）
  - 字段级 CRDT 合并
  - 多租户/组织层权限（先按单用户空间实现）

## 2. 架构概览
- 本地：IndexedDB（复用 `IndexedDBService`）
- 同步编排：`CloudSyncService`（新）
- 出站队列：`SyncOutboxService`（新，IndexedDB 表 `sync_outbox`）
- 同步状态：`SyncStateService`（新，IndexedDB 表 `sync_state`）
- Supabase 客户端：`SupabaseClient`（新，基于 `@supabase/supabase-js`）
- UI/上下文：`SyncContext`（新，`status/syncNow/lastSyncedAt`）

服务端（Supabase Postgres）：
- 业务表：`workspaces`、`goals`（workspaces.id 为 UUID；goals.workspace_id 为 UUID 外键）
- 事件表：`activity_logs`（追加式，服务器聚合，客户端按时间戳增量同步）
- 变更表：`sync_changes`（bigserial `server_version`、`entity/op/data` 快照）
- 触发器：在 `goals/workspaces` 的 INSERT/UPDATE/DELETE 上产出 `sync_changes` 行
- RLS：所有表按 `user_id = auth.uid()` 隔离

数据流：
1) 本地写入 → 业务表持久化 + Outbox 记录
2) Push：Outbox→Supabase（对 `goals/workspaces` 直接 upsert 或 delete）→ 触发器生成 `sync_changes`
3) Pull：按 `server_version > since` 查询 `sync_changes` → 本地合并
4) 更新 `sync_state.serverVersion` 与 UI 状态

## 3. Supabase 配置与环境变量
- `VITE_SYNC_ENABLED`：是否启用云同步
- `VITE_SUPABASE_URL`：Supabase 项目 URL
- `VITE_SUPABASE_ANON_KEY`：匿名 Key（仅客户端使用）

登录与 Realtime
- 登录策略：邮箱/密码、邮件链接（Magic Link）与 OAuth（GitHub/Google 等）均可；客户端持久化会话（`supabase.auth.onAuthStateChange`）。
- RLS：所有表 `user_id = auth.uid()`；客户端写入需包含 `user_id`。
- Realtime（可选）：在 Dashboard → Realtime 打开 `postgres_changes` 并启用 `public.sync_changes`，客户端通过 `client.channel(...).on('postgres_changes', ...)` 订阅以近实时触发拉取。

## 4. 数据库结构与触发器
- 见 `docs/supabase-schema.sql`（可在 Supabase SQL Editor 执行）
- 表：
  - `workspaces(id uuid, user_id, name, description, color, created_at, updated_at)`
  - `goals(id uuid, user_id, workspace_id uuid, title, description, completed, background_color, planned_year, planned_month, planned_week, planned_day, parent_id, level, horizon, is_pinned, custom_order, created_at, updated_at)`
  - `sync_changes(id bigserial, server_version bigserial, user_id, entity, entity_id uuid, op, data, updated_at)`
- 索引：`sync_changes(user_id, server_version)`、`goals(user_id, updated_at)`、`goals(workspace_id)`
- 触发器：`AFTER INSERT/UPDATE/DELETE ON goals/workspaces` → 写入 `sync_changes`（包含行快照 `data jsonb`）；`entity_id` 使用 text 类型同时兼容 workspace/goal

ID 策略
- Workspace ID：UUID（服务端生成）；客户端本地允许非 UUID（如 'default'），同步前迁移为 UUID。
- Goal ID：UUID（客户端生成）。
- 重命名：仅更新 name，不更改 id。
- RLS：对三表启用，策略 `USING (user_id = auth.uid())`，INSERT/UPDATE 同理

## 5. 同步协议（基于 Supabase）
- Push：
  - Upsert：`supabase.from('goals').upsert(payload, { onConflict: 'id' })`
  - Delete：`supabase.from('goals').delete().eq('id', id)`
  - `workspaces` 同理（注意用户创建默认工作空间时也要上送）
- Pull：
  - `supabase.from('sync_changes').select('*').gt('server_version', since).order('server_version', { ascending: true }).limit(N)`
  - 对 `upsert` 项，优先使用 `data` 快照；若为空再按 `entity/entity_id` 拉取最新记录
- 冲突：
  - 以服务器触发器顺序（`server_version`）为准，天然 LWW
  - 删除优先：`op='delete'` 覆盖任意历史 upsert

ActivityLog 同步（追加式）
- Push：按本地 `timestamp` 游标将新日志批量 upsert 到 `activity_logs`（冲突键 `(user_id,id)`）
- Pull：按 `timestamp` 游标增量拉取远端日志，本地 upsert（无删除场景）

## 6. 客户端模块划分与接入点
- `src/services/SupabaseClient.ts`（新）：
  - 封装 `createClient(url, anonKey)`，暴露 `client`
  - 提供 `signIn / signOut / getSession`
- `src/services/SyncOutboxService.ts`（新）：
  - IndexedDB：`enqueueUpsert/delete`、`listBatch`、`dequeue`
- `src/services/SyncStateService.ts`（新）：
  - IndexedDB：`getServerVersion/setServerVersion`
- `src/services/SupabaseSyncService.ts`（新，替代通用 ApiClient 方案）：
  - `pushBatch()`：从 outbox 读取，调用 `supabase.from(...).upsert/delete`，幂等
  - `pullSince(since)`：读取 `sync_changes`，返回增量
  - `syncOnce()`：push → pull → 更新本地与 `sync_state`
  - 重试与指数退避
- `src/contexts/SyncContext.tsx`（新）：
  - `status/lastSyncedAt/syncNow()`，注册 online/focus/interval 触发
- `DataService`（微改）：
  - 在 create/update/delete 成功后调用 `SyncOutboxService.enqueue...`（不阻塞主流程）

## 7. 客户端合并策略
- 删除优先：遇到 `delete` 事件 → 本地物理删除对应实体
- Upsert：
  - 本地不存在 → 直接插入
  - 本地存在 → 以远端 `data.updated_at`（或 `server_version` 顺序）覆盖本地
- 冲突与 Outbox：
  - 若远端已新于本地 outbox，则丢弃本地冲突项（以远端为准）

## 8. UI 与设置
- `SettingsModal` 新增：启用云同步开关、手动同步按钮
- 状态指示：`同步中/已离线/已同步/失败`，结合 `NotificationContext` 提示

## 9. 分阶段落地计划
- Phase 1：
  - 新增 `SupabaseClient / SyncOutboxService / SyncStateService / SupabaseSyncService / SyncContext` 骨架
  - `DataService` 写路径接 Outbox（Goals/Workspaces）
  - Push→Pull 最小闭环，删除优先 + LWW
  - SQL 表/触发器/RLS 就绪；手动同步按钮
- Phase 2：
  - 周期同步、online/focus 触发、指数退避与批处理
  - 错误可视化与“重试”
- Phase 3：
  - Realtime 订阅 `sync_changes`，实现近实时同步（可选）
  - ActivityLog 上送与聚合（可选）

## 10. 测试与验证
- 单元：Outbox 入队/出队、去重、合并器（删除优先/LWW）
- 集成：离线改动 → 上线后自动同步；跨设备覆盖与删除冲突

## 11. 原则落地
- KISS：记录级 LWW + 删除优先；触发器统一产出变更流水避免复杂 API
- YAGNI：先只同步 Goals/Workspaces；Realtime/CRDT 延后
- DRY：同步编排集中在 `SupabaseSyncService`；出站统一 `SyncOutboxService`
- SOLID：
  - S：模块职责单一；
  - O：新增实体时仅扩展触发器与客户端映射；
  - I：上下文仅暴露同步必要接口；
  - D：编排依赖抽象的 Supabase 客户端与本地存储接口

---

附：本地开发示例 `.env`
```
VITE_SYNC_ENABLED=true
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```
