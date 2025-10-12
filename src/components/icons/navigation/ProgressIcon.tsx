import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const ProgressIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
      <path d="M11 8h7" />
      <circle cx="8" cy="12" r="1" fill="currentColor" />
      <path d="M11 12h7" />
      <circle cx="8" cy="16" r="1" fill="currentColor" />
      <path d="M11 16h7" />
    </IconBase>
  )
}
