import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const AttachIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M14 8.5a4 4 0 00-8 0v6a2 2 0 104 0v-6a1 1 0 10-2 0v4.5" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        fill="none"
      />
    </IconBase>
  )
}