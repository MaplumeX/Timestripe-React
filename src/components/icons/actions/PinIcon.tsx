import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const PinIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 24 24">
      <path d="M16 3l5 5-3 1v5l3 3H7l3-3V9L7 8l5-5" />
      <path d="M12 22v-4" />
    </IconBase>
  )
}
