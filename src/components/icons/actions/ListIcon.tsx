import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const ListIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 24 24">
      <circle cx="5" cy="6" r="1.5" fill="currentColor" />
      <path d="M9 6h10" />
      <circle cx="5" cy="12" r="1.5" fill="currentColor" />
      <path d="M9 12h10" />
      <circle cx="5" cy="18" r="1.5" fill="currentColor" />
      <path d="M9 18h10" />
    </IconBase>
  )
}

