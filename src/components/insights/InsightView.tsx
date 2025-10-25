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
