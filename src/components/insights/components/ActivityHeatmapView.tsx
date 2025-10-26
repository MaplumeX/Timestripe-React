/**
 * 组件：ActivityHeatmapView
 * 职责：展示最近一年按日的目标活动热力图，并附图例说明强度等级。
 * 设计：
 * - 空态优先：无数据时展示占位与提示，不渲染网格。
 * - 颜色体系：通过 getHeatmapColor 与主题色工具保持一致的视觉风格与边框处理。
 * - 组合：网格由 HeatmapGrid 负责布局与渲染，当前组件专注于语义标题/说明与图例。
 */
import React from 'react'
import { ActivityHeatmap } from '../../../services/InsightService'
import { HeatmapGrid } from './HeatmapGrid'
import { getHeatmapColor, getThemeColor, THEME_COLORS } from '../../../utils/themeUtils'

/**
 * ActivityHeatmapView 组件入参
 * @property data 活动热力数据（为 null 时展示空态）。
 */
interface ActivityHeatmapViewProps {
  data: ActivityHeatmap | null
}

export const ActivityHeatmapView: React.FC<ActivityHeatmapViewProps> = ({ data }) => {
  if (!data) {
    return (
      <div className="activity-heatmap-view">
        <div className="heatmap-empty">
          <p>暂无活动数据</p>
        </div>
      </div>
    )
  }

  const renderLegend = () => {
    const levels = [
      { intensity: 0, label: '无', color: 'transparent' },
      { intensity: 1, label: '少量', color: getHeatmapColor(1) },
      { intensity: 2, label: '中等', color: getHeatmapColor(2) },
      { intensity: 3, label: '较多', color: getHeatmapColor(3) },
      { intensity: 4, label: '很多', color: getHeatmapColor(4) }
    ]

    return (
      <div className="heatmap-legend">
        <span className="legend-label">少</span>
        {levels.map((level) => (
          <div
            key={level.intensity}
            className="legend-item"
            style={{
              backgroundColor: level.color,
              border: level.intensity === 0 ? `1px solid ${getThemeColor(THEME_COLORS.BORDER_PRIMARY)}` : 'none'
            }}
            title={level.label}
          />
        ))}
        <span className="legend-label">多</span>
      </div>
    )
  }

  return (
    <div className="activity-heatmap-view">
      <div className="heatmap-header">
        <h3>目标活动</h3>
        <p>最近一年的每日目标完成情况</p>
      </div>
      
      <HeatmapGrid data={data} />
      
      <div className="heatmap-footer">
        {renderLegend()}
      </div>
    </div>
  )
}
