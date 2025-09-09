import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const InsightIcon: React.FC<IconProps> = ({ color = '#6b7280' }) => {
  return (
    <IconBase color={color}>
      <svg 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      >
        {/* 柱状图表示数据分析 */}
        <rect x="3" y="16" width="4" height="5" rx="1" />
        <rect x="10" y="12" width="4" height="9" rx="1" />
        <rect x="17" y="8" width="4" height="13" rx="1" />
        
        {/* 增长趋势线 */}
        <path d="M5 7l4-3 4 2 6-4" strokeWidth="1.5" />
        <circle cx="5" cy="7" r="1.5" fill="currentColor" />
        <circle cx="9" cy="4" r="1.5" fill="currentColor" />
        <circle cx="13" cy="6" r="1.5" fill="currentColor" />
        <circle cx="19" cy="2" r="1.5" fill="currentColor" />
      </svg>
    </IconBase>
  )
}