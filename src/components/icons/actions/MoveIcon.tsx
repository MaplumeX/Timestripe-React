import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const MoveIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 24 24">
      <path d="M12 3l3 3h-2v3h-2V6H9l3-3z" />
      <path d="M12 21l-3-3h2v-3h2v3h2l-3 3z" />
      <path d="M3 12l3-3v2h3v2H6v2l-3-3z" />
      <path d="M21 12l-3 3v-2h-3v-2h3V9l3 3z" />
    </IconBase>
  )
}
