import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const AddIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M10 5v10M5 10h10" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
    </IconBase>
  )
}