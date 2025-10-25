/**
 * 组件：GoalItem
 * 职责：渲染单个目标行项（层级开合、完成勾选、编辑入口、背景色、更多菜单、拖拽句柄），并承载子目标与内联新增输入。
 * 设计：
 * - 状态切分：
 *   - useGoalState 管理 UI/编辑表单与菜单显隐；
 *   - useGoalActions 负责目标增删改等副作用；
 *   - useGoalHierarchy 维护层级、子目标与新增输入逻辑；
 * - 主题与颜色：结合 SettingsContext.currentTheme 与 colors 工具，为背景/前景色计算对比色；
 * - 可及性：checkbox/菜单/行项具备 aria 属性与键盘交互（Enter/Space 打开编辑）。
 * 关键交互：
 * - 点击外部关闭菜单（包含颜色选择下拉），拖拽句柄独立；
 * - 完成状态切换、内联编辑保存/取消、添加子目标、删除目标、打开 GoalEditModal 并处理切换/删除回调；
 * 性能：
 * - React.memo + useCallback 降低重渲染；useEffect 清理事件监听与定时器；
 * - 仅在菜单展开时设置 tabIndex，避免无意义的聚焦序。
 */
import React, { useRef, useEffect, useCallback, useState } from 'react'
import { Goal } from '../../types'
import { useGoalActions } from '../../hooks/goal/useGoalActions'
import { useGoalHierarchy } from '../../hooks/goal/useGoalHierarchy'
import { useGoalState } from '../../hooks/goal/useGoalState'
import { GoalMenu } from './GoalMenu'
import { GoalInlineEdit } from './GoalInlineEdit'
import { GoalEditModal } from '../common/GoalEditModal'
import { GoalInput } from '../common/GoalInput'
import { ExpandIcon, CollapseIcon, NotesIcon } from '../icons'
import { useSettings } from '../../contexts/SettingsContext'
import { getTonePair, isHexColor, isToneId } from '../../utils/colors'

/**
 * 推导默认日期：基于目标的计划时间字段得出适合子目标输入的默认日期。
 */
function getDefaultDateFromGoal(goal: Goal): Date {
  if (goal.plannedDay) {
    return new Date(goal.plannedDay)
  }
  if (goal.plannedMonth) {
    return new Date(goal.plannedYear, goal.plannedMonth - 1, 1)
  }
  return new Date(goal.plannedYear, 0, 1)
}

/**
 * GoalItem 组件入参
 * @property goal 目标实体
 * @property onGoalUpdated 目标更新后回调（用于上层刷新）
 * @property showDate 是否显示时间信息
 * @property level 当前层级（用于左侧缩进）
 * @property onGoalSwitch 在编辑弹窗中切换目标时的回调
 */
interface GoalItemProps {
  goal: Goal
  onGoalUpdated?: () => void
  showDate?: boolean
  level?: number
  onGoalSwitch?: (goal: Goal) => void
}

