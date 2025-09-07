import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const WorkspaceIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <rect 
        x="3" 
        y="4" 
        width="7" 
        height="7" 
        rx="1" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
      <rect 
        x="14" 
        y="4" 
        width="7" 
        height="7" 
        rx="1" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
      <rect 
        x="3" 
        y="13" 
        width="7" 
        height="7" 
        rx="1" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
      <rect 
        x="14" 
        y="13" 
        width="7" 
        height="7" 
        rx="1" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
      <circle 
        cx="17.5" 
        cy="7.5" 
        r="1" 
        fill="currentColor"
      />
      <circle 
        cx="6.5" 
        cy="16.5" 
        r="1" 
        fill="currentColor"
      />
    </IconBase>
  )
}