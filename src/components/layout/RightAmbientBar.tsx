import React from 'react'
import { useSync } from '../../contexts/SyncContext'
import { useSettings } from '../../contexts/SettingsContext'
import { useAuth } from '../../contexts/AuthContext'

export const RightAmbientBar: React.FC = () => {
  const { status, lastSyncedAt, pendingCount, lastError, syncNow } = useSync()
  const { syncEnabled } = useSettings()
  const { user } = useAuth()

  const statusText = status === 'syncing' ? '同步中…' : status === 'offline' ? '离线' : status === 'error' ? '失败' : '空闲'
  const statusColor = status === 'syncing' ? '#3b82f6' : status === 'offline' ? '#a3a3a3' : status === 'error' ? '#ef4444' : '#10b981'

  return (
    <div className="right-ambient-bar" style={{ padding: 12 }}>
      {!syncEnabled ? (
        <div style={{ fontSize: 12, color: '#6b7280' }}>云同步未启用</div>
      ) : !user ? (
        <div style={{ fontSize: 12, color: '#6b7280' }}>未登录，无法同步</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: statusColor }} />
            <span style={{ fontSize: 12 }}>状态：{statusText}</span>
            <button className="btn" onClick={syncNow} disabled={status === 'syncing'} style={{ marginLeft: 'auto' }}>立即同步</button>
          </div>
          <div style={{ fontSize: 12, color: '#4b5563' }}>
            待发送：{pendingCount} 条 {lastSyncedAt ? `· 上次同步：${lastSyncedAt.toLocaleTimeString()}` : ''}
          </div>
          {lastError && (
            <div style={{ fontSize: 12, color: '#ef4444' }} title={lastError}>
              最近错误：{lastError.length > 60 ? lastError.slice(0, 60) + '…' : lastError}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