export const GoalItem: React.FC<GoalItemProps> = React.memo(({ 
  goal, 
  onGoalUpdated, 
  showDate = false,
  level = 0,
  onGoalSwitch
}) => {
  const goalItemRef = useRef<HTMLDivElement>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [colorPickerTimeout, setColorPickerTimeout] = useState<number | null>(null)
  const { currentTheme } = useSettings()
  const { state, actions } = useGoalState(goal)
  const goalActions = useGoalActions({ goal, onGoalUpdated })
  const hierarchy = useGoalHierarchy({ goal, onGoalUpdated })
  useEffect(() => {
    return () => {
      if (colorPickerTimeout) {
        window.clearTimeout(colorPickerTimeout)
      }
    }
  }, [colorPickerTimeout])
  useEffect(() => {
    actions.resetEditForm(goal)
  }, [goal.id, goal.title, goal.description, actions.resetEditForm])
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!state.isMenuOpen) return

      const targetNode = event.target as Node | null
      const clickedInsideItem = !!(goalItemRef.current && targetNode && goalItemRef.current.contains(targetNode))
      const clickedInsideMenu = targetNode instanceof Element && !!targetNode.closest('.c-goal-menu__dropdown')
      const clickedInsideColorPicker = targetNode instanceof Element && !!targetNode.closest('.color-picker-dropdown')

      if (!clickedInsideItem && !clickedInsideMenu && !clickedInsideColorPicker) {
        actions.closeMenu()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [state.isMenuOpen, actions])

  const handleToggleComplete = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await goalActions.toggleComplete()
      actions.setUIState('idle')
    } catch (error) {
      actions.setError('Failed to update goal')
    }
  }, [goalActions, actions])

  const handleInlineEditSave = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await goalActions.updateBatch({
        title: state.editTitle.trim(),
        description: state.editDescription.trim() || undefined
      })
      actions.setUIState('idle')
    } catch (error) {
      actions.setError('Failed to save goal')
    }
  }, [goalActions, actions, state.editTitle, state.editDescription])

  const handleInlineEditCancel = useCallback(() => {
    actions.resetEditForm(goal)
    actions.setUIState('idle')
  }, [goal, actions])
  const handleEdit = useCallback(() => {
    setShowEditModal(true)
  }, [])

  const handleAddSubGoal = useCallback(() => {
    hierarchy.toggleAddSubGoalInput()
  }, [hierarchy])

  const handleDelete = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await goalActions.deleteCurrentGoal()
    } catch (error) {
      actions.setError('Failed to delete goal')
    }
  }, [goalActions, actions])

  const handleColorChange = useCallback(async (color: string) => {
    try {
      await goalActions.updateBackgroundColor(color)
    } catch (error) {
      actions.setError('Failed to update color')
    }
  }, [goalActions, actions])

  const handleColorPickerMouseEnter = useCallback(() => {
    if (colorPickerTimeout) {
      window.clearTimeout(colorPickerTimeout)
      setColorPickerTimeout(null)
    }
    actions.showColorPicker()
  }, [actions, colorPickerTimeout])

  const handleColorPickerMouseLeave = useCallback(() => {
    const timeout = window.setTimeout(() => {
      actions.hideColorPicker()
      setColorPickerTimeout(null)
    }, 100)
    setColorPickerTimeout(timeout)
  }, [actions])
  const handleGoalSwitch = useCallback((targetGoal: Goal) => {
    actions.setCurrentEditingGoal(targetGoal)
  }, [actions])

  const handleModalGoalUpdated = useCallback((updatedGoal: Partial<Goal>) => {
    goalActions.updateBatch(updatedGoal)
    onGoalUpdated?.()
  }, [goalActions, onGoalUpdated])

  const handleModalGoalDeleted = useCallback((_goalId: string) => {
    goalActions.deleteCurrentGoal()
    setShowEditModal(false)
    onGoalUpdated?.()
  }, [goalActions, onGoalUpdated])
  if (state.uiState === 'editing') {
    return (
      <GoalInlineEdit
        title={state.editTitle}
        description={state.editDescription}
        onTitleChange={actions.setEditTitle}
        onDescriptionChange={actions.setEditDescription}
        onSave={handleInlineEditSave}
        onCancel={handleInlineEditCancel}
        level={level}
      />
    )
  }
  return (
    <>
      <div 
        ref={goalItemRef}
        className={`c-goal ${goal.completed ? 'c-goal--completed' : ''} ${state.isMenuOpen ? 'c-goal--menu-open' : ''} ${goal.backgroundColor ? 'c-goal--has-bg' : ''}`}
        style={{ 
          marginLeft: `${level * 20}px`,
          ...(goal.backgroundColor
            ? (isHexColor(goal.backgroundColor)
                ? {
                    '--goal-bg-color': goal.backgroundColor,
                  }
                : (isToneId(goal.backgroundColor)
                    ? (() => {
                        const pair = getTonePair(goal.backgroundColor, currentTheme)
                        return {
                          '--goal-bg-color': pair.bg,
                          '--goal-fg-color': pair.fg
                        } as React.CSSProperties
                      })()
                    : { '--goal-bg-color': 'transparent' }))
            : { '--goal-bg-color': 'transparent' }),
          opacity: goal.completed ? 0.7 : 1
        } as React.CSSProperties}
        tabIndex={state.isMenuOpen ? 0 : -1}
      >
        <div className="c-goal__drag-handle" title="Drag to reorder">
          ⋮⋮
        </div>
        <div className="c-goal__hierarchy">
          {hierarchy.hasChildren ? (
            <button
              onClick={hierarchy.toggleChildrenVisibility}
              className="c-goal__hierarchy-toggle"
              title={hierarchy.showChildren ? 'Collapse subgoals' : 'Expand subgoals'}
              type="button"
              aria-expanded={hierarchy.showChildren}
              disabled={hierarchy.loading}
            >
              {hierarchy.loading ? '⏳' : hierarchy.showChildren ? <ExpandIcon /> : <CollapseIcon />}
            </button>
          ) : (
            <div className="c-goal__hierarchy-spacer" />
          )}
        </div>
        <div className="c-goal__checkbox" data-no-drag>
          <input
            type="checkbox"
            checked={goal.completed}
            onChange={handleToggleComplete}
            disabled={state.uiState === 'loading'}
            aria-label={`Mark goal "${goal.title}" as ${goal.completed ? 'incomplete' : 'complete'}`}
          />
        </div>
        
        <div 
          className="c-goal__content"
          data-no-drag
          onClick={() => setShowEditModal(true)}
          style={{ cursor: 'pointer' }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setShowEditModal(true)
            }
          }}
        >
          <div className="c-goal__title-row">
            <div className="c-goal__title">{goal.title}</div>
            {goal.description && (
              <div className="c-goal__desc-indicator">
                <NotesIcon 
                  size="small" 
                  color="var(--icon-color-muted)"
                  title="This goal has a description"
                  aria-label="Goal has description"
                />
              </div>
            )}
          </div>
        </div>
        <div className="c-goal__actions" data-no-drag>
          <GoalMenu
            isOpen={state.isMenuOpen}
            onToggle={actions.toggleMenu}
            onClose={actions.closeMenu}
            onEdit={handleEdit}
            onAddSubGoal={handleAddSubGoal}
            onDelete={handleDelete}
            showColorPicker={state.showColorPicker}
            onShowColorPicker={handleColorPickerMouseEnter}
            onHideColorPicker={handleColorPickerMouseLeave}
            currentBackgroundColor={goal.backgroundColor}
            onColorChange={handleColorChange}
          />
        </div>
      </div>
      {hierarchy.showChildren && hierarchy.childGoals.map((childGoal) => (
        <GoalItem
          key={childGoal.id}
          goal={childGoal}
          onGoalUpdated={hierarchy.handleChildGoalUpdated}
          showDate={showDate}
          level={level + 1}
          onGoalSwitch={onGoalSwitch}
        />
      ))}
      {hierarchy.showAddSubGoalInput && (
        <GoalInput
          onGoalCreated={() => {
            hierarchy.handleChildGoalUpdated()
          }}
          placeholder="Add a subgoal..."
          parentGoalId={goal.id}
          horizon={goal.horizon === 'hours' ? 'days' : goal.horizon}
          level={level + 1}
          autoExpand={true}
          defaultDate={getDefaultDateFromGoal(goal)}
        />
      )}
      <GoalEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          actions.setCurrentEditingGoal(goal)
        }}
        goal={state.currentEditingGoal}
        onGoalUpdated={handleModalGoalUpdated}
        onGoalDeleted={handleModalGoalDeleted}
        onGoalSwitch={handleGoalSwitch}
      />
    </>
  )
})

GoalItem.displayName = 'GoalItem'
