import React, { useState, useEffect, useRef } from 'react'
import { Goal } from '../../types'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { useNotification } from '../../contexts/NotificationContext'
import { GoalColorPicker } from '../goal/GoalColorPicker'
import { generateTimeRangeDisplay } from '../../utils/timeRangeDisplay'
import {
  PinIcon,
  FocusIcon,
  CloseIcon,
  DeleteIcon,
  ColorIcon,
  AddIcon,
  MoreIcon,
  ExpandIcon,
  CollapseIcon,
  BackIcon,
  AdjustIcon,
  AttachIcon,
  EmbedIcon,
  MoveIcon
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

  const modalRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null)
  const colorPickerButtonRef = useRef<HTMLButtonElement>(null)
  const { favoriteItem, getGoalById, getChildGoals, updateGoal, toggleGoalPin, goals } = useData()
  const { dateDisplayMode } = useSettings()
  const { showSuccess, showError } = useNotification()

  // 🔥 关键修复：直接从最新的 goals 数组中获取目标，确保始终使用最新状态
  const currentGoal = goal ? goals.find(t => t.id === goal.id) || goal : goal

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
    }
  }, [goal, goal?.isPinned])  // 添加 isPinned 到依赖项，确保 pin 状态变化时更新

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
      setParentPath([])
    }
  }

  const loadSubGoals = async (goalId: string) => {
    try {
      const children = await getChildGoals(goalId)
      setSubGoals(children)
    } catch (error) {
      console.error('Failed to load subgoals:', error)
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
  }, [isOpen, isFocusMode, title, description, completed])

  const handleSave = () => {
    if (!goal) return

    const updatedGoal: Partial<Goal> = {
      title: title.trim() || 'Untitled',
      description: description.trim() || undefined,
      completed
    }

    onGoalUpdated(updatedGoal)
    onClose()
  }

  const handleDelete = () => {
    if (!goal) return
    onGoalDeleted(goal.id)
    onClose()
  }

  const handleFavorite = async () => {
    if (!goal) return
    try {
      await favoriteItem({
        type: 'goal',
        itemId: goal.id,
        title: goal.title,
        description: goal.description
      })
    } catch (error) {
      console.error('Failed to favorite goal:', error)
    }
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
    // 如果是子目标，显示可点击的面包屑路径
    if (goal?.parentId && parentPath.length > 0) {
      return (
        <div className="breadcrumb-container">
          {parentPath.map((parent, index) => (
            <React.Fragment key={parent.id}>
              <span 
                className="breadcrumb-item"
                onClick={() => onGoalSwitch?.(parent)}
                title={`${parent.title} (${generateTimeRangeDisplay(parent, dateDisplayMode)})`}
              >
                {parent.title}
              </span>
              {index < parentPath.length - 1 && (
                <span className="breadcrumb-separator"> › </span>
              )}
            </React.Fragment>
          ))}
          <span className="breadcrumb-separator"> › </span>
          <span className="breadcrumb-current">
            {generateTimeRangeDisplay(goal, dateDisplayMode)}
          </span>
        </div>
      )
    }
    
    // 根据目标的时间精度显示相应的时间范围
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
    } catch (error) {
      console.error('Failed to update goal color:', error)
    }
  }

  const handleAddSubGoal = () => {
    // TODO: 实现添加子目标功能
    // 可以显示一个子目标输入框或者导航到子目标创建界面
    setShowMoreMenu(false)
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
    return (
      <div className="timestripe-focus-mode">
        <div className="focus-mode-content">
          <div className="focus-mode-header">
            <button
              className="focus-mode-exit"
              onClick={() => setIsFocusMode(false)}
              title="Exit Focus Mode"
            >
              <BackIcon />
            </button>
          </div>
          <div className="focus-mode-goal">
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="focus-mode-title"
            />
            <textarea
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Add any notes or details..."
              className="focus-mode-description"
            />
          </div>
        </div>
      </div>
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
    const [expanded, setExpanded] = useState(true)
    
    // 加载子子目标
    const loadChildSubGoals = async () => {
      try {
        const children = await getChildGoals(subGoal.id)
        setChildSubGoals(children)
      } catch (error) {
        console.error('Failed to load child subgoals:', error)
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
      } catch (error) {
        console.error('Failed to delete subgoal:', error)
      }
    }
    
    return (
      <div className="subgoal-nested-container" style={{ marginLeft: `${level * 20}px` }}>
        <div className="subgoal-item">
          {childSubGoals.length > 0 ? (
            <button
              className="subgoal-expand-btn"
              onClick={() => setExpanded(!expanded)}
              title={expanded ? "折叠" : "展开"}
            >
              {expanded ? <ExpandIcon /> : <CollapseIcon />}
            </button>
          ) : (
            <div className="subgoal-expand-placeholder"></div>
          )}
          
          <div className="subgoal-checkbox-container">
            <input
              type="checkbox"
              checked={subGoal.completed}
              onChange={(e) => handleSubGoalToggle(subGoal.id, e.target.checked)}
              className="subgoal-checkbox"
            />
          </div>
          
          <div className="subgoal-title-container">
            <span
              className={`subgoal-title ${subGoal.completed ? 'completed' : ''}`}
              onClick={() => onGoalSwitch?.(subGoal)}
              style={{ cursor: 'pointer' }}
            >
              {subGoal.title}
            </span>
          </div>
          
          <div className="subgoal-actions">
            <button
              className="subgoal-delete-btn"
              onClick={() => handleSubGoalDelete(subGoal.id)}
              title="删除子目标"
            >
              <CloseIcon />
            </button>
          </div>
        </div>
        
        {/* 递归渲染子子目标 */}
        {expanded && childSubGoals.length > 0 && (
          <div className="subgoal-children">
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

  return (
    <div className="timestripe-modal-overlay">
      <div className="timestripe-modal" ref={modalRef}>
        {/* Header Bar */}
        <div className="timestripe-header">
          <div className="header-left">
            <div className={`date-stamp ${goal?.parentId && parentPath.length > 0 ? 'breadcrumb-path' : ''}`}>
              {renderBreadcrumb()}
            </div>
          </div>
          <div className="header-right">
            <button
              className={`header-icon ${currentGoal?.isPinned ? 'active' : ''} ${isPinning ? 'loading' : ''}`}
              onClick={handlePin}
              disabled={isPinning}
              title={isPinning ? '处理中...' : (currentGoal?.isPinned ? "取消收藏" : "收藏目标")}
            >
              {isPinning ? (
                <span className="loading-spinner">⟳</span>
              ) : (
                <PinIcon />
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
        <div className="timestripe-content">
          <div className="goal-main">
            <div className="goal-checkbox-container">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="goal-checkbox-large"
              />
            </div>
            <div className="goal-title-container">
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal title"
                className="goal-title-large"
              />
            </div>
          </div>

          {/* Subgoals Section - Display Only */}
          <div className="subgoals-section">
            {subGoals.length > 0 && (
              <div className="subgoals-list">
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
          </div>

          {/* Note Input Section */}
          <div className="note-input-section">
            <textarea
              ref={descriptionTextareaRef}
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Add a note..."
              className="note-textarea"
            />
          </div>
        </div>

        {/* Footer Toolbar */}
        <div className="timestripe-footer">
          <div className="footer-left">
            <div className="icon-toolbar">
              <div className="more-menu-container">
                <button 
                  className="toolbar-icon"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  title="More Options"
                >
                  <MoreIcon />
                </button>
                {showMoreMenu && (
                  <div className="more-menu">
                    <button className="menu-item" onClick={handleDelete}>
                      <DeleteIcon /> Delete
                    </button>
                    <button 
                      ref={colorPickerButtonRef}
                      className="menu-item"
                      onMouseEnter={() => setShowColorPicker(true)}
                      onMouseLeave={() => setShowColorPicker(false)}
                    >
                      <span className="menu-item-text"><ColorIcon /> Color</span>
                      <span className="menu-item-arrow"><CollapseIcon /></span>
                    </button>
                    <button className="menu-item" onClick={handleAddSubGoal}>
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
              <button className="toolbar-icon" title="Adjust Horizon">
                <AdjustIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Attach File">
                <AttachIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Embed Content">
                <EmbedIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Move to...">
                <MoveIcon size="small" />
              </button>
            </div>
          </div>
          <div className="footer-right">
            <button className="share-button" onClick={handleShare}>
              Share
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}