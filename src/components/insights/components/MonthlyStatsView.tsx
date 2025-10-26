/**
 * 组件：MonthlyStatsView
 * 职责：按月展示周维度汇总图表的网格视图，每月由 MonthStatsChart 负责渲染。
 * 设计：
 * - 空态：数据为空时渲染空态提示，避免空图表。
 * - 组合：将数据逐月映射为 MonthStatsChart，容器自身不做派生计算。
 */
import React from 'react'
import { MonthlyStats } from '../../../services/InsightService'
import { MonthStatsChart } from './MonthStatsChart'

/**
 * MonthlyStatsView 组件入参
 * @property data 月度统计列表（每项包含 4 周的完成/未完成与总数）。
 */
interface MonthlyStatsViewProps {
  data: MonthlyStats[]
}

export const MonthlyStatsView: React.FC<MonthlyStatsViewProps> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="monthly-stats-view">
        <div className="monthly-stats-empty">
          <p>暂无月统计数据</p>
        </div>
      </div>
    )
  }

  return (
    <div className="monthly-stats-view">
      <div className="monthly-stats-grid">
        {data.map((monthData) => (
          <MonthStatsChart
            key={monthData.month}
            monthData={monthData}
          />
        ))}
      </div>
    </div>
  )
}
