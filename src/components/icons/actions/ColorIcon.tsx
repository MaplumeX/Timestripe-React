import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const ColorIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" fill="none"/>
      <path d="M10 3a7 7 0 000 14V3z" fill="currentColor"/>
    </IconBase>
  )
}