import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const CloseIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M15 5L5 15M5 5l10 10" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </IconBase>
  )
}