import { useState, useEffect, useMemo, useCallback } from 'react'
import { useData } from '../contexts/DataContext'
import { insightService, MonthlyStats, YearlyStats, ActivityHeatmap } from '../services/InsightService'

export interface InsightData {
  monthlyStats: MonthlyStats[]
  yearlyStats: YearlyStats[]
  activityHeatmap: ActivityHeatmap | null
  loading: boolean
  error: string | null
}

export const useInsightData = () => {
  const { 
    tasks, 
    loading: tasksLoading,
    activeWorkspaceId
  } = useData()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 生成月统计数据 - 缓存优化
  const monthlyStats = useMemo(() => {
    if (!activeWorkspaceId || tasks.length === 0) return []
    
    return insightService.generateMonthlyStats(tasks, activeWorkspaceId)
  }, [tasks, activeWorkspaceId])

  // 生成年统计数据 - 缓存优化
  const yearlyStats = useMemo(() => {
    if (!activeWorkspaceId || tasks.length === 0) return []
    
    return insightService.generateYearlyStats(tasks, activeWorkspaceId)
  }, [tasks, activeWorkspaceId])

  // 生成任务活动热力图 - 缓存优化
  const activityHeatmap = useMemo(() => {
    if (!activeWorkspaceId || tasks.length === 0) return null
    
    return insightService.generateActivityHeatmap(tasks, activeWorkspaceId)
  }, [tasks, activeWorkspaceId])

  // 手动刷新数据 - 节流优化
  const refreshData = useCallback(async () => {
    // 统计数据自动通过useMemo刷新，无需额外操作
    setError(null)
  }, [])

  // 计算汇总的加载状态
  const totalLoading = useMemo(() => {
    return tasksLoading || loading
  }, [tasksLoading, loading])

  return {
    monthlyStats,
    yearlyStats,
    activityHeatmap,
    loading: totalLoading,
    error,
    refreshData
  }
}

// 实时更新Hook，用于监听数据变化并自动刷新统计
export const useRealTimeInsights = () => {
  const insightData = useInsightData()
  const { tasks, activeWorkspaceId } = useData()
  
  // 监听任务和工作空间变化，自动刷新数据
  useEffect(() => {
    // 当任务数据或工作空间发生变化时，统计数据会通过useMemo自动重新计算
    // 这里可以添加额外的实时更新逻辑，比如WebSocket监听
  }, [tasks, activeWorkspaceId])

  return insightData
}