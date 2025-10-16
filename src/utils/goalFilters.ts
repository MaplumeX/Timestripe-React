import { Goal } from '../types'
import { isToneId } from './colors'
import { GoalFilters } from '../contexts/SettingsContext'

// 应用全局目标筛选（完成状态 + 背景颜色：仅 tone 与 none）
export const applyGoalFilters = (goals: Goal[], filters: GoalFilters): Goal[] => {
  if (!goals || goals.length === 0) return goals

  const { completion, colors } = filters

  // 若未选择颜色（空数组），则不过滤颜色
  const filterByColor = (goal: Goal): boolean => {
    if (!colors || colors.length === 0) return true

    const color = goal.backgroundColor || ''
    // 'none' 匹配未设置颜色
    if (colors.includes('none') && !color) return true
    // tone id 直接匹配
    if (color && isToneId(color) && colors.includes(color)) return true
    return false
  }

  const filterByCompletion = (goal: Goal): boolean => {
    switch (completion) {
      case 'completed':
        return !!goal.completed
      case 'pending':
        return !goal.completed
      default:
        return true
    }
  }

  return goals.filter((g) => filterByColor(g) && filterByCompletion(g))
}
