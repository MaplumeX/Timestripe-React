import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const MoveIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M14 10l4-4-4-4M4 6v4a4 4 0 004 4h10" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </IconBase>
  )
}