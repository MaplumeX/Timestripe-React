import { getSupabaseClient } from './SupabaseClient'
import { syncStateService } from './SyncStateService'
import { dbService } from './IndexedDBService'
import { Goal, Workspace } from '../types'
import { SyncOutboxItem } from '../types/sync'
import { syncOutboxService } from './SyncOutboxService'

const toSnakeCaseGoal = (g: Goal, userId: string) => ({
  id: g.id,
  user_id: userId,
  workspace_id: g.workspaceId,
  title: g.title,
  description: g.description ?? null,
  completed: !!g.completed,
  background_color: g.backgroundColor ?? null,
  planned_year: g.plannedYear,
  planned_month: g.plannedMonth ?? null,
  planned_week: g.plannedWeek ?? null,
  // 使用本地日期（YYYY-MM-DD）避免 toISOString 导致的时区回退一天
  planned_day: g.plannedDay
    ? (() => {
        const d = new Date(g.plannedDay)
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
      })()
    : null,
  parent_id: g.parentId ?? null,
  level: g.level ?? 0,
  horizon: g.horizon,
  is_pinned: g.isPinned ?? false,
  custom_order: g.customOrder ?? null,
  created_at: g.createdAt?.toISOString?.() ?? new Date().toISOString(),
  updated_at: g.updatedAt?.toISOString?.() ?? new Date().toISOString()
})

const toSnakeCaseWorkspace = (w: Workspace, userId: string) => ({
  id: w.id,
  user_id: userId,
  name: w.name,
  description: w.description ?? null,
  color: w.color ?? null,
  created_at: w.createdAt?.toISOString?.() ?? new Date().toISOString(),
  updated_at: w.updatedAt?.toISOString?.() ?? new Date().toISOString()
})

const toCamelGoal = (row: any): Goal => ({
  id: row.id,
  title: row.title,
  description: row.description ?? undefined,
  completed: !!row.completed,
  createdAt: row.created_at ? new Date(row.created_at) : new Date(),
  updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
  backgroundColor: row.background_color ?? undefined,
  workspaceId: typeof row.workspace_id === 'number' ? row.workspace_id : Number(row.workspace_id),
  plannedYear: row.planned_year,
  plannedMonth: row.planned_month ?? undefined,
  plannedWeek: row.planned_week ?? undefined,
  plannedDay: row.planned_day ? new Date(row.planned_day) : undefined,
  parentId: row.parent_id ?? undefined,
  childrenIds: [],
  level: row.level ?? 0,
  customOrder: row.custom_order ?? undefined,
  isPinned: row.is_pinned ?? false,
  horizon: row.horizon
})

const toCamelWorkspace = (row: any): Workspace => ({
  id: typeof row.id === 'number' ? row.id : Number(row.id),
  name: row.name,
  description: row.description ?? undefined,
  color: row.color ?? undefined,
  createdAt: row.created_at ? new Date(row.created_at) : new Date(),
  updatedAt: row.updated_at ? new Date(row.updated_at) : new Date()
})

const toSnakeCaseActivity = (a: any, userId: string) => ({
  user_id: userId,
  id: String(a.id),
  type: a.type,
  entity_type: a.entityType,
  entity_id: String(a.entityId),
  title: a.title,
  description: a.description ?? null,
  timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : new Date().toISOString(),
  workspace_id: typeof a.workspaceId === 'number' ? a.workspaceId : Number(a.workspaceId),
  metadata: a.metadata ? JSON.parse(JSON.stringify(a.metadata)) : null
})

const toCamelActivity = (row: any): any => ({
  id: String(row.id),
  type: row.type,
  entityType: row.entity_type,
  entityId: String(row.entity_id),
  title: row.title,
  description: row.description ?? undefined,
  timestamp: row.timestamp ? new Date(row.timestamp) : new Date(),
  workspaceId: typeof row.workspace_id === 'number' ? row.workspace_id : Number(row.workspace_id),
  metadata: row.metadata ?? undefined
})

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error'

type SyncUpdatedDetail = {
  goals?: { upserted?: string[]; deleted?: string[] }
  workspaces?: { upserted?: number[]; deleted?: number[] }
  activities?: { pulled?: number }
}

