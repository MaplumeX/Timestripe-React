import React from 'react'
import { YearlyStats } from '../../../services/InsightService'
import { YearStatsChart } from './YearStatsChart'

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