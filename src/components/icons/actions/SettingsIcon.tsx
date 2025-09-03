import React from 'react'
import { IconBase, IconProps } from '../IconBase'

export const SettingsIcon: React.FC<IconProps> = (props) => {
  return (
    <IconBase {...props} size={props.size || 'medium'} viewBox="0 0 20 20">
      <path 
        d="M10 12a2 2 0 100-4 2 2 0 000 4z" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
      <path 
        d="M10 1v2m0 14v2m-7-7h2m14 0h-2m-2.636-5.364L14.95 5.05m-9.9 9.9l1.414-1.414M5.05 5.05l1.414 1.414m9.9 9.9L14.95 14.95" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round"
      />
      <circle 
        cx="10" 
        cy="10" 
        r="7" 
        stroke="currentColor" 
        strokeWidth="2" 
        fill="none"
      />
    </IconBase>
  )
}