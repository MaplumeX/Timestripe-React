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
    
    // 计算实际需要的周数（365天需要53周）
    const maxWeekIndex = Math.max(...data.data.map(d => d.weekIndex))
    const totalWeeks = maxWeekIndex + 1
    
    // 初始化周数组
    for (let i = 0; i < totalWeeks; i++) {
      weeks[i] = []
    }
    
    // 将数据按周分组
    data.data.forEach(dayData => {
      weeks[dayData.weekIndex].push(dayData)
    })
    
    return weeks
  }

  // 生成月份标签（基于实际数据的时间范围）
  const generateMonthLabels = () => {
    const labels: { label: string; width: number }[] = []
    const startDate = new Date(data.startDate)
    const endDate = new Date(data.endDate)
    
    // 计算每个月对应的周数
    const currentDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1)
    
    while (currentDate <= endDate) {
      const monthStart = new Date(currentDate)
      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
      
      // 计算这个月跨越的周数
      const monthStartWeek = Math.floor((monthStart.getTime() - data.startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))
      const monthEndWeek = Math.floor((monthEnd.getTime() - data.startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))
      const weeksInMonth = Math.max(1, monthEndWeek - monthStartWeek + 1)
      
      // 生成月份标签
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

  // 生成星期标签（以周一为起点）
  const dayLabels = ['一', '二', '三', '四', '五', '六', '日']

  const weeks = groupByWeek()
  const monthLabels = generateMonthLabels()

  return (
    <div className="heatmap-grid">
      {/* 月份标签 */}
      <div className="heatmap-months">
        {monthLabels.map((monthInfo, i) => (
          <div 
            key={i} 
            className="month-label"
            style={{ width: cellSize * monthInfo.width + (monthInfo.width - 1) * 2 }} // 包括gap
          >
            {monthInfo.label}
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