import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const EmbedIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M13 7l3 3-3 3M7 7l-3 3 3 3M11 5l-2 10" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </IconBase>
  )
}