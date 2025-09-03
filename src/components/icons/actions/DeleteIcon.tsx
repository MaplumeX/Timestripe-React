import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const DeleteIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M3 5h14l-1 12H4L3 5zM8 5V3a1 1 0 011-1h2a1 1 0 011 1v2M8 9v6M12 9v6" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </IconBase>
  )
}