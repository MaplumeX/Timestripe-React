import React, { useRef, useEffect, useCallback, useState } from 'react'
import { Goal } from '../../types'
import { useGoalActions } from '../../hooks/goal/useGoalActions'
import { useGoalHierarchy } from '../../hooks/goal/useGoalHierarchy'
import { useGoalState } from '../../hooks/goal/useGoalState'
import { GoalMenu } from './GoalMenu'
import { GoalInlineEdit } from './GoalInlineEdit'
import { GoalEditModal } from '../common/GoalEditModal'
import { GoalInput } from '../common/GoalInput'
import { ExpandIcon, CollapseIcon, MoreIcon, NotesIcon } from '../icons'
import { useSettings } from '../../contexts/SettingsContext'
import { getTonePair, isHexColor, isToneId } from '../../utils/colors'

/**
 * 从父目标的时间字段推导出子目标的 defaultDate
 * 基于父目标的计划时间字段，按精度优先级返回合适的日期
 */
function getDefaultDateFromGoal(goal: Goal): Date {
  // 优先使用最精确的时间字段
  if (goal.plannedDay) {
    return new Date(goal.plannedDay)
  }
  
  if (goal.plannedMonth) {
    return new Date(goal.plannedYear, goal.plannedMonth - 1, 1)
  }
  
  // 兜底使用年份
  return new Date(goal.plannedYear, 0, 1)
}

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

  // 自定义hooks
  const { state, actions } = useGoalState(goal)
  const goalActions = useGoalActions({ goal, onGoalUpdated })
  const hierarchy = useGoalHierarchy({ goal, onGoalUpdated })

  // 清理定时器
  useEffect(() => {
    return () => {
      if (colorPickerTimeout) {
        window.clearTimeout(colorPickerTimeout)
      }
    }
  }, [colorPickerTimeout])

  // 同步目标变化到状态 - 只在目标ID或关键字段变化时更新
  useEffect(() => {
    actions.resetEditForm(goal)
  }, [goal.id, goal.title, goal.description, actions.resetEditForm])

  // 处理点击外部关闭菜单：忽略在菜单下拉层内部的事件，避免抢先于菜单项 onClick 触发而导致无效点击
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!state.isMenuOpen) return

      const targetNode = event.target as Node | null
      const clickedInsideItem = !!(goalItemRef.current && targetNode && goalItemRef.current.contains(targetNode))
      // 菜单通过 Portal 渲染到 body，需单独判断是否点击在菜单下拉层内部
      const clickedInsideMenu = targetNode instanceof Element && !!targetNode.closest('.c-goal-menu__dropdown')
      // 颜色选择器同样是 Portal，需要视为内部点击，避免误关
      const clickedInsideColorPicker = targetNode instanceof Element && !!targetNode.closest('.color-picker-dropdown')

      if (!clickedInsideItem && !clickedInsideMenu && !clickedInsideColorPicker) {
        actions.closeMenu()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [state.isMenuOpen, actions])

  // 目标操作处理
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

  // 菜单操作处理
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

  // 颜色选择器延迟处理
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
    }, 100) // 用户要求：离开延迟 100ms
    setColorPickerTimeout(timeout)
  }, [actions])

  // 模态框处理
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

  // 渲染内联编辑状态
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

  // 主要目标显示
  return (
    <>
      {/* 父目标主体 */}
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
        {/* 拖拽句柄区域 */}
        <div className="c-goal__drag-handle" title="Drag to reorder">
          ⋮⋮
        </div>

        {/* 层级控制按钮 */}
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

        {/* 复选框 */}
        <div className="c-goal__checkbox" data-no-drag>
          <input
            type="checkbox"
            checked={goal.completed}
            onChange={handleToggleComplete}
            disabled={state.uiState === 'loading'}
            aria-label={`Mark goal "${goal.title}" as ${goal.completed ? 'incomplete' : 'complete'}`}
          />
        </div>
      
        {/* 目标内容 */}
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

        {/* 目标操作菜单 */}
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

      {/* 子目标列表 - 渲染在父目标下方 */}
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
      
      {/* 添加子目标输入框 */}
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
      
      {/* 编辑模态框 */}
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
