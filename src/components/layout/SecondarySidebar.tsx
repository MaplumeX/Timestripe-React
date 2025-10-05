import React, { useState, useMemo } from 'react'
import { ActiveModule, ActiveView, Goal } from '../../types'
import { useData } from '../../contexts/DataContext'

interface SecondarySidebarProps {
  activeModule: ActiveModule
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  onModuleChange: (module: ActiveModule) => void
  onOpenGoalEdit?: (goal: Goal) => void // 直接打开目标编辑的回调
}

export const SecondarySidebar: React.FC<SecondarySidebarProps> = ({
  activeModule,
  activeView,
  onViewChange,
  onModuleChange,
  onOpenGoalEdit
}) => {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    pinned: false,
    boards: false
  })
  const { pinnedGoals } = useData() // 获取收藏目标列表

  // 性能优化：限制显示的收藏目标数量，防止侧边栏过于拥挤
  const displayGoals = useMemo(() => {
    const MAX_DISPLAY_GOALS = 10 // 最多显示10个收藏目标
    return pinnedGoals.length > MAX_DISPLAY_GOALS
      ? pinnedGoals.slice(0, MAX_DISPLAY_GOALS)
      : pinnedGoals
  }, [pinnedGoals])

  const hasMoreGoals = pinnedGoals.length > 10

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
            {pinnedGoals.length > 0 && (
              <span className="count">({pinnedGoals.length})</span>
            )}
          </button>

          {expandedSections.pinned && (
            <div className="folder-content">
              {pinnedGoals.length === 0 ? (
                <div className="sidebar-item no-items">No pinned goals</div>
              ) : (
                <>
                  {displayGoals.map((goal) => (
                    <button
                      key={goal.id}
                      className="sidebar-item pinned-goal"
                      onClick={() => onOpenGoalEdit?.(goal)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onOpenGoalEdit?.(goal)
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`打开收藏目标：${goal.title} (${goal.horizon})`}
                      title={`点击编辑目标: ${goal.title}${goal.description ? ' - ' + goal.description : ''}`}
                    >
                      <span className="goal-title">{goal.title}</span>
                      <span className="goal-horizon">{goal.horizon}</span>
                    </button>
                  ))}
                  {hasMoreGoals && (
                    <div className="sidebar-item more-items">
                      +{pinnedGoals.length - 10} 更多目标...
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