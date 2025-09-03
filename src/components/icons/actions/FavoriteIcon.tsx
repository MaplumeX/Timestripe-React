import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const FavoriteIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M10 15.27L16.18 19l-1.64-7.03L20 7.24l-7.19-.61L10 0 7.19 6.63 0 7.24l5.46 4.73L3.82 19z" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none" 
        strokeLinejoin="round"
      />
    </IconBase>
  )
}