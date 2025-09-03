import React from 'react'
import { DragOverlay, DropAnimation } from '@dnd-kit/core'
import { Task } from '../../types'
import { TaskItem } from '../task/TaskItem'
import { getGlobalCollapseState } from '../../hooks/task/useTaskCollapseState'

export interface TaskDragOverlayProps {
  activeTask: Task | null
  dropAnimation?: DropAnimation
  // 可选：外部传入的折叠状态映射（用于特殊场景）
  collapseStateMap?: Map<string, boolean>
}

/**
 * 通用任务拖拽预览组件
 * 
 * 使用真实的TaskItem组件，确保拖拽预览与原始任务保持完全一致的视觉效果，
 * 包括折叠状态、层级显示等。通过CSS禁用所有交互功能。
 * 
 * 关键特性：
 * - 折叠状态同步：预览中的子任务显示/隐藏状态与原始任务一致
 * - 完全禁用交互：所有点击、编辑、菜单操作都被禁用
 * - 视觉一致性：使用相同的TaskItem组件确保样式完全一致
 * 
 * @param props 拖拽预览属性
 */
export const TaskDragOverlay: React.FC<TaskDragOverlayProps> = ({
  activeTask,
  dropAnimation,
  collapseStateMap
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
            {/* 
              TaskItem会自动从全局状态获取折叠状态，
              确保预览中的子任务显示/隐藏与原始任务一致
            */}
            <TaskItem
              task={activeTask}
              onTaskUpdated={() => {}} // 禁用更新回调
              showDate={false}
              level={0}
              onTaskSwitch={() => {}} // 禁用任务切换
            />
          </div>
        </div>
      ) : null}
    </DragOverlay>
  )
}