import React, { useMemo } from 'react'
import { HeatmapData } from '../../../services/InsightService'
import { getHeatmapColor, getThemeColor, THEME_COLORS } from '../../../utils/themeUtils'

interface HeatmapCellProps {
  data: HeatmapData
  size?: number
}

export const HeatmapCell: React.FC<HeatmapCellProps> = ({ 
  data, 
  size = 12 
}) => {
  // 获取主题颜色
  const themeColors = useMemo(() => ({
    border: getThemeColor(THEME_COLORS.BORDER_PRIMARY)
  }), [])

  // 根据强度等级设置颜色（使用主题色）
  const cellColor = useMemo(() => {
    return getHeatmapColor(data.intensity)
  }, [data.intensity])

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
        backgroundColor: cellColor,
        border: `1px solid ${themeColors.border}`
      }}
      title={`${formatDate(data.date)}: ${data.goalCount} 个目标`}
    />
  )
}