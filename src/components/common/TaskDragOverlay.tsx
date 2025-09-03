import React from 'react'
import { DragOverlay, DropAnimation } from '@dnd-kit/core'
import { Task } from '../../types'
import { TaskItem } from '../task/TaskItem'

export interface TaskDragOverlayProps {
  activeTask: Task | null
  dropAnimation?: DropAnimation
}

/**
 * 通用任务拖拽预览组件
 * 
 * 使用真实的TaskItem组件，通过CSS类名统一禁用所有交互，
 * 实现完全一致的视觉效果而无需修改TaskItem组件逻辑。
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
          className="drag-preview-container"
          style={{ 
            // 拖拽预览的特殊样式
            zIndex: 1000,
            cursor: 'grabbing',
            // 禁用所有交互的核心样式
            pointerEvents: 'none',
            userSelect: 'none',
            // 保持原始宽度，不限制
            width: 'auto',
            // 移除所有边框效果（包括子元素）
            border: 'none',
            outline: 'none'
          }}
        >
          <div style={{ 
            // 确保TaskItem内部也没有边框
            border: 'none',
            outline: 'none'
          }}>
            <TaskItem
              task={activeTask}
              onTaskUpdated={() => {}}
              showDate={false}
              level={0}
              onTaskSwitch={() => {}}
            />
          </div>
        </div>
      ) : null}
    </DragOverlay>
  )
}