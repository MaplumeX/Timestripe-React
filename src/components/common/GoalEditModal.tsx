import React, { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Goal } from '../../types'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { useNotification } from '../../contexts/NotificationContext'
import { GoalColorPicker } from '../goal/GoalColorPicker'
import { generateTimeRangeDisplay } from '../../utils/timeRangeDisplay'
import {
  FavoriteIcon,
  FocusIcon,
  CloseIcon,
  DeleteIcon,
  ColorIcon,
  AddIcon,
  MoreIcon,
  ExpandIcon,
  CollapseIcon,
  BackIcon
} from '../icons'

interface GoalEditModalProps {
  isOpen: boolean
  onClose: () => void
  goal: Goal | null
  onGoalUpdated: (updatedGoal: Partial<Goal>) => void
  onGoalDeleted: (goalId: string) => void
  onGoalSwitch?: (goal: Goal) => void
}

export const GoalEditModal: React.FC<GoalEditModalProps> = ({
  isOpen,
  onClose,
  goal,
  onGoalUpdated,
  onGoalDeleted,
  onGoalSwitch
}) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [completed, setCompleted] = useState(false)
  const [isFocusMode, setIsFocusMode] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [parentPath, setParentPath] = useState<Goal[]>([])
  const [subGoals, setSubGoals] = useState<Goal[]>([])
  const [isPinning, setIsPinning] = useState(false)
  const [isAddingSubGoal, setIsAddingSubGoal] = useState(false)
  const [newSubGoalTitle, setNewSubGoalTitle] = useState('')
  const [expandedSubGoals, setExpandedSubGoals] = useState<Set<string>>(new Set())

  const modalRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null)
  const colorPickerButtonRef = useRef<HTMLButtonElement>(null!)
  const newSubGoalInputRef = useRef<HTMLInputElement>(null)
  const { getGoalById, getChildGoals, updateGoal, toggleGoalPin, goals, createSubGoal } = useData()
  const { dateDisplayMode } = useSettings()
  const { showSuccess, showError } = useNotification()

  // 🔥 关键修复：直接从最新的 goals 数组中获取目标，确保始终使用最新状态
  const currentGoal = goal ? goals.find(t => t.id === goal.id) || goal : goal

  // 初始化表单数据 - 只在 goal.id 变化时执行
  useEffect(() => {
    if (goal) {
      setTitle(goal.title)
      setDescription(goal.description || '')
      setCompleted(goal.completed)

      // 如果是子目标，获取父目标路径
      if (goal.parentId) {
        loadParentPath(goal.parentId)
      } else {
        setParentPath([])
      }

      // 获取子目标列表
      loadSubGoals(goal.id)

      // 重置折叠状态为空（所有子目标默认展开）
      setExpandedSubGoals(new Set())
    }
  }, [goal?.id])  // 只依赖 goal.id，避免频繁重新加载

  // 切换子目标展开/折叠状态
  const toggleSubGoalExpanded = useCallback((goalId: string) => {
    setExpandedSubGoals(prev => {
      const newSet = new Set(prev)
      if (newSet.has(goalId)) {
        newSet.delete(goalId) // 从折叠状态中移除 = 展开
      } else {
        newSet.add(goalId) // 添加到折叠状态 = 折叠
      }
      return newSet
    })
  }, [])

  const loadParentPath = async (parentId: string) => {
    try {
      const path: Goal[] = []
      let currentParentId = parentId

      while (currentParentId) {
        const parentGoal = await getGoalById(currentParentId)
        if (parentGoal) {
          path.unshift(parentGoal) // 添加到开头，保持正确的顺序
          currentParentId = parentGoal.parentId || ''
        } else {
          break
        }
      }

      setParentPath(path)
    } catch (error) {
      console.error('Failed to load parent path:', error)
      showError('加载失败', '无法加载父目标路径，请刷新重试')
      setParentPath([])
    }
  }

  const loadSubGoals = async (goalId: string) => {
    try {
      const children = await getChildGoals(goalId)
      setSubGoals(children)
    } catch (error) {
      console.error('Failed to load subgoals:', error)
      showError('加载失败', '无法加载子目标列表，请刷新重试')
      setSubGoals([])
    }
  }

  useEffect(() => {
    if (isOpen && titleInputRef.current && !isFocusMode) {
      setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus()
          // 将光标定位到文本末尾，而不是全选
          const length = titleInputRef.current.value.length
          titleInputRef.current.setSelectionRange(length, length)
        }
      }, 150)
    }
  }, [isOpen, isFocusMode])

  // 使用 useCallback 缓存 handleSave，避免依赖变化导致的重新渲染
  const handleSave = useCallback(() => {
    if (!goal) return

    const updatedGoal: Partial<Goal> = {
      title: title.trim() || 'Untitled',
      description: description.trim() || undefined,
      completed
    }

    onGoalUpdated(updatedGoal)
    onClose()
  }, [goal, title, description, completed, onGoalUpdated, onClose])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        handleSave()
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isFocusMode) {
          setIsFocusMode(false)
        } else {
          handleSave()
        }
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, isFocusMode, handleSave])  // 现在依赖 handleSave，但它是 memoized 的

  const handleDelete = () => {
    if (!goal) return
    onGoalDeleted(goal.id)
    onClose()
  }

  const handlePin = async () => {
    if (!goal || isPinning) return

    setIsPinning(true)
    try {
      const previousState = goal.isPinned
      const action = previousState ? '取消收藏' : '收藏'

      await toggleGoalPin(goal.id)
      // 移除本地状态更新，让DataContext自动处理状态同步

      // 显示成功通知
      showSuccess(`${action}成功`, `目标"${goal.title}"已${action}`)
    } catch (error) {
      console.error('Failed to toggle goal pin:', error)
      // 显示错误通知
      showError('操作失败', '收藏状态切换失败，请稍后重试')
    } finally {
      setIsPinning(false)
    }
  }

  
  const renderBreadcrumb = () => {
    // 如果是子目标，显示为：日期 › 父任务路径
    if (goal?.parentId && parentPath.length > 0) {
      return (
        <div className="c-goal-edit__breadcrumb">
          <span className="c-goal-edit__breadcrumb-current">
            {generateTimeRangeDisplay(goal, dateDisplayMode)}
          </span>
          <span className="c-goal-edit__breadcrumb-separator"> › </span>
          {parentPath.map((parent, index) => (
            <React.Fragment key={parent.id}>
              <span
                className="c-goal-edit__breadcrumb-item"
                onClick={() => onGoalSwitch?.(parent)}
                title={`${parent.title} (${generateTimeRangeDisplay(parent, dateDisplayMode)})`}
              >
                {parent.title}
              </span>
              {index < parentPath.length - 1 && (
                <span className="c-goal-edit__breadcrumb-separator"> › </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )
    }

    // 非子目标：仅显示日期
    return generateTimeRangeDisplay(goal!, dateDisplayMode)
  }

  const handleShare = () => {
    if (!goal) return
    const shareData = {
      title: goal.title,
      text: `Goal: ${goal.title}${goal.description ? '\n\n' + goal.description : ''}`,
      url: window.location.href
    }
    
    if (navigator.share) {
      navigator.share(shareData)
    } else {
      navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}`)
      alert('Goal details copied to clipboard!')
    }
  }

  const handleColorChange = async (color: string) => {
    if (!goal) return
    try {
      const updatedGoal: Partial<Goal> = { backgroundColor: color }
      await updateGoal(goal.id, updatedGoal)
      onGoalUpdated(updatedGoal)
      setShowColorPicker(false)
      setShowMoreMenu(false)
      showSuccess('颜色已更新', '目标颜色修改成功')
    } catch (error) {
      console.error('Failed to update goal color:', error)
      showError('更新失败', '无法修改目标颜色，请稍后重试')
    }
  }

  const handleAddSubGoal = () => {
    setIsAddingSubGoal(true)
    setShowMoreMenu(false)
    // 延迟聚焦，确保DOM已更新
    setTimeout(() => {
      newSubGoalInputRef.current?.focus()
    }, 100)
  }

  const handleCreateSubGoal = async () => {
    if (!goal || !newSubGoalTitle.trim()) return

    try {
      const newSubGoal = await createSubGoal(goal.id, {
        title: newSubGoalTitle.trim(),
        completed: false,
        childrenIds: [],
        horizon: goal.horizon // 继承父目标的时间地平线
      })

      // 更新本地子目标列表
      setSubGoals([...subGoals, newSubGoal])

      // 重置输入状态
      setNewSubGoalTitle('')
      setIsAddingSubGoal(false)

      // 显示成功通知
      showSuccess('添加成功', `子目标"${newSubGoal.title}"已创建`)
    } catch (error) {
      console.error('Failed to create subgoal:', error)
      showError('添加失败', '创建子目标失败，请稍后重试')
    }
  }

  const handleCancelAddSubGoal = () => {
    setIsAddingSubGoal(false)
    setNewSubGoalTitle('')
  }

  const handleSubGoalKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleCreateSubGoal()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCancelAddSubGoal()
    }
  }

  // 自动扩展textarea高度
  const autoResizeTextarea = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = 'auto'
    textarea.style.height = Math.max(120, textarea.scrollHeight) + 'px'
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value)
    autoResizeTextarea(e.target)
  }

  // 初始化textarea高度
  useEffect(() => {
    if (descriptionTextareaRef.current && isOpen) {
      // 延迟执行，确保DOM已更新
      setTimeout(() => {
        if (descriptionTextareaRef.current) {
          autoResizeTextarea(descriptionTextareaRef.current)
        }
      }, 100)
    }
  }, [isOpen, goal])

  if (!isOpen || !goal) return null

  if (isFocusMode) {
    return createPortal(
      <div className="c-goal-edit__focus-mode">
        <div className="c-goal-edit__focus-content">
          <div className="c-goal-edit__focus-header">
            <button
              className="c-goal-edit__focus-exit"
              onClick={() => setIsFocusMode(false)}
              title="Exit Focus Mode"
            >
              <BackIcon />
            </button>
          </div>
          <div className="c-goal-edit__focus-goal">
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="c-goal-edit__focus-title"
            />
            <textarea
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Add any notes or details..."
              className="c-goal-edit__focus-description"
            />
          </div>
        </div>
      </div>,
      document.body
    )
  }

  // 递归子目标组件 - 简化版（仅显示，不支持添加）
  const SubGoalItem = ({
    subGoal,
    level = 0,
    onUpdate,
    onDelete
  }: {
    subGoal: Goal;
    level?: number;
    onUpdate?: (goalId: string, updates: Partial<Goal>) => void;
    onDelete?: (goalId: string) => void;
  }) => {
    const [childSubGoals, setChildSubGoals] = useState<Goal[]>([])
    // 使用父组件的折叠状态，默认展开（不在 expandedSubGoals 集合中）
    const isExpanded = !expandedSubGoals.has(subGoal.id)
    
    // 加载子子目标
    const loadChildSubGoals = async () => {
      try {
        const children = await getChildGoals(subGoal.id)
        setChildSubGoals(children)
      } catch (error) {
        console.error('Failed to load child subgoals:', error)
        showError('加载失败', '无法加载子目标，请刷新重试')
      }
    }

    useEffect(() => {
      loadChildSubGoals()
    }, [subGoal.id])

    // 切换子目标完成状态
    const handleSubGoalToggle = async (goalId: string, completed: boolean) => {
      try {
        await updateGoal(goalId, { completed })
        // 更新本地状态
        if (goalId === subGoal.id) {
          const updatedSubGoal = { ...subGoal, completed }
          setSubGoals(subGoals.map(t => t.id === goalId ? updatedSubGoal : t))
          onUpdate?.(goalId, { completed })
        } else {
          // 更新子子目标
          setChildSubGoals(childSubGoals.map(t => t.id === goalId ? { ...t, completed } : t))
          onUpdate?.(goalId, { completed })
        }
      } catch (error) {
        console.error('Failed to update subgoal:', error)
        showError('更新失败', '无法更新子目标状态，请稍后重试')
      }
    }

    // 删除子目标
    const handleSubGoalDelete = async (goalId: string) => {
      if (!window.confirm('确定要删除这个子目标吗？')) return

      try {
        // 从父目标的childrenIds中移除
        if (goalId === subGoal.id) {
          const updatedChildrenIds = goal?.childrenIds.filter(id => id !== goalId) || []
          await updateGoal(goal?.id || '', { childrenIds: updatedChildrenIds })
          setSubGoals(subGoals.filter(t => t.id !== goalId))
          onDelete?.(goalId)
        } else {
          // 删除子子目标
          const updatedChildrenIds = subGoal.childrenIds.filter(id => id !== goalId)
          await updateGoal(subGoal.id, { childrenIds: updatedChildrenIds })
          setChildSubGoals(childSubGoals.filter(t => t.id !== goalId))
          onDelete?.(goalId)
        }
        showSuccess('删除成功', '子目标已删除')
      } catch (error) {
        console.error('Failed to delete subgoal:', error)
        showError('删除失败', '无法删除子目标，请稍后重试')
      }
    }
    
    return (
      <div className="c-subgoal__nested-container" style={{ marginLeft: `${level * 20}px` }}>
        <div className="c-subgoal">
          {childSubGoals.length > 0 ? (
            <button
              className="c-subgoal__expand-btn"
              onClick={() => toggleSubGoalExpanded(subGoal.id)}
              title={isExpanded ? "折叠" : "展开"}
            >
              {isExpanded ? <ExpandIcon /> : <CollapseIcon />}
            </button>
          ) : (
            <div className="c-subgoal__expand-placeholder"></div>
          )}
          
          <div className="c-subgoal__checkbox-container">
            <input
              type="checkbox"
              checked={subGoal.completed}
              onChange={(e) => handleSubGoalToggle(subGoal.id, e.target.checked)}
              className="c-subgoal__checkbox"
            />
          </div>
          
          <div className="c-subgoal__title-container">
            <span
              className={`c-subgoal__title ${subGoal.completed ? 'completed' : ''}`}
              onClick={() => onGoalSwitch?.(subGoal)}
              style={{ cursor: 'pointer' }}
            >
              {subGoal.title}
            </span>
          </div>
          
          <div className="c-subgoal__actions">
            <button
              className="c-subgoal__delete-btn"
              onClick={() => handleSubGoalDelete(subGoal.id)}
              title="删除子目标"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* 递归渲染子子目标 */}
        {isExpanded && childSubGoals.length > 0 && (
          <div className="c-subgoal__children">
            {childSubGoals.map(childSubGoal => (
              <SubGoalItem
                key={childSubGoal.id}
                subGoal={childSubGoal}
                level={level + 1}
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return createPortal(
    <div className="c-goal-edit__modal-overlay">
      <div className="c-goal-edit__modal" ref={modalRef}>
        {/* Header Bar */}
        <div className="c-goal-edit__header">
          <div className="c-goal-edit__header-left">
            <div className={`c-goal-edit__date-stamp ${goal?.parentId && parentPath.length > 0 ? 'c-goal-edit__breadcrumb-path' : ''}`}>
              {renderBreadcrumb()}
            </div>
          </div>
          <div className="c-goal-edit__header-right">
            <button
              className={`header-icon ${currentGoal?.isPinned ? 'active' : ''} ${isPinning ? 'loading' : ''}`}
              onClick={handlePin}
              disabled={isPinning}
              title={isPinning ? '处理中...' : (currentGoal?.isPinned ? "取消收藏" : "收藏目标")}
            >
              {isPinning ? (
                <span className="loading-spinner">⟳</span>
              ) : (
                // 收藏图标采用星形：未收藏为描边星，已收藏为实心星
                <FavoriteIcon variant={currentGoal?.isPinned ? 'solid' : 'stroke'} />
              )}
            </button>
            <button
              className="header-icon"
              onClick={() => setIsFocusMode(true)}
              title="Focus Mode"
            >
              <FocusIcon />
            </button>
            <button
              className="header-icon"
              onClick={onClose}
              title="Close"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="c-goal-edit__content">
          <div className="c-goal-edit__main">
            <div className="c-goal-edit__checkbox-container">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="c-goal-edit__checkbox-large"
              />
            </div>
            <div className="c-goal-edit__title-container">
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal title"
                className="c-goal-edit__title-input"
              />
            </div>
          </div>

          {/* Subgoals Section - Display Only */}
          <div className="c-subgoal-section">
            {subGoals.length > 0 && (
              <div className="c-subgoal-list">
                {subGoals.map((subGoal) => (
                  <SubGoalItem
                    key={subGoal.id}
                    subGoal={subGoal}
                    level={0}
                    onUpdate={(goalId, updates) => {
                      setSubGoals(subGoals.map(t =>
                        t.id === goalId ? { ...t, ...updates } : t
                      ));
                    }}
                    onDelete={(goalId) => {
                      setSubGoals(subGoals.filter(t => t.id !== goalId));
                    }}
                  />
                ))}
              </div>
            )}

            {/* Add SubGoal Input */}
            {isAddingSubGoal && (
              <div className="c-subgoal__add-container">
                <div className="c-subgoal__add-content">
                  <div className="c-subgoal__checkbox-container">
                    <div className="c-subgoal__checkbox-placeholder"></div>
                  </div>
                  <input
                    ref={newSubGoalInputRef}
                    type="text"
                    value={newSubGoalTitle}
                    onChange={(e) => setNewSubGoalTitle(e.target.value)}
                    onKeyDown={handleSubGoalKeyDown}
                    onBlur={handleCancelAddSubGoal}
                    placeholder="输入子目标标题..."
                    className="c-subgoal__input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Note Input Section */}
          <div className="c-goal-edit__note-section">
            <textarea
              ref={descriptionTextareaRef}
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Add a note..."
              className="c-goal-edit__note-textarea"
            />
          </div>
          
        </div>

        {/* Footer Toolbar */}
        <div className="c-goal-edit__footer">
          <div className="c-goal-edit__footer-left">
            <div className="c-goal-edit__toolbar">
              <div className="c-more-menu__container">
                <button
                  className="toolbar-icon"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  title="More Options"
                >
                  <MoreIcon />
                </button>
                {showMoreMenu && (
                  <div className="c-more-menu">
                    <button className="c-more-menu__item" onClick={handleDelete}>
                      <DeleteIcon /> Delete
                    </button>
                    <button
                      ref={colorPickerButtonRef}
                      className="c-more-menu__item"
                      onMouseEnter={() => setShowColorPicker(true)}
                      onMouseLeave={() => setShowColorPicker(false)}
                    >
                      <span className="c-more-menu__item-text"><ColorIcon /> Color</span>
                      <span className="c-more-menu__item-arrow"><CollapseIcon /></span>
                    </button>
                    <button className="c-more-menu__item" onClick={handleAddSubGoal}>
                      <AddIcon /> Add SubGoal
                    </button>

                    <GoalColorPicker
                      isVisible={showColorPicker}
                      isMenuOpen={showMoreMenu}
                      triggerRef={colorPickerButtonRef}
                      currentColor={goal?.backgroundColor}
                      onColorChange={handleColorChange}
                      onMouseEnter={() => setShowColorPicker(true)}
                      onMouseLeave={() => setShowColorPicker(false)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
