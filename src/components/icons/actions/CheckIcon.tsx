import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const CheckIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 24 24">
      <path d="M5 13l4 4L19 7" />
    </IconBase>
  )
}

