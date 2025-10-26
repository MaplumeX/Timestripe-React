/**
 * 组件：HeatmapCell
 * 职责：渲染单个热力图单元格，基于强度计算背景色，提供日期与计数的提示信息。
 * 性能：
 * - useMemo 缓存主题边框色与强度映射色，避免重复计算。
 */
import React, { useMemo } from 'react'
import { HeatmapData } from '../../../services/InsightService'
import { getHeatmapColor, getThemeColor, THEME_COLORS } from '../../../utils/themeUtils'

/**
 * HeatmapCell 组件入参
 * @property data 单日热力数据（日期、星期、强度、目标数）。
 * @property size 单元格像素边长，默认 12。
 */
interface HeatmapCellProps {
  data: HeatmapData
  size?: number
}

export const HeatmapCell: React.FC<HeatmapCellProps> = ({ 
  data, 
  size = 12 
}) => {
  const themeColors = useMemo(() => ({
    border: getThemeColor(THEME_COLORS.BORDER_PRIMARY)
  }), [])

  const cellColor = useMemo(() => {
    return getHeatmapColor(data.intensity)
  }, [data.intensity])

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
