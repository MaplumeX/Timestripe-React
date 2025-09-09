import React from 'react'
import { MonthlyStats } from '../../../services/InsightService'
import { MonthStatsChart } from './MonthStatsChart'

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