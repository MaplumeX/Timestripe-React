import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const WorkspaceIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'large'} viewBox="0 0 24 24">
      <rect x="3" y="8" width="18" height="12" rx="2" />
      <path d="M9 8V6h6v2" />
      <path d="M3 12h18" />
    </IconBase>
  )
}
