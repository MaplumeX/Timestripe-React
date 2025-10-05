import { useReducer, useMemo } from 'react'
import { Goal } from '../../types'

// 目标状态类型
export type GoalUIState = 'idle' | 'editing' | 'loading' | 'error'

// 状态接口
interface GoalState {
  uiState: GoalUIState
  isMenuOpen: boolean
  showColorPicker: boolean
  editTitle: string
  editDescription: string
  currentEditingGoal: Goal
  error?: string
}

// 动作类型
type GoalAction =
  | { type: 'SET_UI_STATE'; payload: GoalUIState }
  | { type: 'TOGGLE_MENU' }
  | { type: 'CLOSE_MENU' }
  | { type: 'SHOW_COLOR_PICKER' }
  | { type: 'HIDE_COLOR_PICKER' }
  | { type: 'SET_EDIT_TITLE'; payload: string }
  | { type: 'SET_EDIT_DESCRIPTION'; payload: string }
  | { type: 'RESET_EDIT_FORM'; payload: Goal }
  | { type: 'SET_CURRENT_EDITING_GOAL'; payload: Goal }
  | { type: 'SET_ERROR'; payload?: string }
  | { type: 'CLEAR_ERROR' }

// Reducer函数
const goalStateReducer = (state: GoalState, action: GoalAction): GoalState => {
  switch (action.type) {
    case 'SET_UI_STATE':
      return { ...state, uiState: action.payload, error: undefined }
    
    case 'TOGGLE_MENU':
      return { 
        ...state, 
        isMenuOpen: !state.isMenuOpen,
        showColorPicker: false // 关闭菜单时也关闭颜色选择器
      }
    
    case 'CLOSE_MENU':
      return { 
        ...state, 
        isMenuOpen: false, 
        showColorPicker: false 
      }
    
    case 'SHOW_COLOR_PICKER':
      return { ...state, showColorPicker: true }
    
    case 'HIDE_COLOR_PICKER':
      return { ...state, showColorPicker: false }
    
    case 'SET_EDIT_TITLE':
      return { ...state, editTitle: action.payload }
    
    case 'SET_EDIT_DESCRIPTION':
      return { ...state, editDescription: action.payload }
    
    case 'RESET_EDIT_FORM':
      return {
        ...state,
        editTitle: action.payload.title,
        editDescription: action.payload.description || '',
        currentEditingGoal: action.payload
      }
    
    case 'SET_CURRENT_EDITING_GOAL':
      return { ...state, currentEditingGoal: action.payload }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, uiState: 'error' }
    
    case 'CLEAR_ERROR':
      return { ...state, error: undefined, uiState: 'idle' }
    
    default:
      return state
  }
}

// Hook主体
export const useGoalState = (initialGoal: Goal) => {
  const initialState: GoalState = {
    uiState: 'idle',
    isMenuOpen: false,
    showColorPicker: false,
    editTitle: initialGoal.title,
    editDescription: initialGoal.description || '',
    currentEditingGoal: initialGoal
  }

  const [state, dispatch] = useReducer(goalStateReducer, initialState)

  // 封装的动作函数 - 使用useMemo确保引用稳定性
  const actions = useMemo(() => ({
    setUIState: (uiState: GoalUIState) => {
      dispatch({ type: 'SET_UI_STATE', payload: uiState })
    },

    toggleMenu: () => {
      dispatch({ type: 'TOGGLE_MENU' })
    },

    closeMenu: () => {
      dispatch({ type: 'CLOSE_MENU' })
    },

    showColorPicker: () => {
      dispatch({ type: 'SHOW_COLOR_PICKER' })
    },

    hideColorPicker: () => {
      dispatch({ type: 'HIDE_COLOR_PICKER' })
    },

    setEditTitle: (title: string) => {
      dispatch({ type: 'SET_EDIT_TITLE', payload: title })
    },

    setEditDescription: (description: string) => {
      dispatch({ type: 'SET_EDIT_DESCRIPTION', payload: description })
    },

    resetEditForm: (goal: Goal) => {
      dispatch({ type: 'RESET_EDIT_FORM', payload: goal })
    },

    setCurrentEditingGoal: (goal: Goal) => {
      dispatch({ type: 'SET_CURRENT_EDITING_GOAL', payload: goal })
    },

    setError: (error?: string) => {
      dispatch({ type: 'SET_ERROR', payload: error })
    },

    clearError: () => {
      dispatch({ type: 'CLEAR_ERROR' })
    }
  }), []) // 空依赖数组确保actions对象引用稳定

  return {
    state,
    actions
  }
}