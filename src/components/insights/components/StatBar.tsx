/**
 * 组件：StatBar
 * 职责：通用堆叠柱条，接收聚合的完成/未完成/总数并按比例渲染，带悬浮提示与标签。
 * 设计：
 * - 颜色：主题驱动，完成/未完成/文本色通过 themeUtils 统一。
 * - 安全边界：对 maxValue/total/completed/pending 做下限保护，避免负值与除零。
 */
import React, { useMemo } from 'react'
import { getThemeColor, THEME_COLORS } from '../../../utils/themeUtils'

/**
 * StatBar 输入数据结构
 * @property label 标签文本（周次/月名）。
 * @property completed 已完成数量。
 * @property pending 未完成数量。
 * @property total 总数（应为 completed+pending，但渲染前会做安全处理）。
 */
export interface BarData {
  label: string
  completed: number
  pending: number
  total: number
}

/**
 * StatBar 组件入参
 * @property data 柱条数据。
 * @property maxValue 同图表系列中的最大值，用于归一化高度。
 * @property barHeight 柱条最大高度像素值。
 * @property barWidth 柱条宽度像素值。
 * @property x 在父级 SVG 中的 X 坐标。
 */
interface StatBarProps {
  data: BarData
  maxValue?: number
  barHeight?: number
  barWidth?: number
  x?: number
}

export const StatBar: React.FC<StatBarProps> = ({ 
  data, 
  maxValue = 1, 
  barHeight = 120, 
  barWidth = 24, 
  x = 0 
}) => {
  const themeColors = useMemo(() => ({
    completed: getThemeColor(THEME_COLORS.TEXT_PRIMARY),
    pending: getThemeColor(THEME_COLORS.TEXT_MUTED),
    text: getThemeColor(THEME_COLORS.TEXT_SECONDARY)
  }), [])

  const safeMaxValue = Math.max(maxValue, 1)
  const safeTotal = Math.max(data.total || 0, 0)
  const safeCompleted = Math.max(data.completed || 0, 0)
  const safePending = Math.max(data.pending || 0, 0)

  const totalHeight = Math.min((safeTotal / safeMaxValue) * barHeight, barHeight)
  const completedHeight = Math.min((safeCompleted / safeMaxValue) * barHeight, totalHeight)
  const pendingHeight = totalHeight - completedHeight

  return (
    <g>
      {pendingHeight > 0 && (
        <rect
          x={x}
          y={barHeight - totalHeight}
          width={barWidth}
          height={pendingHeight}
          fill={themeColors.pending}
          rx="0"
        />
      )}

      {completedHeight > 0 && (
        <rect
          x={x}
          y={barHeight - completedHeight}
          width={barWidth}
          height={completedHeight}
          fill={themeColors.completed}
          rx="0"
        />
      )}

      {safeTotal > 0 && (
        <rect
          x={x}
          y={barHeight - totalHeight}
          width={barWidth}
          height={totalHeight}
          fill="transparent"
          style={{ cursor: 'pointer' }}
        >
          <title>
            {data.label}: 已完成 {safeCompleted} 个，未完成 {safePending} 个
          </title>
        </rect>
      )}

      <text 
        x={x + barWidth / 2} 
        y={barHeight + 16} 
        textAnchor="middle" 
        fontSize="11" 
        fill={themeColors.text}
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {data.label || '--'}
      </text>
    </g>
  )
}
