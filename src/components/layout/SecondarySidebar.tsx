import React, { useState, useMemo } from 'react'
import { ActiveModule, ActiveView, Task } from '../../types'
import { useData } from '../../contexts/DataContext'

interface SecondarySidebarProps {
  activeModule: ActiveModule
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  onModuleChange: (module: ActiveModule) => void
  onOpenTaskEdit?: (task: Task) => void // 直接打开任务编辑的回调
}

export const SecondarySidebar: React.FC<SecondarySidebarProps> = ({
  activeModule,
  activeView,
  onViewChange,
  onModuleChange,
  onOpenTaskEdit
}) => {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    pinned: false,
    boards: false
  })
  const { pinnedTasks } = useData() // 获取收藏任务列表

  // 性能优化：限制显示的收藏任务数量，防止侧边栏过于拥挤
  const displayTasks = useMemo(() => {
    const MAX_DISPLAY_TASKS = 10 // 最多显示10个收藏任务
    return pinnedTasks.length > MAX_DISPLAY_TASKS
      ? pinnedTasks.slice(0, MAX_DISPLAY_TASKS)
      : pinnedTasks
  }, [pinnedTasks])

  const hasMoreTasks = pinnedTasks.length > 10

  // 切换折叠状态
  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }))
  }

  const horizonViews = [
    { id: 'dashboard' as const, label: 'Horizons' },
    { id: 'days' as const, label: 'Days' },
    { id: 'weeks' as const, label: 'Weeks' },
    { id: 'months' as const, label: 'Months' },
    { id: 'years' as const, label: 'Years' }
  ]


  return (
    <div className="secondary-sidebar">
      <div className="sidebar-section">
        <div className="sidebar-title">Horizons</div>
        {horizonViews.map((view) => (
          <button
            key={view.id}
            className={`sidebar-item ${activeModule === 'horizons' && activeView === view.id ? 'active' : ''}`}
            onClick={() => {
              if (activeModule !== 'horizons') {
                onModuleChange('horizons')
              }
              onViewChange(view.id)
            }}
          >
            {view.label}
          </button>
        ))}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">Curation</div>

        {/* Pinned 折叠项 */}
        <div className="collapsible-section">
          <button
            className="sidebar-item folder-item"
            onClick={() => toggleSection('pinned')}
          >
            <span className="folder-icon">{expandedSections.pinned ? '▼' : '▶'}</span>
            <span className="folder-label">Pinned</span>
            {pinnedTasks.length > 0 && (
              <span className="count">({pinnedTasks.length})</span>
            )}
          </button>

          {expandedSections.pinned && (
            <div className="folder-content">
              {pinnedTasks.length === 0 ? (
                <div className="sidebar-item no-items">No pinned tasks</div>
              ) : (
                <>
                  {displayTasks.map((task) => (
                    <button
                      key={task.id}
                      className="sidebar-item pinned-task"
                      onClick={() => onOpenTaskEdit?.(task)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onOpenTaskEdit?.(task)
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`打开收藏任务：${task.title} (${task.horizon})`}
                      title={`点击编辑任务: ${task.title}${task.description ? ' - ' + task.description : ''}`}
                    >
                      <span className="task-title">{task.title}</span>
                      <span className="task-horizon">{task.horizon}</span>
                    </button>
                  ))}
                  {hasMoreTasks && (
                    <div className="sidebar-item more-items">
                      +{pinnedTasks.length - 10} 更多任务...
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Boards 折叠项 */}
        <div className="collapsible-section">
          <button
            className="sidebar-item folder-item"
            onClick={() => toggleSection('boards')}
          >
            <span className="folder-icon">{expandedSections.boards ? '▼' : '▶'}</span>
            <span className="folder-label">Boards</span>
          </button>

          {expandedSections.boards && (
            <div className="folder-content">
              <div className="sidebar-item no-items">No boards</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}