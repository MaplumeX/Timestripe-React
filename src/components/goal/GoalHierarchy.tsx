import React from 'react'
import { Goal } from '../../types'

// Forward declaration for GoalItem to avoid circular dependency
interface GoalItemComponent {
  (props: {
    goal: Goal
    onGoalUpdated?: () => void
    showDate?: boolean
    level?: number
    onGoalSwitch?: (goal: Goal) => void
  }): React.ReactElement | null
}

interface GoalHierarchyProps {
  hasChildren: boolean
  showChildren: boolean
  childGoals: Goal[]
  loading: boolean
  onToggleVisibility: () => void
  
  // 子目标渲染相关
  GoalItemComponent: GoalItemComponent
  onGoalUpdated?: () => void
  showDate?: boolean
  level: number
  onGoalSwitch?: (goal: Goal) => void
  
  // 添加子目标相关
  showAddSubGoalInput: boolean
  // onAddSubGoal: (title: string) => Promise<Goal | null> // 暂时注释
  GoalInputComponent: React.ComponentType<{
    onGoalCreated?: () => void
    placeholder?: string
    parentGoalId?: string
    horizon?: 'days' | 'weeks' | 'months' | 'years'
    level?: number
    autoExpand?: boolean
  }>
  parentGoalId: string
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
}

export const GoalHierarchy: React.FC<GoalHierarchyProps> = React.memo(({
  hasChildren,
  showChildren,
  childGoals,
  loading,
  onToggleVisibility,
  GoalItemComponent,
  onGoalUpdated,
  showDate,
  level,
  onGoalSwitch,
  showAddSubGoalInput,
  // _onAddSubGoal, // 暂时注释
  GoalInputComponent,
  parentGoalId,
  horizon
}) => {
  return (
    <>
      {/* 层级控制按钮 */}
      <div className="c-goal__hierarchy">
        {hasChildren ? (
          <button
            onClick={onToggleVisibility}
            className="c-goal__hierarchy-toggle"
            title={showChildren ? 'Collapse subgoals' : 'Expand subgoals'}
            type="button"
            aria-expanded={showChildren}
            disabled={loading}
          >
            {loading ? '⏳' : showChildren ? '▼' : '▶'}
          </button>
        ) : (
          <div className="c-goal__hierarchy-spacer" />
        )}
      </div>

      {/* 子目标列表 */}
      {(showChildren || showAddSubGoalInput) && (
        <div className="c-goal__children">
          {showChildren && childGoals.map((childGoal) => (
            <GoalItemComponent
              key={childGoal.id}
              goal={childGoal}
              onGoalUpdated={onGoalUpdated}
              showDate={showDate}
              level={level + 1}
              onGoalSwitch={onGoalSwitch}
            />
          ))}
          
          {/* 添加子目标输入框 */}
          {showAddSubGoalInput && (
            <GoalInputComponent
              onGoalCreated={() => {
                onGoalUpdated?.()
              }}
              placeholder="Add a subgoal..."
              parentGoalId={parentGoalId}
              horizon={horizon === 'hours' ? 'days' : horizon}
              level={level + 1}
              autoExpand={true}
            />
          )}
        </div>
      )}
    </>
  )
})

GoalHierarchy.displayName = 'GoalHierarchy'
