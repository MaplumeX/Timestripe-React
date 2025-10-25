/**
 * 组件：GoalHierarchy
 * 职责：目标的层级开合与子目标渲染容器；支持在层级节点下方内联新增子目标。
 * 设计：
 * - 依赖注入：以 GoalItemComponent/GoalInputComponent 作为子组件注入，降低耦合并便于复用；
 * - 显示控制：hasChildren/showChildren/loading 管控层级展开与占位；
 * - 时域对齐：子目标输入的 horizon 与上层一致（小时退化为天）。
 * 关键交互：
 * - 展开/折叠子目标树，渲染递归的 GoalItemComponent；
 * - 开启内联新增输入，完成后回调通知父级刷新。
 * 性能：
 * - React.memo 包裹，依赖变更时最小化重渲染范围。
 */
import React from 'react'
import { Goal } from '../../types'

/**
 * GoalHierarchy 组件入参
 * @property hasChildren 是否存在子目标
 * @property showChildren 是否展开显示子目标
 * @property childGoals 子目标集合
 * @property loading 层级加载态（展开按钮禁用与占位）
 * @property onToggleVisibility 展开/折叠切换
 * @property GoalItemComponent 子项渲染组件（依赖注入）
 * @property onGoalUpdated 子项更新后回调（向上通知）
 * @property showDate 子项是否显示日期
 * @property level 当前层级，用于缩进
 * @property onGoalSwitch 在编辑弹窗中切换目标时回调
 * @property showAddSubGoalInput 是否显示内联新增输入
 * @property GoalInputComponent 新增输入组件（依赖注入）
 * @property parentGoalId 父目标 ID
 * @property horizon 当前层级的时间地平线（hours/days/weeks/months/years）
 */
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
  
  GoalItemComponent: GoalItemComponent
  onGoalUpdated?: () => void
  showDate?: boolean
  level: number
  onGoalSwitch?: (goal: Goal) => void
  
  showAddSubGoalInput: boolean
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
  GoalInputComponent,
  parentGoalId,
  horizon
}) => {
  return (
    <>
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
