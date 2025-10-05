import React from 'react'
import { DragOverlay, DropAnimation } from '@dnd-kit/core'
import { Goal } from '../../types'
import { GoalItem } from '../goal/GoalItem'

export interface GoalDragOverlayProps {
  activeGoal: Goal | null
  dropAnimation?: DropAnimation
}

/**
 * 通用目标拖拽预览组件
 * 
 * 使用真实的GoalItem组件，确保拖拽预览与原始目标保持完全一致的视觉效果，
 * 包括折叠状态、层级显示等。通过CSS禁用所有交互功能。
 * 
 * 关键特性：
 * - 折叠状态同步：预览中的子目标显示/隐藏状态与原始目标一致
 * - 完全禁用交互：所有点击、编辑、菜单操作都被禁用
 * - 视觉一致性：使用相同的GoalItem组件确保样式完全一致
 * 
 * @param props 拖拽预览属性
 */
export const GoalDragOverlay: React.FC<GoalDragOverlayProps> = ({
  activeGoal,
  dropAnimation
}) => {
  return (
    <DragOverlay dropAnimation={dropAnimation}>
      {activeGoal ? (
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
          <div 
            className="drag-preview-goal-container"
            style={{ 
              // 确保GoalItem内部也没有边框
              border: 'none',
              outline: 'none'
            }}
          >
            {/* 
              GoalItem会自动从全局状态获取折叠状态，
              确保预览中的子目标显示/隐藏与原始目标一致
            */}
            <GoalItem
              goal={activeGoal}
              onGoalUpdated={() => {}} // 禁用更新回调
              showDate={false}
              level={0}
              onGoalSwitch={() => {}} // 禁用目标切换
            />
          </div>
        </div>
      ) : null}
    </DragOverlay>
  )
}