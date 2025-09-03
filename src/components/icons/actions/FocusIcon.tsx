import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const FocusIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="2"/>
      <path 
        d="M10 1v2M10 17v2M18.66 5l-1.73 1M3.07 14l-1.73 1M18.66 15l-1.73-1M3.07 6l-1.73-1" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </IconBase>
  )
}