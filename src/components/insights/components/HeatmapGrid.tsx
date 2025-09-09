import React from 'react'
import { ActivityHeatmap } from '../../../services/InsightService'
import { HeatmapCell } from './HeatmapCell'

interface HeatmapGridProps {
  data: ActivityHeatmap
  cellSize?: number
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({ 
  data, 
  cellSize = 12 
}) => {
  // 按周分组数据
  const groupByWeek = () => {
    const weeks: Array<Array<typeof data.data[0]>> = []
    const currentYear = data.endDate.getFullYear()
    
    // 初始化52周的数组
    for (let i = 0; i < 52; i++) {
      weeks[i] = []
    }
    
    // 将数据按周分组
    data.data.forEach(dayData => {
      const weekIndex = Math.min(dayData.weekIndex, 51)
      weeks[weekIndex].push(dayData)
    })
    
    return weeks
  }

  // 生成周标签（每4周显示一次）
  const getWeekLabel = (weekIndex: number): string => {
    if (weekIndex % 4 === 0) {
      const month = Math.floor(weekIndex / 4) + 1
      return month <= 12 ? `${month}月` : ''
    }
    return ''
  }

  // 生成星期标签（以周一为起点）
  const dayLabels = ['一', '二', '三', '四', '五', '六', '日']

  const weeks = groupByWeek()

  return (
    <div className="heatmap-grid">
      {/* 月份标签 */}
      <div className="heatmap-months">
        {Array.from({ length: 13 }, (_, i) => (
          <div 
            key={i} 
            className="month-label"
            style={{ width: cellSize * 4 }}
          >
            {i > 0 ? `${i}月` : ''}
          </div>
        ))}
      </div>
      
      <div className="heatmap-content">
        {/* 星期标签 */}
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
        
        {/* 热力图网格 */}
        <div className="heatmap-weeks">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="heatmap-week">
              {Array.from({ length: 7 }, (_, dayIndex) => {
                // 将dayIndex转换为JavaScript的dayOfWeek
                // dayIndex: 0=周一, 1=周二...6=周日
                // JS dayOfWeek: 0=周日, 1=周一...6=周六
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