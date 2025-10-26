/**
 * 组件：HeatmapGrid
 * 职责：以周为列、星期为行的日活动热力图网格渲染，包含顶部月份带与左侧周内日标签。
 * 算法要点：
 * - 按 weekIndex 将活动天分组为周列，缺失日期补空单元格占位。
 * - 依据数据区间生成月份标签，计算各月跨越的周数作为宽度，以保证指示与网格对齐。
 * 可配置：
 * - cellSize 支持格子大小缩放，联动标签与布局宽高。
 */
import React from 'react'
import { ActivityHeatmap } from '../../../services/InsightService'
import { HeatmapCell } from './HeatmapCell'

/**
 * HeatmapGrid 组件入参
 * @property data 热力数据（包含时间区间、周序与每日强度）。
 * @property cellSize 单元格像素边长，影响整体布局尺寸。
 */
interface HeatmapGridProps {
  data: ActivityHeatmap
  cellSize?: number
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({ 
  data, 
  cellSize = 12 
}) => {
  const groupByWeek = () => {
    const weeks: Array<Array<typeof data.data[0]>> = []

    const maxWeekIndex = Math.max(...data.data.map(d => d.weekIndex))
    const totalWeeks = maxWeekIndex + 1

    for (let i = 0; i < totalWeeks; i++) {
      weeks[i] = []
    }

    data.data.forEach(dayData => {
      weeks[dayData.weekIndex].push(dayData)
    })

    return weeks
  }

  const generateMonthLabels = () => {
    const labels: { label: string; width: number }[] = []
    const startDate = new Date(data.startDate)
    const endDate = new Date(data.endDate)

    const currentDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1)

    while (currentDate <= endDate) {
      const monthStart = new Date(currentDate)
      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)

      const monthStartWeek = Math.floor((monthStart.getTime() - data.startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))
      const monthEndWeek = Math.floor((monthEnd.getTime() - data.startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))
      const weeksInMonth = Math.max(1, monthEndWeek - monthStartWeek + 1)

      const month = currentDate.getMonth() + 1
      const year = currentDate.getFullYear()
      const isCurrentYear = year === new Date().getFullYear()

      labels.push({
        label: isCurrentYear ? `${month}月` : `${year.toString().slice(-2)}-${month}`,
        width: weeksInMonth
      })

      currentDate.setMonth(currentDate.getMonth() + 1)
    }

    return labels
  }

  const dayLabels = ['一', '二', '三', '四', '五', '六', '日']

  const weeks = groupByWeek()
  const monthLabels = generateMonthLabels()

  return (
    <div className="heatmap-grid">
      <div className="heatmap-months">
        {monthLabels.map((monthInfo, i) => (
          <div 
            key={i} 
            className="month-label"
            style={{ width: cellSize * monthInfo.width + (monthInfo.width - 1) * 2 }}
          >
            {monthInfo.label}
          </div>
        ))}
      </div>

      <div className="heatmap-content">
        <div className="heatmap-days">
          {dayLabels.map((day, index) => (
            <div 
              key={day} 
              className="day-label"
              style={{ height: cellSize }}
            >
              {index % 2 === 1 ? day : ''}
            </div>
          ))}
        </div>

        <div className="heatmap-weeks">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="heatmap-week">
              {Array.from({ length: 7 }, (_, dayIndex) => {
                const jsDayOfWeek = dayIndex === 6 ? 0 : dayIndex + 1
                const dayData = week.find(d => d.dayOfWeek === jsDayOfWeek)
                return dayData ? (
                  <HeatmapCell 
                    key={dayData.date} 
                    data={dayData} 
                    size={cellSize}
                  />
                ) : (
                  <div 
                    key={`empty-${weekIndex}-${dayIndex}`}
                    className="heatmap-cell-empty"
                    style={{ width: cellSize, height: cellSize }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
