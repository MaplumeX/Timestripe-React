import React from 'react'

export interface IconProps {
  size?: 'small' | 'medium' | 'large' | number
  color?: string
  secondaryColor?: string
  weight?: 'thin' | 'light' | 'regular' | 'bold'
  variant?: 'stroke' | 'solid' | 'duotone'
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
  secondaryColor,
  weight = 'regular',
  variant = 'stroke',
  className = '',
  onClick,
  'aria-label': ariaLabel,
  title,
  children,
  viewBox = '0 0 24 24'
}) => {
  const iconSize = typeof size === 'number' ? size : sizeMap[size]
  const weights: Record<NonNullable<IconProps['weight']>, number> = {
    thin: 1,
    light: 1.25,
    regular: 1.75,
    bold: 2
  }
  const strokeWidth = weights[weight]

  const handleClick = onClick ? onClick : undefined
  const isClickable = !!onClick

  const ariaHidden = ariaLabel ? undefined : true

  // solid: 默认填充 currentColor
  // stroke: 继承描边，fill:none
  // duotone: 次色用于需要的元素，由调用方在子节点上使用 fill="var(--icon-duo)"
  const fill = variant === 'solid' ? color : 'none'

  return (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox={viewBox}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
      className={`icon ${className} ${isClickable ? 'icon-clickable' : ''}`}
      onClick={handleClick}
      style={{ 
        color,
        // 让 SVG 光标与父容器一致；仅在 icon 自身可点击时使用 pointer
        cursor: isClickable ? 'pointer' : 'inherit',
        transition: 'all 0.15s ease'
      }}
      // 统一风格
      stroke={variant !== 'solid' ? color : undefined}
      strokeWidth={variant !== 'solid' ? strokeWidth : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={fill}
      shapeRendering="geometricPrecision"
    >
      {title ? <title>{title}</title> : null}
      {secondaryColor ? <defs><style>{`:root { --icon-duo: ${secondaryColor}; }`}</style></defs> : null}
      {children}
    </svg>
  )
}
