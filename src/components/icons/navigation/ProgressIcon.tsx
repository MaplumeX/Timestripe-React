import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const ProgressIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <path 
        d="M3 12l4 4 8-8 6 6" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
      <path 
        d="M21 4v4h-4" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </IconBase>
  )
}