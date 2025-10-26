/**
 * 组件：InsightView
 * 职责：洞察总览容器，汇总与编排实时统计（活动热力图、月/年统计）。
 * 架构要点：
 * - 数据来源：useRealTimeInsights Hook 统一聚合 loading/error 与三类数据集。
 * - 视图组合：ActivityHeatmapView（活动密度）/MonthlyStatsView（按月周汇总）/YearlyStatsView（按年按月汇总）。
 * - 空/错态：容器内负责基础的加载与错误态分支，子组件处理空数据。
 * 性能：
 * - 纯展示容器，避免在此做派生计算；重用子组件内部 memo 与简化渲染。
 */
import React from 'react'
import { useRealTimeInsights } from '../../hooks/useInsightData'
import { ActivityHeatmapView } from './components/ActivityHeatmapView'
import { MonthlyStatsView } from './components/MonthlyStatsView'
import { YearlyStatsView } from './components/YearlyStatsView'
import './InsightView.scss'

export const InsightView: React.FC = () => {
  const {
    activityHeatmap,
    monthlyStats,
    yearlyStats,
    loading,
    error
  } = useRealTimeInsights()

  if (loading) {
    return (
      <div className="insight-view">
        <div className="insight-loading">
          <div className="loading-spinner">加载中...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="insight-view">
        <div className="insight-error">
          <p>数据加载失败: {error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="insight-view">
      <header className="insight-header">
        <h1>数据洞察</h1>
        <p>工作空间目标统计与分析</p>
      </header>

      <main className="insight-content">
        <h2>目标活动热力图</h2>
        <ActivityHeatmapView data={activityHeatmap} />
        
        <h2>月统计数据分析</h2>
        <MonthlyStatsView data={monthlyStats} />
        
        <h2>年统计数据分析</h2>
        <YearlyStatsView data={yearlyStats} />
      </main>
    </div>
  )
}
