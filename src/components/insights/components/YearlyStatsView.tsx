/**
 * 组件：YearlyStatsView
 * 职责：按年展示 12 个月的汇总图表网格，每年由 YearStatsChart 负责渲染。
 * 设计：
 * - 空态：数据为空时渲染空态提示。
 * - 组合：容器映射数据到 YearStatsChart，不做额外计算。
 */
import React from 'react'
import { YearlyStats } from '../../../services/InsightService'
import { YearStatsChart } from './YearStatsChart'

/**
 * YearlyStatsView 组件入参
 * @property data 年度统计列表（每项包含 12 个月的完成/未完成与总数）。
 */
interface YearlyStatsViewProps {
  data: YearlyStats[]
}

export const YearlyStatsView: React.FC<YearlyStatsViewProps> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="yearly-stats-view">
        <div className="yearly-stats-empty">
          <p>暂无年统计数据</p>
        </div>
      </div>
    )
  }

  return (
    <div className="yearly-stats-view">
      <div className="yearly-stats-grid">
        {data.map((yearData) => (
          <YearStatsChart
            key={yearData.year}
            yearData={yearData}
          />
        ))}
      </div>
    </div>
  )
}
