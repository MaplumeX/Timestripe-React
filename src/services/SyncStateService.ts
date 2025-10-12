import { dbService } from './IndexedDBService'
import { SyncStateItem } from '../types/sync'

class SyncStateService {
  private initialized = false

  private async init(): Promise<void> {
    if (this.initialized) return
    await dbService.init()
    this.initialized = true
  }

  async getServerVersion(): Promise<number> {
    await this.init()
    const item = (await dbService.getSyncState('changes')) as SyncStateItem | null
    return item?.serverVersion ?? 0
  }

  async setServerVersion(version: number): Promise<void> {
    await this.init()
    const item: SyncStateItem = {
      key: 'changes',
      serverVersion: version,
      lastPulledAt: new Date()
    }
    await dbService.setSyncState(item)
  }

  async getActivityPushCursor(): Promise<Date | null> {
    await this.init()
    const item = (await dbService.getSyncState('activity_logs_push')) as any
    return item?.lastPushedAt ? new Date(item.lastPushedAt) : null
  }

  async setActivityPushCursor(date: Date): Promise<void> {
    await this.init()
    const item = { key: 'activity_logs_push', lastPushedAt: date }
    await dbService.setSyncState(item)
  }

  async getActivityPullCursor(): Promise<Date | null> {
    await this.init()
    const item = (await dbService.getSyncState('activity_logs_pull')) as any
    return item?.lastPulledAt ? new Date(item.lastPulledAt) : null
  }

  async setActivityPullCursor(date: Date): Promise<void> {
    await this.init()
    const item = { key: 'activity_logs_pull', lastPulledAt: date }
    await dbService.setSyncState(item)
  }

  async isBootstrapDone(): Promise<boolean> {
    await this.init()
    const item = (await dbService.getSyncState('bootstrap_done')) as any
    return Boolean(item?.done)
  }

  async setBootstrapDone(done: boolean = true): Promise<void> {
    await this.init()
    const item = { key: 'bootstrap_done', done, at: new Date() }
    await dbService.setSyncState(item)
  }
}

export const syncStateService = new SyncStateService()
