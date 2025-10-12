import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const HorizonsIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      {/* 三列看板列：体现多列布局 */}
      <rect x="3" y="4" width="4" height="16" rx="1" />
      <rect x="10" y="4" width="4" height="16" rx="1" />
      <rect x="17" y="4" width="4" height="16" rx="1" />
      {/* 列标题行 */}
      <path d="M4 7h2" />
      <path d="M11 7h2" />
      <path d="M18 7h2" />
      {/* 列内条目示意 */}
      <path d="M4 12h2" />
      <path d="M11 12h2" />
      <path d="M18 12h2" />
    </IconBase>
  )
}
