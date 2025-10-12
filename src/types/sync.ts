export type SyncEntity = 'goal' | 'workspace'

export type OutboxOp = 'upsert' | 'delete'

export interface SyncOutboxItem {
  id: string
  entity: SyncEntity
  entityId: string
  op: OutboxOp
  payload?: any
  updatedAt: Date
  attempt: number
  lastError?: string
}

export interface SyncStateItem {
  key: 'changes'
  serverVersion?: number
  lastPulledAt?: Date
}

