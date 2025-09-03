import React from 'react'
import { IconBase, IconProps } from '../IconBase'

/**
 * NotesIcon - 表示任务有描述/备注的指示器图标
 * 使用简洁的文档图标设计，适合在任务项中作为小图标显示
 */
export const NotesIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} viewBox="0 0 24 24">
      <path 
        d="M14 2H6C4.9 2 4 2.9 4 4v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM16 18H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" 
        fill="currentColor"
      />
    </IconBase>
  )
}