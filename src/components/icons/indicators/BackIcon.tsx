import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const BackIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'small'} viewBox="0 0 16 16">
      <path 
        d="M10 4L6 8l4 4" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </IconBase>
  )
}