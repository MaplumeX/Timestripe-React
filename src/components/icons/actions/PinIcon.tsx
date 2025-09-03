import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const PinIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M10 2v16M6 6l8 8M6 14l8-8" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle cx="10" cy="3" r="1" fill="currentColor"/>
    </IconBase>
  )
}