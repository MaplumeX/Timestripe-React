/**
 * 组件：HorizonsDashboard
 * 职责：时间地平线（天/周/月/年）总览仪表板与单视图切换容器。
 * 架构要点：
 * - 状态来源：DataContext（目标数据）、SettingsContext（排序/筛选）。
 * - 拖拽：@dnd-kit 上下文，由 useViewDragHandling 统一处理拖拽生命周期与预览。
 * - 排序：通过 useHorizonsSortHandling 与 SettingsContext 对接，保证视图/列排序一致性。
 * - 过滤：applyGoalFilters 结合 matchesTimeContext，先按时间再按用户过滤。
 * 关键交互：
 * - 导航（上一/今日/下一）带时间边界限制，避免越界。
 * - 列内/跨列拖拽，目标更新与 UI 预览解耦。
 * 性能：
 * - useMemo 缓存容器 ID、容器目标与时间切片，减少重复计算。
 * - 精确依赖列表，避免级联渲染。
 */
import React, { useState, useMemo, useCallback, useEffect } from 'react'
import {
  DndContext,
  closestCorners,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { ActiveView, Goal } from '../../types'
import { SortType } from '../../utils/goalSorting'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { DaysView } from './DaysView'
import { WeeksView } from './WeeksView'
import { MonthsView } from './MonthsView'
import { YearsView } from './YearsView' 
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { generateContainerIds } from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/goalTimeUtils'
import { sortGoalsByField } from '../../utils/goalSorting'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { TIME_NAVIGATION } from '../../constants/viewConstants'
import { applyGoalFilters } from '../../utils/goalFilters'
import { GoalFilterFab } from '../common/GoalFilterFab'
import { 
  addDaysWithBoundary, 
  addMonthsWithBoundary, 
  addYearsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

/**
 * HorizonsDashboard 组件入参
 * @property activeView 当前激活视图：dashboard/days/weeks/months/years
 */
interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { dayGoals, weekGoals, monthGoals, yearGoals, updateGoal, refreshData } = useData()
  const { columnSortStates, updateColumnSort, goalFilters } = useSettings()
  const [currentDate, setCurrentDate] = useState(() => new Date())
  
  
  // 构建各时间粒度的导航行为与禁用态（受边界规则约束）
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'day')

    return {
      day: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: todayDisabled
      },
      week: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -7)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 7)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'week')
      },
      month: {
        goToPrev: () => setCurrentDate(prev => addMonthsWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addMonthsWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'month')
      },
      year: {
        goToPrev: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), -1)),
        goToNext: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'year')
      },
      goToToday: () => setCurrentDate(new Date())
    }
  }, [currentDate])

  // 基于当前日期生成四列容器 ID（确保 DnD 路由唯一可识别）
  const containerIds = useMemo(() => {
    const ids = generateContainerIds(currentDate)
    return ids
  }, [currentDate])

  // 聚合每列展示用目标：时间匹配 → 用户过滤 → 列排序
  const containerGoals = useMemo(() => {
    const goals: Record<string, Goal[]> = {}
    
    const dayGoalsFiltered = dayGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'day'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedDayGoals = sortGoalsByField(dayGoalsFiltered, columnSortStates.day.type, columnSortStates.day.direction)
    goals[containerIds.day] = sortedDayGoals
    
    const weekGoalsFiltered = weekGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'week'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedWeekGoals = sortGoalsByField(weekGoalsFiltered, columnSortStates.week.type, columnSortStates.week.direction)
    goals[containerIds.week] = sortedWeekGoals
    
    const monthGoalsFiltered = monthGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'month'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedMonthGoals = sortGoalsByField(monthGoalsFiltered, columnSortStates.month.type, columnSortStates.month.direction)
    goals[containerIds.month] = sortedMonthGoals
    
    const yearGoalsFiltered = yearGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'year'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedYearGoals = sortGoalsByField(yearGoalsFiltered, columnSortStates.year.type, columnSortStates.year.direction)
    goals[containerIds.year] = sortedYearGoals
    
    return goals
  }, [dayGoals, weekGoals, monthGoals, yearGoals, currentDate, containerIds, columnSortStates, goalFilters])

  // 给拖拽/排序处理传递的时间切片（用于判定上下文与目标更新）
  const timeSlices = useMemo(() => [
    { id: 'day', containerId: containerIds.day, date: new Date(currentDate), label: '日' },
    { id: 'week', containerId: containerIds.week, date: new Date(currentDate), label: '周' },  
    { id: 'month', containerId: containerIds.month, date: new Date(currentDate), label: '月' },
    { id: 'year', containerId: containerIds.year, date: new Date(currentDate), label: '年' }
  ], [containerIds, currentDate])

  // 将列名映射为容器 ID，供排序/拖拽逻辑定位目标列表
  const getContainerIdForColumn = useCallback((columnType: string) => {
    return containerIds[columnType as keyof typeof containerIds]
  }, [containerIds])

  const {
    previewContainerGoals,
    activeGoal,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  } = useViewDragHandling({
    containerGoals,
    updateGoal,
    refreshData,
    timeSlices,
    currentDate,
    viewType: 'dashboard',
    updateColumnSort
  })

  // 统一排序入口，将列交互映射到全局列排序状态
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateColumnSort(columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'Dashboard'
  })

  // DnD 传感器：指针 + 键盘（可访问性）
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 仪表板：四列布局 + 拖拽覆盖层
  const renderDashboardView = () => (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="horizons-dashboard">
        <div className="dashboard-columns">
          <DayColumn 
            referenceDate={currentDate}
            containerId={containerIds.day}
            onPrev={navigation.day.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.day.goToNext}
            prevDisabled={navigation.day.isPrevDisabled}
            nextDisabled={navigation.day.isNextDisabled}
            todayDisabled={navigation.day.isTodayDisabled}
            sortType={columnSortStates.day.type}
            sortDirection={columnSortStates.day.direction}
            onSortChange={(sortType, direction) => handleSortChange('day', sortType, direction)}
            goals={previewContainerGoals[containerIds.day]}
          />
          <WeekColumn 
            referenceDate={currentDate}
            containerId={containerIds.week}
            onPrev={navigation.week.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.week.goToNext}
            prevDisabled={navigation.week.isPrevDisabled}
            nextDisabled={navigation.week.isNextDisabled}
            todayDisabled={navigation.week.isTodayDisabled}
            sortType={columnSortStates.week.type}
            sortDirection={columnSortStates.week.direction}
            onSortChange={(sortType, direction) => handleSortChange('week', sortType, direction)}
            goals={previewContainerGoals[containerIds.week]}
          />
          <MonthColumn 
            referenceDate={currentDate}
            containerId={containerIds.month}
            onPrev={navigation.month.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.month.goToNext}
            prevDisabled={navigation.month.isPrevDisabled}
            nextDisabled={navigation.month.isNextDisabled}
            todayDisabled={navigation.month.isTodayDisabled}
            sortType={columnSortStates.month.type}
            sortDirection={columnSortStates.month.direction}
            onSortChange={(sortType, direction) => handleSortChange('month', sortType, direction)}
            goals={previewContainerGoals[containerIds.month]}
          />
          <YearColumn 
            referenceDate={currentDate}
            containerId={containerIds.year}
            onPrev={navigation.year.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.year.goToNext}
            prevDisabled={navigation.year.isPrevDisabled}
            nextDisabled={navigation.year.isNextDisabled}
            todayDisabled={navigation.year.isTodayDisabled}
            sortType={columnSortStates.year.type}
            sortDirection={columnSortStates.year.direction}
            onSortChange={(sortType, direction) => handleSortChange('year', sortType, direction)}
            goals={previewContainerGoals[containerIds.year]}
          />
        </div>
      </div>
      <GoalDragOverlay 
        activeGoal={activeGoal}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )

  // 单视图：根据 activeView 渲染对应视图
  const renderSingleView = () => {
    switch (activeView) {
      case 'days':
        return <DaysView />
      case 'weeks':
        return <WeeksView />
      case 'months':
        return <MonthsView />
      case 'years':
        return <YearsView />
      default:
        return renderDashboardView()
    }
  }

  return (
    <div className="content-body">
      {activeView === 'dashboard' ? renderDashboardView() : renderSingleView()}
      <GoalFilterFab />
    </div>
  )
}
