import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const MoreIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'small'} viewBox="0 0 16 16">
      <circle cx="8" cy="3" r="1" fill="currentColor"/>
      <circle cx="8" cy="8" r="1" fill="currentColor"/>
      <circle cx="8" cy="13" r="1" fill="currentColor"/>
    </IconBase>
  )
}