export class SupabaseSyncService {
  private aborter: AbortController | null = null
  private async bootstrapIfNeeded(client: any, userId: string): Promise<void> {
    const done = await syncStateService.isBootstrapDone()
    if (done) return
    // 全量上送工作空间与目标，避免首次启用同步时没有 outbox 导致推送为空
    const workspaces = await dbService.getAllWorkspaces()
    if (workspaces && workspaces.length > 0) {
      const rows = workspaces.map(w => toSnakeCaseWorkspace(w, userId))
      await client.from('workspaces').upsert(rows, { onConflict: 'id' })
    }
    const goals = await dbService.getAllGoals()
    if (goals && goals.length > 0) {
      const rows = goals.map(g => toSnakeCaseGoal(g, userId))
      await client.from('goals').upsert(rows, { onConflict: 'id' })
    }
    await syncStateService.setBootstrapDone(true)
  }

  async syncOnce(): Promise<void> {
    const enabled = (import.meta as any).env?.VITE_SYNC_ENABLED
    if (!enabled) return
    const client = await getSupabaseClient()
    if (!client) return
    const {
      data: { user }
    } = await client.auth.getUser()
    if (!user?.id) return

    await dbService.init()
    // 首次全量推送（如需要）
    await this.bootstrapIfNeeded(client, user.id)

    // 汇总本次同步更改以便 UI 做增量刷新
    const summary = {
      goals: { upserted: new Set<string>(), deleted: new Set<string>() },
      workspaces: { upserted: new Set<number>(), deleted: new Set<number>() },
      activities: { pulled: 0 }
    }

    await this.pushBatch(client, user.id)
    await this.pullSince(client, user.id, summary)
    await this.pushActivityLogs(client, user.id)
    await this.pullActivityLogs(client, user.id, summary)

    // 广播增量变更（降噪：仅当有变更时派发）
    const changed =
      summary.goals.upserted.size > 0 ||
      summary.goals.deleted.size > 0 ||
      summary.workspaces.upserted.size > 0 ||
      summary.workspaces.deleted.size > 0 ||
      summary.activities.pulled > 0
    if (changed) {
      const detail: SyncUpdatedDetail = {
        goals: {
          upserted: Array.from(summary.goals.upserted),
          deleted: Array.from(summary.goals.deleted)
        },
        workspaces: {
          upserted: Array.from(summary.workspaces.upserted),
          deleted: Array.from(summary.workspaces.deleted)
        },
        activities: { pulled: summary.activities.pulled }
      }
      try { window.dispatchEvent(new CustomEvent('timestripe:sync-updated', { detail })) } catch {}
    }
  }

  async pushBatch(client: any, userId: string): Promise<void> {
    const batch = await syncOutboxService.listBatch(100)
    if (batch.length === 0) return
    const succeeded: string[] = []

    for (const item of batch) {
      try {
        await this.pushItem(client, userId, item)
        succeeded.push(item.id)
      } catch (e) {
        await syncOutboxService.markFailure(item, e)
      }
    }
    if (succeeded.length > 0) {
      await syncOutboxService.dequeue(succeeded)
    }
  }

  private async pushItem(client: any, userId: string, item: SyncOutboxItem): Promise<void> {
    if (item.entity === 'goal') {
      if (item.op === 'delete') {
        await client.from('goals').delete().eq('id', item.entityId)
        return
      }
      const row = toSnakeCaseGoal(item.payload as Goal, userId)
      await client.from('goals').upsert(row, { onConflict: 'id' })
      return
    }
    if (item.entity === 'workspace') {
      if (item.op === 'delete') {
        await client
          .from('workspaces')
          .delete()
          .eq('id', typeof item.entityId === 'number' ? item.entityId : Number(item.entityId))
        return
      }
      const row = toSnakeCaseWorkspace(item.payload as Workspace, userId)
      await client.from('workspaces').upsert(row, { onConflict: 'id' })
      return
    }
  }

