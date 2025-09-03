import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const CalendarIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <rect 
        x="3" 
        y="4" 
        width="18" 
        height="16" 
        rx="2" 
        stroke="currentColor" 
        strokeWidth="2"
      />
      <path 
        d="M16 2v4M8 2v4M3 10h18" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle cx="8" cy="14" r="1" fill="currentColor"/>
      <circle cx="12" cy="14" r="1" fill="currentColor"/>
      <circle cx="16" cy="14" r="1" fill="currentColor"/>
    </IconBase>
  )
}