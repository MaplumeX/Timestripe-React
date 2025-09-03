import React from 'react'

export interface IconProps {
  size?: 'small' | 'medium' | 'large' | number
  color?: string
  className?: string
  onClick?: () => void
  'aria-label'?: string
  title?: string
}

interface IconBaseProps extends IconProps {
  children: React.ReactNode
  viewBox?: string
}

const sizeMap = {
  small: 16,
  medium: 20,
  large: 24
}

export const IconBase: React.FC<IconBaseProps> = ({
  size = 'medium',
  color = 'currentColor',
  className = '',
  onClick,
  'aria-label': ariaLabel,
  title,
  children,
  viewBox = '0 0 24 24'
}) => {
  const iconSize = typeof size === 'number' ? size : sizeMap[size]
  
  const handleClick = onClick ? onClick : undefined
  const isClickable = !!onClick
  
  return (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`icon ${className} ${isClickable ? 'icon-clickable' : ''}`}
      onClick={handleClick}
      aria-label={ariaLabel}
      title={title}
      style={{ 
        color,
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'all 0.15s ease'
      }}
    >
      {children}
    </svg>
  )
}