  async pullSince(client: any, userId: string, summary?: {
    goals: { upserted: Set<string>; deleted: Set<string> }
    workspaces: { upserted: Set<number>; deleted: Set<number> }
  }): Promise<void> {
    const since = await syncStateService.getServerVersion()
    const { data, error } = await client
      .from('sync_changes')
      .select('*')
      .gt('server_version', since)
      .eq('user_id', userId)
      .order('server_version', { ascending: true })
      .limit(500)

    if (error) return
    if (!data || data.length === 0) return

    let maxVersion = since
    for (const change of data) {
      if (typeof change.server_version === 'number' && change.server_version > maxVersion) {
        maxVersion = change.server_version
      }
      if (change.entity === 'goal') {
        if (change.op === 'delete') {
          // 从旧父目标 childrenIds 移除（若存在）
          const existing = await dbService.getGoal(change.entity_id)
          if (existing?.parentId) {
            const parent = await dbService.getGoal(existing.parentId)
            if (parent) {
              await dbService.updateGoal(parent.id, { childrenIds: (parent.childrenIds || []).filter((id) => id !== existing.id) })
            }
          }
          await dbService.deleteGoal(change.entity_id)
          summary?.goals.deleted.add(String(change.entity_id))
        } else if (change.op === 'upsert') {
          const snapshot = change.data
          if (snapshot) {
            const next = toCamelGoal(snapshot)
            const prev = await dbService.getGoal(next.id)
            // 关键：服务端不存 childrenIds，本地为聚合字段；避免上行覆盖导致子目标“丢失”
            if (prev?.childrenIds && (!next.childrenIds || next.childrenIds.length === 0)) {
              next.childrenIds = prev.childrenIds
            }
            // 若父关系变更，修复旧父 childrenIds
            const prevParentId = prev?.parentId
            const nextParentId = next.parentId
            await dbService.upsertGoalRaw(next)
            if (prevParentId && prevParentId !== nextParentId) {
              const oldParent = await dbService.getGoal(prevParentId)
              if (oldParent) {
                await dbService.updateGoal(oldParent.id, { childrenIds: (oldParent.childrenIds || []).filter((id) => id !== next.id) })
              }
            }
            if (nextParentId) {
              const newParent = await dbService.getGoal(nextParentId)
              if (newParent) {
                const exists = (newParent.childrenIds || []).includes(next.id)
                if (!exists) {
                  await dbService.updateGoal(newParent.id, { childrenIds: [...(newParent.childrenIds || []), next.id] })
                }
              }
            }
            summary?.goals.upserted.add(String(next.id))
          }
        }
      } else if (change.entity === 'workspace') {
        if (change.op === 'delete') {
          const wsId = typeof change.entity_id === 'number' ? change.entity_id : Number(change.entity_id)
          await dbService.deleteWorkspace(wsId)
          summary?.workspaces.deleted.add(wsId)
        } else if (change.op === 'upsert') {
          const snapshot = change.data
          if (snapshot) {
            const workspace = toCamelWorkspace(snapshot)
            await dbService.upsertWorkspaceRaw(workspace)
            summary?.workspaces.upserted.add(workspace.id)
          }
        }
      }
    }
    await syncStateService.setServerVersion(maxVersion)
  }

  private async pushActivityLogs(client: any, userId: string): Promise<void> {
    const last = await syncStateService.getActivityPushCursor()
    const start = last ?? new Date(0)
    const logs = await dbService.getActivityLogsByDateRange(start, new Date())
    if (!logs || logs.length === 0) return
    const rows = logs.map(l => toSnakeCaseActivity(l, userId))
    const { error } = await client.from('activity_logs').upsert(rows, { onConflict: 'user_id,id' })
    if (error) return
    const maxTs = logs.reduce((acc, cur) => (cur.timestamp > acc ? cur.timestamp : acc), start)
    await syncStateService.setActivityPushCursor(maxTs)
  }

  private async pullActivityLogs(client: any, userId: string, summary?: { activities: { pulled: number } }): Promise<void> {
    const last = await syncStateService.getActivityPullCursor()
    const since = last ? last.toISOString() : new Date(0).toISOString()
    const { data, error } = await client
      .from('activity_logs')
      .select('*')
      .gt('timestamp', since)
      .eq('user_id', userId)
      .order('timestamp', { ascending: true })
      .limit(2000)
    if (error || !data || data.length === 0) return
    let maxTs = last ?? new Date(0)
    for (const row of data) {
      const a = toCamelActivity(row)
      await dbService.upsertActivityLog(a)
      if (a.timestamp > maxTs) maxTs = a.timestamp
    }
    await syncStateService.setActivityPullCursor(maxTs)
    if (data?.length) summary && (summary.activities.pulled += data.length)
  }

  startBackgroundSync(intervalMs: number = 10000): void {
    if (this.aborter) return
    this.aborter = new AbortController()
    const signal = this.aborter.signal
    const loop = async () => {
      while (!signal.aborted) {
        try {
          await this.syncOnce()
        } catch {}
        const delay = Number.isFinite(intervalMs) && intervalMs > 0 ? intervalMs : 10000
        await new Promise(r => setTimeout(r, delay))
      }
    }
    loop()
  }

  stopBackgroundSync(): void {
    if (this.aborter) {
      this.aborter.abort()
      this.aborter = null
    }
  }
}

export const supabaseSyncService = new SupabaseSyncService()
