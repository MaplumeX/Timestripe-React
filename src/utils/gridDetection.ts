/**
 * Grid布局检测工具函数
 * 
 * 用于检测DOM元素是否位于CSS Grid布局中，为拖拽组件提供
 * 布局上下文信息，以便进行相应的样式和行为调整。
 */

/**
 * 检测元素是否位于CSS Grid布局容器中
 * @param element - 要检查的DOM元素
 * @returns 是否在Grid布局中
 */
export const isElementInGrid = (element: HTMLElement | null): boolean => {
  if (!element) return false
  
  // 向上遍历DOM树，查找Grid容器
  let current = element.parentElement
  
  while (current) {
    const computedStyle = window.getComputedStyle(current)
    
    // 检查是否为Grid容器
    if (computedStyle.display === 'grid' || computedStyle.display === 'inline-grid') {
      return true
    }
    
    // 特殊检查：通过类名识别已知的Grid容器
    const classList = current.classList
    if (classList.contains('calendar-week') || 
        classList.contains('calendar-body') ||
        classList.contains('calendar-grid')) {
      return true
    }
    
    current = current.parentElement
  }
  
  return false
}

/**
 * 获取Grid容器的列数配置
 * @param element - 要检查的DOM元素
 * @returns Grid容器的列数，如果不在Grid中则返回null
 */
export const getGridColumns = (element: HTMLElement | null): number | null => {
  if (!element) return null
  
  let current = element.parentElement
  
  while (current) {
    const computedStyle = window.getComputedStyle(current)
    
    if (computedStyle.display === 'grid' || computedStyle.display === 'inline-grid') {
      const gridTemplate = computedStyle.gridTemplateColumns
      
      // 解析 "repeat(8, 1fr)" 格式
      const repeatMatch = gridTemplate.match(/repeat\((\d+),/)
      if (repeatMatch) {
        return parseInt(repeatMatch[1], 10)
      }
      
      // 解析显式定义的列数 "1fr 1fr 1fr" 格式
      const explicitCols = gridTemplate.split(' ').filter(col => col.trim() !== '')
      if (explicitCols.length > 0) {
        return explicitCols.length
      }
    }
    
    current = current.parentElement
  }
  
  return null
}

/**
 * 检测元素在Grid中的位置信息
 * @param element - 要检查的DOM元素
 * @returns Grid位置信息
 */
export interface GridPositionInfo {
  isInGrid: boolean
  columns: number | null
  row: number | null
  column: number | null
}

export const getGridPositionInfo = (element: HTMLElement | null): GridPositionInfo => {
  const defaultInfo: GridPositionInfo = {
    isInGrid: false,
    columns: null,
    row: null,
    column: null
  }
  
  if (!element) return defaultInfo
  
  const isInGrid = isElementInGrid(element)
  if (!isInGrid) return defaultInfo
  
  const columns = getGridColumns(element)
  const computedStyle = window.getComputedStyle(element)
  
  // 获取Grid位置（如果可用）
  let row: number | null = null
  let column: number | null = null
  
  const gridRow = computedStyle.gridRow
  const gridColumn = computedStyle.gridColumn
  
  // 解析数字格式的grid位置
  if (gridRow && !gridRow.includes('auto')) {
    const rowMatch = gridRow.match(/^(\d+)/)
    if (rowMatch) row = parseInt(rowMatch[1], 10)
  }
  
  if (gridColumn && !gridColumn.includes('auto')) {
    const colMatch = gridColumn.match(/^(\d+)/)
    if (colMatch) column = parseInt(colMatch[1], 10)
  }
  
  return {
    isInGrid: true,
    columns,
    row,
    column
  }
}

/**
 * 检测是否为Calendar Grid特定布局
 * @param element - 要检查的DOM元素
 * @returns 是否为Calendar Grid布局
 */
export const isCalendarGrid = (element: HTMLElement | null): boolean => {
  if (!element) return false
  
  let current = element.parentElement
  
  while (current) {
    const classList = current.classList
    
    // 检查Calendar Grid的特征类名
    if (classList.contains('calendar-week') || 
        classList.contains('calendar-body') ||
        classList.contains('calendar-grid')) {
      return true
    }
    
    current = current.parentElement
  }
  
  return false
}