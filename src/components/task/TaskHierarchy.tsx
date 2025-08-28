import React from 'react'
import { Task } from '../../types'

// Forward declaration for TaskItem to avoid circular dependency
interface TaskItemComponent {
  (props: {
    task: Task
    onTaskUpdated?: () => void
    showDate?: boolean
    level?: number
    onTaskSwitch?: (task: Task) => void
  }): React.ReactElement | null
}

interface TaskHierarchyProps {
  hasChildren: boolean
  showChildren: boolean
  childTasks: Task[]
  loading: boolean
  onToggleVisibility: () => void
  
  // 子任务渲染相关
  TaskItemComponent: TaskItemComponent
  onTaskUpdated?: () => void
  showDate?: boolean
  level: number
  onTaskSwitch?: (task: Task) => void
  
  // 添加子任务相关
  showAddSubTaskInput: boolean
  // onAddSubTask: (title: string) => Promise<Task | null> // 暂时注释
  TaskInputComponent: React.ComponentType<{
    onTaskCreated?: () => void
    placeholder?: string
    parentTaskId?: string
    horizon?: 'days' | 'weeks' | 'months' | 'years'
    level?: number
    autoExpand?: boolean
  }>
  parentTaskId: string
  horizon: 'hours' | 'days' | 'weeks' | 'months' | 'years'
}

export const TaskHierarchy: React.FC<TaskHierarchyProps> = React.memo(({
  hasChildren,
  showChildren,
  childTasks,
  loading,
  onToggleVisibility,
  TaskItemComponent,
  onTaskUpdated,
  showDate,
  level,
  onTaskSwitch,
  showAddSubTaskInput,
  // _onAddSubTask, // 暂时注释
  TaskInputComponent,
  parentTaskId,
  horizon
}) => {
  return (
    <>
      {/* 层级控制按钮 */}
      <div className="task-hierarchy-controls">
        {hasChildren ? (
          <button
            onClick={onToggleVisibility}
            className="hierarchy-toggle"
            title={showChildren ? 'Collapse subtasks' : 'Expand subtasks'}
            type="button"
            aria-expanded={showChildren}
            disabled={loading}
          >
            {loading ? '⏳' : showChildren ? '▼' : '▶'}
          </button>
        ) : (
          <div className="hierarchy-spacer" />
        )}
      </div>

      {/* 子任务列表 */}
      {(showChildren || showAddSubTaskInput) && (
        <div className="child-tasks">
          {showChildren && childTasks.map((childTask) => (
            <TaskItemComponent
              key={childTask.id}
              task={childTask}
              onTaskUpdated={onTaskUpdated}
              showDate={showDate}
              level={level + 1}
              onTaskSwitch={onTaskSwitch}
            />
          ))}
          
          {/* 添加子任务输入框 */}
          {showAddSubTaskInput && (
            <TaskInputComponent
              onTaskCreated={() => {
                onTaskUpdated?.()
              }}
              placeholder="Add a subtask..."
              parentTaskId={parentTaskId}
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

TaskHierarchy.displayName = 'TaskHierarchy'