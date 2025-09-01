import React from 'react'
import { DragOverlay, DropAnimation } from '@dnd-kit/core'
import { Task } from '../../types'

export interface TaskDragOverlayProps {
  activeTask: Task | null
  dropAnimation?: DropAnimation
}

/**
 * 通用任务拖拽预览组件
 * 
 * 提供统一的任务拖拽视觉反馈，包括：
 * - 任务基本信息显示
 * - 拖拽状态样式
 * - 统一的拖拽动画
 * - 任务背景色保持
 * 
 * 替代之前在每个View组件中重复的DragOverlay代码
 * 
 * @param props 拖拽预览属性
 */
export const TaskDragOverlay: React.FC<TaskDragOverlayProps> = ({
  activeTask,
  dropAnimation
}) => {
  return (
    <DragOverlay dropAnimation={dropAnimation}>
      {activeTask ? (
        <div 
          className="task-item" 
          style={{ 
            padding: '6px 1px',
            backgroundColor: activeTask.backgroundColor || '#f1f3f4',
            border: '1px solid transparent',
            borderRadius: '6px',
            cursor: 'grabbing',
            display: 'flex',
            alignItems: 'flex-start',
            minWidth: '200px',
            boxSizing: 'border-box',
            '--task-bg-color': activeTask.backgroundColor || 'transparent',
            // 拖拽时的特殊样式
            opacity: 0.9,
            transform: 'rotate(2deg)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
            zIndex: 1000
          } as React.CSSProperties}
        >
          {/* 拖拽句柄区域 */}
          <div 
            className="drag-handle" 
            style={{ 
              opacity: 1, 
              color: '#374151',
              cursor: 'grabbing',
              fontSize: '12px',
              lineHeight: '14px',
              padding: '0 4px',
              userSelect: 'none'
            }}
          >
            ⋮⋮
          </div>

          {/* 层级控制占位 */}
          <div className="task-hierarchy-controls">
            <div className="hierarchy-spacer" style={{ width: '16px' }} />
          </div>

          {/* 复选框 */}
          <div className="task-checkbox" style={{ marginRight: '8px' }}>
            <input
              type="checkbox"
              checked={activeTask.completed}
              readOnly
              style={{ 
                pointerEvents: 'none',
                cursor: 'grabbing'
              }}
            />
          </div>
        
          {/* 任务内容 */}
          <div className="task-content" style={{ 
            cursor: 'grabbing',
            flex: 1,
            userSelect: 'none'
          }}>
            <div 
              className="task-title" 
              style={{
                fontSize: '14px',
                fontWeight: activeTask.completed ? 'normal' : '500',
                textDecoration: activeTask.completed ? 'line-through' : 'none',
                color: activeTask.completed ? '#6b7280' : '#1f2937',
                marginBottom: activeTask.description ? '4px' : '0'
              }}
            >
              {activeTask.title}
            </div>
            {activeTask.description && (
              <div 
                className="task-description" 
                style={{
                  fontSize: '12px',
                  color: '#6b7280',
                  lineHeight: '1.4',
                  textDecoration: activeTask.completed ? 'line-through' : 'none'
                }}
              >
                {activeTask.description}
              </div>
            )}
          </div>

          {/* 任务优先级指示器（如果有） */}
          {activeTask.priority && activeTask.priority !== 'normal' && (
            <div 
              className="task-priority-indicator"
              style={{
                width: '3px',
                backgroundColor: activeTask.priority === 'high' ? '#ef4444' : 
                                activeTask.priority === 'urgent' ? '#dc2626' : '#f59e0b',
                borderRadius: '2px',
                marginLeft: '4px',
                alignSelf: 'stretch'
              }}
            />
          )}
        </div>
      ) : null}
    </DragOverlay>
  )
}