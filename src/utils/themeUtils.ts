/**
 * 主题工具函数 - 用于获取CSS变量主题颜色
 * 支持SVG组件和其他需要动态主题颜色的组件
 */

/**
 * 获取CSS变量的颜色值
 * @param cssVariable CSS变量名（如：--text-primary）
 * @returns 颜色值字符串
 */
export const getThemeColor = (cssVariable: string): string => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(cssVariable)
    .trim()
  
  // 如果获取不到值，返回透明色作为fallback
  return value || 'transparent'
}

/**
 * 获取多个主题颜色
 * @param cssVariables CSS变量名数组
 * @returns 颜色值对象
 */
export const getThemeColors = (cssVariables: string[]): Record<string, string> => {
  const colors: Record<string, string> = {}
  
  cssVariables.forEach(variable => {
    colors[variable] = getThemeColor(variable)
  })
  
  return colors
}

/**
 * 为热力图生成强度颜色（基于主题色的透明度变化）
 * @param intensity 强度等级 (0-4)
 * @param baseColor 基础颜色（默认使用主题主文本色）
 * @returns rgba颜色字符串
 */
export const getHeatmapColor = (intensity: number, baseColor?: string): string => {
  if (intensity === 0) return 'transparent'
  
  const base = baseColor || getThemeColor('--text-primary')
  
  // 将hex颜色转换为rgb值
  const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null
  }
  
  // 从CSS rgb()格式提取数值
  const rgbMatch = base.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  
  let r: number, g: number, b: number
  
  if (rgbMatch) {
    // 处理rgb()格式
    r = parseInt(rgbMatch[1])
    g = parseInt(rgbMatch[2])
    b = parseInt(rgbMatch[3])
  } else if (base.startsWith('#')) {
    // 处理hex格式
    const rgb = hexToRgb(base)
    if (!rgb) return 'transparent'
    r = rgb.r
    g = rgb.g
    b = rgb.b
  } else {
    // fallback到默认颜色
    r = 128
    g = 128
    b = 128
  }
  
  // 根据强度设置透明度
  const alphaMap = {
    1: 0.15,
    2: 0.35,
    3: 0.55,
    4: 0.8
  }
  
  const alpha = alphaMap[intensity as keyof typeof alphaMap] || 0.15
  
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * 主题颜色常量映射
 * 方便组件快速获取常用颜色
 */
export const THEME_COLORS = {
  // 背景色
  BG_PRIMARY: '--bg-primary',
  BG_SECONDARY: '--bg-secondary',
  BG_HOVER: '--bg-hover',
  
  // 文本色
  TEXT_PRIMARY: '--text-primary',
  TEXT_SECONDARY: '--text-secondary',
  TEXT_TERTIARY: '--text-tertiary',
  TEXT_MUTED: '--text-muted',
  
  // 边框色
  BORDER_PRIMARY: '--border-primary',
  BORDER_HOVER: '--border-hover',
  
  // 功能色
  COLOR_SUCCESS: '--color-success',
  COLOR_WARNING: '--color-warning',
  COLOR_DANGER: '--color-danger',
  COLOR_INFO: '--color-info'
} as const