import React from 'react'
import { YearlyStats } from '../../../services/InsightService'
import { MonthlyBar } from './MonthlyBar'

interface YearStatsChartProps {
  yearData: YearlyStats
}

// 图表配置常量
const CHART_CONFIG = {
  BAR_HEIGHT: 120,
  BAR_WIDTH: 20,        // 比周统计稍窄，因为需要容纳12个月
  BAR_GAP: 8,           // 间距也相应缩小
  CHART_PADDING: 40,
  CHART_BOTTOM_SPACE: 60
} as const

export const YearStatsChart: React.FC<YearStatsChartProps> = ({ yearData }) => {
  const chartWidth = 12 * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP) - CHART_CONFIG.BAR_GAP + CHART_CONFIG.CHART_PADDING
  const chartHeight = CHART_CONFIG.BAR_HEIGHT + CHART_CONFIG.CHART_BOTTOM_SPACE
  
  // 计算最大值用于标准化高度
  const maxValue = Math.max(...yearData.months.map(month => month.total), 1)
  
  // 计算年度总计数据
  const yearTotals = yearData.months.reduce((acc, month) => ({
    completed: acc.completed + month.completed,
    pending: acc.pending + month.pending,
    total: acc.total + month.total
  }), { completed: 0, pending: 0, total: 0 })
  
  // 计算完成率（百分比，保留一位小数）
  const completionRate = yearTotals.total > 0 
    ? ((yearTotals.completed / yearTotals.total) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="year-stats-chart">
      <svg 
        width={chartWidth} 
        height={chartHeight} 
        className="year-chart-svg"
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        {/* 渲染12个月的柱状图 */}
        {yearData.months.map((month, index) => {
          const x = 20 + index * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP)
          
          return (
            <MonthlyBar
              key={month.monthLabel}
              month={month}
              maxValue={maxValue}
              barHeight={CHART_CONFIG.BAR_HEIGHT}
              barWidth={CHART_CONFIG.BAR_WIDTH}
              x={x}
            />
          )
        })}
      </svg>
      
      {/* 年份标签 */}
      <div className="year-label">
        {yearData.year}年
      </div>
      
      {/* 完成数显示 */}
      <div className="year-completed-count">
        已完成 {yearTotals.completed}/{yearTotals.total}
      </div>
      
      {/* 完成率显示 */}
      <div className="year-completion-rate">
        完成率 {completionRate}%
      </div>
    </div>
  )
}