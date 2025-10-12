import React, { useState, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'
import { Workspace, WorkspaceStats } from '../../types'
import { AddIcon, EditIcon, DeleteIcon, ColorIcon } from '../icons'

interface WorkspaceCardProps {
  workspace: Workspace
  stats: WorkspaceStats | null
  isActive: boolean
  totalWorkspaces: number  // 添加总工作空间数量
  onEdit: (workspace: Workspace) => void
  onDelete: (workspaceId: number) => void
  onSwitch: (workspaceId: number) => void
}

const WorkspaceCard: React.FC<WorkspaceCardProps> = ({ 
  workspace, 
  stats, 
  isActive, 
  totalWorkspaces,  // 接收总工作空间数量
  onEdit, 
  onDelete, 
  onSwitch 
}) => {
  return (
    <div 
      className={`workspace-card ${isActive ? 'active' : ''}`}
      onClick={() => onSwitch(workspace.id)}
    >
      <div className="workspace-card-header">
        <div className="workspace-info">
          <h3 className="workspace-name">{workspace.name}</h3>
          {workspace.description && (
            <p className="workspace-description">{workspace.description}</p>
          )}
        </div>
        <div className="workspace-actions">
          {/* 只有超过1个工作空间时才显示编辑和删除按钮 */}
          {totalWorkspaces > 1 && (
            <>
              <button
                className="workspace-action-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit(workspace)
                }}
                title="编辑工作空间"
              >
                <EditIcon size="small" />
              </button>
              <button
                className="workspace-action-btn delete"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(workspace.id)
                }}
                title="删除工作空间"
              >
                <DeleteIcon size="small" />
              </button>
            </>
          )}
        </div>
      </div>
      
      {stats && (
        <div className="workspace-stats">
          <div className="stat-item">
            <span className="stat-label">总目标</span>
            <span className="stat-value">{stats.totalGoals}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">已完成</span>
            <span className="stat-value">{stats.completedGoals}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">进行中</span>
            <span className="stat-value">{stats.activeGoals}</span>
          </div>
        </div>
      )}
      
      {isActive && <div className="active-indicator">当前工作空间</div>}
    </div>
  )
}

interface WorkspaceFormProps {
  workspace?: Workspace
  onSave: (workspaceData: { name: string; description?: string; color?: string }) => void
  onCancel: () => void
}

const WorkspaceForm: React.FC<WorkspaceFormProps> = ({ workspace, onSave, onCancel }) => {
  const [name, setName] = useState(workspace?.name || '')
  const [description, setDescription] = useState(workspace?.description || '')
  const [color, setColor] = useState(workspace?.color || '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    onSave({
      name: name.trim(),
      description: description.trim() || undefined,
      color: color || undefined
    })
  }

  return (
    <div className="workspace-form-overlay">
      <div className="workspace-form">
        <h3>{workspace ? '编辑工作空间' : '创建新工作空间'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="workspace-name">名称</label>
            <input
              id="workspace-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入工作空间名称"
              required
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="workspace-description">描述</label>
            <textarea
              id="workspace-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="可选：输入工作空间描述"
              rows={3}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="workspace-color">颜色</label>
            <div className="color-input-group">
              <input
                id="workspace-color"
                type="color"
                value={color || '#ff8c00'}
                onChange={(e) => setColor(e.target.value)}
                className="color-picker"
              />
              <span className="color-label">{color || '#ff8c00'}</span>
            </div>
          </div>
          
          <div className="form-actions">
            <button type="button" onClick={onCancel} className="btn btn-cancel">
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
              {workspace ? '保存' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const WorkspaceView: React.FC = () => {
  const { workspaces, activeWorkspaceId, createWorkspace, updateWorkspace, deleteWorkspace, switchWorkspace, getWorkspaceStats } = useData()
  const [workspaceStats, setWorkspaceStats] = useState<Record<number, WorkspaceStats>>({})
  const [showForm, setShowForm] = useState(false)
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | undefined>()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadWorkspaceStats()
  }, [workspaces])

  const loadWorkspaceStats = async () => {
    const stats: Record<number, WorkspaceStats> = {}
    for (const workspace of workspaces) {
      try {
        stats[workspace.id] = await getWorkspaceStats(workspace.id)
      } catch (error) {
        console.warn(`Failed to load stats for workspace ${workspace.id}:`, error)
      }
    }
    setWorkspaceStats(stats)
  }

  const handleCreateWorkspace = () => {
    setEditingWorkspace(undefined)
    setShowForm(true)
  }

  const handleEditWorkspace = (workspace: Workspace) => {
    setEditingWorkspace(workspace)
    setShowForm(true)
  }

  const handleSaveWorkspace = async (workspaceData: { name: string; description?: string; color?: string }) => {
    try {
      setLoading(true)
      if (editingWorkspace) {
        await updateWorkspace(editingWorkspace.id, workspaceData)
      } else {
        await createWorkspace(workspaceData)
      }
      setShowForm(false)
      setEditingWorkspace(undefined)
      await loadWorkspaceStats()
    } catch (error) {
      console.error('Failed to save workspace:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteWorkspace = async (workspaceId: number) => {
    if (!confirm('确定要删除这个工作空间吗？此操作无法撤销。')) {
      return
    }

    try {
      setLoading(true)
      await deleteWorkspace(workspaceId)
      await loadWorkspaceStats()
    } catch (error) {
      console.error('Failed to delete workspace:', error)
      alert('删除工作空间失败：' + (error instanceof Error ? error.message : '未知错误'))
    } finally {
      setLoading(false)
    }
  }

  const handleSwitchWorkspace = async (workspaceId: number) => {
    if (workspaceId === activeWorkspaceId) return

    try {
      setLoading(true)
      await switchWorkspace(workspaceId)
    } catch (error) {
      console.error('Failed to switch workspace:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="workspace-view">
      <div className="workspace-header">
        <h2>工作空间管理</h2>
        <button className="btn btn-primary" onClick={handleCreateWorkspace}>
          <AddIcon size="small" />
          创建工作空间
        </button>
      </div>

      <div className="workspace-grid">
        {workspaces.map((workspace) => (
          <WorkspaceCard
            key={workspace.id}
            workspace={workspace}
            stats={workspaceStats[workspace.id] || null}
            isActive={workspace.id === activeWorkspaceId}
            totalWorkspaces={workspaces.length}
            onEdit={handleEditWorkspace}
            onDelete={handleDeleteWorkspace}
            onSwitch={handleSwitchWorkspace}
          />
        ))}
      </div>

      {showForm && (
        <WorkspaceForm
          workspace={editingWorkspace}
          onSave={handleSaveWorkspace}
          onCancel={() => {
            setShowForm(false)
            setEditingWorkspace(undefined)
          }}
        />
      )}

      {loading && <div className="loading-overlay">加载中...</div>}
    </div>
  )
}
