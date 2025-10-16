import React from 'react'
import { IconBase, IconProps } from '../IconBase'

// 筛选（漏斗）图标 - 对称、简洁、与项目线性图标风格一致
export const FilterIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      {/* 顶部横梁 */}
      <path d="M3 5h18" />
      {/* 左右斜边收拢到中心 */}
      <path d="M6 5l6 7" />
      <path d="M18 5l-6 7" />
      {/* 漏斗柄（无出口端点） */}
      <path d="M12 12v5" />
    </IconBase>
  )
}
