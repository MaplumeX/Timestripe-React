import React from 'react'
import { HeatmapData } from '../../../services/InsightService'

interface HeatmapCellProps {
  data: HeatmapData
  size?: number
}

export const HeatmapCell: React.FC<HeatmapCellProps> = ({ 
  data, 
  size = 12 
}) => {
  // 根据强度等级设置颜色
  const getColor = (intensity: number): string => {
    switch (intensity) {
      case 0: return 'transparent'
      case 1: return 'rgba(0, 0, 0, 0.2)'
      case 2: return 'rgba(0, 0, 0, 0.4)'
      case 3: return 'rgba(0, 0, 0, 0.6)'
      case 4: return 'rgba(0, 0, 0, 0.8)'
      default: return 'transparent'
    }
  }

  // 格式化日期用于悬浮提示
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div
      className="heatmap-cell"
      style={{
        width: size,
        height: size,
        backgroundColor: getColor(data.intensity),
        border: '1px solid #e1e1e1'
      }}
      title={`${formatDate(data.date)}: ${data.taskCount} 个任务`}
    />
  )
}