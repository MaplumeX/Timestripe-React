import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const HorizonsIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <path 
        d="M2 12h20M6 8h12M4 16h16" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle 
        cx="12" 
        cy="6" 
        r="2" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
    </IconBase>
  )
}