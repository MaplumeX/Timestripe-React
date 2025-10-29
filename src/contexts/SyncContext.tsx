/**
 * 上下文：SyncContext
 * 职责：协调 Supabase 同步流程与状态展示，提供手动与被动触发能力。
 * 架构要点：
 * - 触发来源：手动 syncNow、网络/可见性变化、Realtime 通道、周期性后台同步。
 * - 依赖约束：受 Settings.syncEnabled 与 Auth.user 共同约束是否启用同步。
 * - 状态暴露：status、lastSyncedAt、pendingCount、lastError 用于 UI 反馈。
 * - 容错清理：错误提示、重入保护（runningRef）、订阅与后台任务的生命周期管理。
 * 性能：避免并发重入，同步结束增量更新 pendingCount 与错误信息。
 */
import React, { createContext, useContext, useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { supabaseSyncService, SyncStatus } from '../services/SupabaseSyncService'
import { useSettings } from './SettingsContext'
import { useNotification } from './NotificationContext'
import { useAuth } from './AuthContext'
import { getSupabaseClient } from '../services/SupabaseClient'
import { syncOutboxService } from '../services/SyncOutboxService'

interface SyncContextType {
  status: SyncStatus
  lastSyncedAt: Date | null
  syncNow: () => Promise<void>
  pendingCount: number
  lastError: string | null
}

const SyncContext = createContext<SyncContextType | undefined>(undefined)

export const useSync = () => {
  const ctx = useContext(SyncContext)
  if (!ctx) throw new Error('useSync must be used within a SyncProvider')
  return ctx
}

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { syncEnabled } = useSettings()
  const { showSuccess, showError } = useNotification()
  const { user } = useAuth()
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [lastError, setLastError] = useState<string | null>(null)
  const runningRef = useRef(false)

  const syncNow = useCallback(async () => {
    if (!syncEnabled) return
    if (!user) { setStatus('idle'); return }
    if (runningRef.current) return
    runningRef.current = true
    setStatus('syncing')
    try {
      await supabaseSyncService.syncOnce()
      setLastSyncedAt(new Date())
      setStatus('idle')
      try {
        const stats = await syncOutboxService.getStats()
        setPendingCount(stats.pending)
        setLastError(stats.lastError || null)
      } catch {}
    } catch (e: any) {
      setStatus('error')
      showError('同步失败', e?.message)
      try {
        const stats = await syncOutboxService.getStats()
        setPendingCount(stats.pending)
        setLastError(stats.lastError || e?.message || null)
      } catch {}
    } finally {
      runningRef.current = false
    }
  }, [syncEnabled, user, showSuccess, showError])

  useEffect(() => {
    if (!syncEnabled) return
    if (!user) return
    const onOnline = () => { syncNow() }
    const onOffline = () => { setStatus('offline') }
    const onVisibility = () => { if (document.visibilityState === 'visible') syncNow() }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [syncEnabled, user, syncNow])

  useEffect(() => {
    if (syncEnabled && user) {
      syncNow()
    }
  }, [syncEnabled, user, syncNow])

  useEffect(() => {
    const onSynced = () => {
      setLastSyncedAt(new Date())
      if (status === 'syncing') setStatus('idle')
    }
    window.addEventListener('timestripe:sync-updated', onSynced as any)
    return () => window.removeEventListener('timestripe:sync-updated', onSynced as any)
  }, [status])

  useEffect(() => {
    if (!syncEnabled || !user) {
      supabaseSyncService.stopBackgroundSync()
      return
    }
    const envInterval = Number((import.meta as any).env?.VITE_SYNC_INTERVAL)
    const intervalMs = Number.isFinite(envInterval) && envInterval > 0 ? envInterval : 10000
    supabaseSyncService.stopBackgroundSync()
    supabaseSyncService.startBackgroundSync(intervalMs)
    return () => {
      supabaseSyncService.stopBackgroundSync()
    }
  }, [syncEnabled, user])

  useEffect(() => {
    let channel: any
    (async () => {
      if (!syncEnabled || !user) return
      const client = await getSupabaseClient()
      if (!client?.channel) return
      channel = client
        .channel('realtime-sync-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sync_changes', filter: `user_id=eq.${user.id}` }, () => {
          syncNow()
        })
        .subscribe()
    })()
    return () => {
      try { channel?.unsubscribe?.() } catch {}
    }
  }, [syncEnabled, user, syncNow])
  
  useEffect(() => {
    let timer: any
    (async () => {
      try {
        const stats = await syncOutboxService.getStats()
        setPendingCount(stats.pending)
        setLastError(stats.lastError || null)
      } catch {}
      timer = setInterval(async () => {
        try {
          const stats = await syncOutboxService.getStats()
          setPendingCount(stats.pending)
          setLastError(stats.lastError || null)
        } catch {}
      }, 15000)
    })()
    return () => { if (timer) clearInterval(timer) }
  }, [])

  const value = useMemo<SyncContextType>(() => ({ status, lastSyncedAt, syncNow, pendingCount, lastError }), [status, lastSyncedAt, syncNow, pendingCount, lastError])

  return (
    <SyncContext.Provider value={value}>
      {children}
    </SyncContext.Provider>
  )
}
