import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const AdjustIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M10 3v14M3 10h14M6.464 6.464l7.072 7.072M6.464 13.536l7.072-7.072" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle 
        cx="10" 
        cy="10" 
        r="2" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
    </IconBase>
  )
}