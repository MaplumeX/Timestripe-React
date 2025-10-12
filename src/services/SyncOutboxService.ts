import { dbService } from './IndexedDBService'
import { SyncOutboxItem, SyncEntity, OutboxOp } from '../types/sync'

class SyncOutboxService {
  private initialized = false

  private async init(): Promise<void> {
    if (this.initialized) return
    await dbService.init()
    this.initialized = true
  }

  async enqueue(entity: SyncEntity, entityId: string | number, op: OutboxOp, payload?: any): Promise<void> {
    await this.init()
    const item: SyncOutboxItem = {
      id: crypto.randomUUID(),
      entity,
      entityId,
      op,
      payload,
      updatedAt: new Date(),
      attempt: 0
    }
    await dbService.addOutboxItem(item)
  }

  async enqueueUpsert(entity: SyncEntity, payload: any & { id: string | number }): Promise<void> {
    await this.enqueue(entity, payload.id, 'upsert', payload)
  }

  async enqueueDelete(entity: SyncEntity, entityId: string | number): Promise<void> {
    await this.enqueue(entity, entityId, 'delete')
  }

  async listBatch(limit: number = 50): Promise<SyncOutboxItem[]> {
    await this.init()
    const batch = await dbService.getOutboxBatch(limit)
    return (batch as SyncOutboxItem[]).sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
  }

  async dequeue(ids: string[]): Promise<void> {
    await this.init()
    if (ids.length === 0) return
    await dbService.deleteOutboxItems(ids)
  }

  async markFailure(item: SyncOutboxItem, error: unknown): Promise<void> {
    await this.init()
    const errMsg = error instanceof Error ? error.message : String(error ?? 'unknown error')
    const updated: SyncOutboxItem = { ...item, attempt: (item.attempt || 0) + 1, lastError: errMsg, updatedAt: new Date() }
    await dbService.updateOutboxItem(updated)
  }

  async getStats(): Promise<{ pending: number; lastError?: string }> {
    await this.init()
    return await dbService.getOutboxStats()
  }
}

export const syncOutboxService = new SyncOutboxService()
