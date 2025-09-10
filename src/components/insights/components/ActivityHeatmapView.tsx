import React, { useMemo } from 'react'
import { ActivityHeatmap } from '../../../services/InsightService'
import { HeatmapGrid } from './HeatmapGrid'
import { getHeatmapColor, getThemeColor, THEME_COLORS } from '../../../utils/themeUtils'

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

  // 生成图例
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
        <h3>任务活动</h3>
        <p>最近一年的每日任务完成情况</p>
      </div>
      
      <HeatmapGrid data={data} />
      
      <div className="heatmap-footer">
        {renderLegend()}
      </div>
    </div>
  )
}