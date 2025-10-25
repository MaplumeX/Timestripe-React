/**
 * 模块聚合：goal 相关 Hook 的对外导出
 * 说明：统一导出行动/层级/折叠/定位/状态/数据优化/缓存等 Hook，便于按需引用。
 */
export { useGoalActions } from './useGoalActions'
export { useGoalHierarchy } from './useGoalHierarchy'
export { useGoalCollapseState, getGlobalCollapseState } from './useGoalCollapseState'
export { useMenuPosition, useColorPickerPosition } from './useMenuPosition'
export { useGoalState } from './useGoalState'
export type { GoalUIState } from './useGoalState'
export { useOptimizedGoalUpdates, useGoalFilters, useGoalSelectors, useDebouncedUpdates } from './useOptimizedUpdates'
export { useOptimizedData } from './useOptimizedData'
export { useGoalCache } from './useGoalCache'
