import { Goal } from '../types'

export type GoalPrecision = 'year' | 'month' | 'week' | 'day'

export const getGoalPrecision = (goal: Goal): GoalPrecision => {
  if (goal.plannedDay !== undefined) return 'day'
  if (goal.plannedWeek !== undefined) return 'week'  
  if (goal.plannedMonth !== undefined) return 'month'
  return 'year'
}

export const isSameDay = (date1: Date, date2: Date): boolean => {
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate()
}

export const getWeekNumber = (date: Date): number => {
  const startOfYear = new Date(date.getFullYear(), 0, 1)
  
  // Find first Monday of the year
  const firstDayOfWeek = startOfYear.getDay()
  const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
  const firstMonday = new Date(startOfYear)
  firstMonday.setDate(startOfYear.getDate() + mondayOffset)
  
  // Calculate week number based on Monday start
  const diff = date.getTime() - firstMonday.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  return Math.floor(days / 7) + 1
}

export const getWeekStart = (date: Date): Date => {
  const startOfWeek = new Date(date)
  const dayOfWeek = date.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1)
  startOfWeek.setDate(date.getDate() + mondayOffset)
  startOfWeek.setHours(0, 0, 0, 0)
  return startOfWeek
}

export const matchesTimeContext = (goal: Goal, referenceDate: Date, expectedPrecision: GoalPrecision): boolean => {
  const goalPrecision = getGoalPrecision(goal)
  
  // Only show goals that match the expected precision level
  if (goalPrecision !== expectedPrecision) return false
  
  const referenceYear = referenceDate.getFullYear()
  const referenceMonth = referenceDate.getMonth() + 1 // Convert to 1-12
  
  // Year must always match
  if (goal.plannedYear !== referenceYear) return false
  
  switch (expectedPrecision) {
    case 'day':
      return goal.plannedDay ? isSameDay(goal.plannedDay, referenceDate) : false
      
    case 'week':
      const referenceWeekNumber = getWeekNumber(referenceDate)
      return goal.plannedWeek === referenceWeekNumber
      
    case 'month':
      return goal.plannedMonth === referenceMonth
      
    case 'year':
      return true // Year already matched above
      
    default:
      return false
  }
}

export const createGoalTimeFields = (referenceDate: Date, precision: GoalPrecision) => {
  const targetDate = new Date(referenceDate)
  targetDate.setHours(0, 0, 0, 0) // Normalize to start of day
  
  const year = targetDate.getFullYear()
  const month = targetDate.getMonth() + 1 // Convert to 1-12
  
  const timeFields = {
    plannedYear: year
  } as {
    plannedYear: number
    plannedMonth?: number
    plannedWeek?: number
    plannedDay?: Date
  }
  
  if (precision === 'month' || precision === 'week' || precision === 'day') {
    timeFields.plannedMonth = month
  }
  
  if (precision === 'week' || precision === 'day') {
    timeFields.plannedWeek = getWeekNumber(targetDate)
  }
  
  if (precision === 'day') {
    timeFields.plannedDay = targetDate
  }
  
  return timeFields
}