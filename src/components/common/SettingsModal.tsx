import React from 'react'
import { useSettings, DateDisplayMode } from '../../contexts/SettingsContext'
import { useSync } from '../../contexts/SyncContext'
import { ThemeToggle } from './ThemeToggle'
import { useAuth } from '../../contexts/AuthContext'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { dateDisplayMode, setDateDisplayMode, syncEnabled, setSyncEnabled } = useSettings()
  const { status, syncNow, lastSyncedAt } = useSync()
  const { user, loading, signInWithPassword, signInWithOtp, signInWithOAuth, signOut } = useAuth()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [authError, setAuthError] = React.useState<string | null>(null)
  const [linkSent, setLinkSent] = React.useState(false)

  if (!isOpen) return null

  const handleModeChange = (mode: DateDisplayMode) => {
    setDateDisplayMode(mode)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>设置</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          <div className="setting-group">
            <h3>外观主题</h3>
            <div className="setting-options">
              <ThemeToggle />
            </div>
          </div>
          
          <div className="setting-group">
            <h3>日期显示模式</h3>
            <div className="setting-options">
              <label className="setting-option">
                <input
                  type="radio"
                  name="dateMode"
                  value="chinese"
                  checked={dateDisplayMode === 'chinese'}
                  onChange={() => handleModeChange('chinese')}
                />
                <span className="option-label">中文 (八月)</span>
              </label>
              <label className="setting-option">
                <input
                  type="radio"
                  name="dateMode"
                  value="english"
                  checked={dateDisplayMode === 'english'}
                  onChange={() => handleModeChange('english')}
                />
                <span className="option-label">English (August)</span>
              </label>
            </div>
          </div>

          <div className="setting-group">
            <h3>云同步</h3>
            <div className="setting-options">
              <label className="setting-option">
                <input
                  type="checkbox"
                  checked={syncEnabled}
                  onChange={(e) => setSyncEnabled(e.target.checked)}
                />
                <span className="option-label">启用云同步</span>
              </label>
              <button
                className="btn"
                onClick={syncNow}
                disabled={!syncEnabled || status === 'syncing'}
                style={{ marginLeft: '8px' }}
              >
                {status === 'syncing' ? '同步中…' : '手动同步'}
              </button>
              {lastSyncedAt && (
                <span style={{ marginLeft: '8px', opacity: 0.7 }}>
                  上次同步：{lastSyncedAt.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <div className="setting-group">
            <h3>账户</h3>
            <div className="setting-options" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {loading ? (
                <span>加载中…</span>
              ) : user ? (
                <div>
                  <div style={{ marginBottom: 8 }}>已登录：{user.email || user.id}</div>
                  <button className="btn" onClick={signOut}>退出登录</button>
                </div>
              ) : (
                <>
                  <form onSubmit={async (e) => { e.preventDefault(); setAuthError(null); try { await signInWithPassword(email, password) } catch (err: any) { setAuthError(err?.message || '登录失败') } }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <input type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: 6 }} />
                      <input type="password" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: 6 }} />
                      <button className="btn btn-primary" type="submit">登录</button>
                    </div>
                  </form>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                    <button className="btn" onClick={async () => { setAuthError(null); setLinkSent(false); try { await signInWithOtp(email); setLinkSent(true) } catch (err: any) { setAuthError(err?.message || '发送失败') } }} disabled={!email}>发送登录链接到邮箱</button>
                    <button className="btn" onClick={() => signInWithOAuth('github')}>GitHub 登录</button>
                    <button className="btn" onClick={() => signInWithOAuth('google')}>Google 登录</button>
                  </div>
                  {linkSent && <div style={{ color: 'green', marginTop: 6 }}>登录链接已发送，请查收邮箱</div>}
                  {authError && <div style={{ color: 'red', marginTop: 6 }}>{authError}</div>}
                </>
              )}
              <div style={{ opacity: 0.7 }}>Supabase 认证，需在 .env 配置 URL/KEY</div>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            确定
          </button>
        </div>
      </div>
    </div>
  )
}
