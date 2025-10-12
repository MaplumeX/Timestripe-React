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
      try { window.dispatchEvent(new CustomEvent('timestripe:sync-updated')) } catch {}
      // 成功后刷新统计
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

  // 开关启用后立即触发一次
  useEffect(() => {
    if (syncEnabled && user) {
      syncNow()
    }
  }, [syncEnabled, user, syncNow])

  // 监听全局同步完成事件，更新最近同步时间（适配后台定时同步）
  useEffect(() => {
    const onSynced = () => {
      setLastSyncedAt(new Date())
      if (status === 'syncing') setStatus('idle')
    }
    window.addEventListener('timestripe:sync-updated', onSynced as any)
    return () => window.removeEventListener('timestripe:sync-updated', onSynced as any)
  }, [status])

  // 后台定时同步：根据设置与登录状态启停
  useEffect(() => {
    if (!syncEnabled || !user) {
      supabaseSyncService.stopBackgroundSync()
      return
    }
    const envInterval = Number((import.meta as any).env?.VITE_SYNC_INTERVAL)
    const intervalMs = Number.isFinite(envInterval) && envInterval > 0 ? envInterval : 10000
    // 确保单实例运行
    supabaseSyncService.stopBackgroundSync()
    supabaseSyncService.startBackgroundSync(intervalMs)
    return () => {
      supabaseSyncService.stopBackgroundSync()
    }
  }, [syncEnabled, user])

  // Realtime：订阅 sync_changes 推送（可选）
  useEffect(() => {
    let channel: any
    (async () => {
      if (!syncEnabled || !user) return
      const client = await getSupabaseClient()
      if (!client?.channel) return
      channel = client
        .channel('realtime-sync-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sync_changes', filter: `user_id=eq.${user.id}` }, () => {
          // 收到远端增量通知后拉取
          syncNow()
        })
        .subscribe()
    })()
    return () => {
      try { channel?.unsubscribe?.() } catch {}
    }
  }, [syncEnabled, user, syncNow])
  
  // 定时刷新出站统计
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
