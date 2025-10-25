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
  const [pinnedExpanded, setPinnedExpanded] = useState(false)
  const { pinnedGoals } = useData() // 获取收藏目标列表

  // 性能优化：限制显示的收藏目标数量，防止侧边栏过于拥挤
  const displayGoals = useMemo(() => {
    const MAX_DISPLAY_GOALS = 10 // 最多显示10个收藏目标
    return pinnedGoals.length > MAX_DISPLAY_GOALS
      ? pinnedGoals.slice(0, MAX_DISPLAY_GOALS)
      : pinnedGoals
  }, [pinnedGoals])

  const hasMoreGoals = pinnedGoals.length > 10

  const horizonViews = [
    { id: 'dashboard' as const, label: 'Horizons' },
    { id: 'days' as const, label: 'Days' },
    { id: 'weeks' as const, label: 'Weeks' },
    { id: 'months' as const, label: 'Months' },
    { id: 'years' as const, label: 'Years' }
  ]


  return (
    <div className="secondary-sidebar c-sidebar">
      <div className="c-sidebar__section">
        <div className="c-sidebar__title">Horizons</div>
        {horizonViews.map((view) => (
          <button
            key={view.id}
            className={`c-sidebar__item ${activeModule === 'horizons' && activeView === view.id ? 'c-sidebar__item--active' : ''}`}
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

      <div className="c-sidebar__section">
        <button
          className="c-sidebar__item c-sidebar__item--folder"
          onClick={() => setPinnedExpanded(!pinnedExpanded)}
        >
          <span className="c-sidebar__folder-label">Pinned</span>
          {pinnedGoals.length > 0 && (
            <span className="c-sidebar__count">({pinnedGoals.length})</span>
          )}
          <span className="c-sidebar__folder-icon">{pinnedExpanded ? '▼' : '▶'}</span>
        </button>

        {pinnedExpanded && (
          <div className="c-sidebar__folder-content">
            {pinnedGoals.length === 0 ? (
              <div className="c-sidebar__item c-sidebar__item--no-items">No pinned goals</div>
            ) : (
              <>
                {displayGoals.map((goal) => (
                  <button
                    key={goal.id}
                    className="c-sidebar__item c-sidebar__item--pinned-goal"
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
                    <span className="c-sidebar__goal-title">{goal.title}</span>
                    <span className="c-sidebar__goal-horizon">{goal.horizon}</span>
                  </button>
                ))}
                {hasMoreGoals && (
                  <div className="c-sidebar__item c-sidebar__item--more-items">
                    +{pinnedGoals.length - 10} 更多目标...
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
