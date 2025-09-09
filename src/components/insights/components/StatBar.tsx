import React from 'react'

export interface BarData {
  label: string        // 显示标签
  completed: number    // 完成任务数
  pending: number      // 未完成任务数
  total: number        // 总任务数
}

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
  // 边界检查和安全处理
  const safeMaxValue = Math.max(maxValue, 1)
  const safeTotal = Math.max(data.total || 0, 0)
  const safeCompleted = Math.max(data.completed || 0, 0)
  const safePending = Math.max(data.pending || 0, 0)
  
  // 计算柱状条高度
  const totalHeight = Math.min((safeTotal / safeMaxValue) * barHeight, barHeight)
  const completedHeight = Math.min((safeCompleted / safeMaxValue) * barHeight, totalHeight)
  const pendingHeight = totalHeight - completedHeight

  return (
    <g>
      {/* 未完成任务部分 - 灰色在上 */}
      {pendingHeight > 0 && (
        <rect
          x={x}
          y={barHeight - totalHeight}
          width={barWidth}
          height={pendingHeight}
          fill="#C4C4C4"
          rx="0"
        />
      )}
      
      {/* 已完成任务部分 - 黑色在下 */}
      {completedHeight > 0 && (
        <rect
          x={x}
          y={barHeight - completedHeight}
          width={barWidth}
          height={completedHeight}
          fill="#1A1A1A"
          rx="0"
        />
      )}
      
      {/* 悬浮提示区域 */}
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
      
      {/* 标签 */}
      <text 
        x={x + barWidth / 2} 
        y={barHeight + 16} 
        textAnchor="middle" 
        fontSize="11" 
        fill="#666666"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {data.label || '--'}
      </text>
    </g>
  )
}