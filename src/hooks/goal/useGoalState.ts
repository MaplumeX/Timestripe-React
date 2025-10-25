/**
 * Hook：useGoalState
 * 职责：管理目标行项的 UI 状态与编辑表单，提供声明式 actions（菜单/配色/编辑/错误）。
 * 设计：
 * - reducer：纯函数 goalStateReducer 统一管理状态迁移；
 * - 表单：editTitle/editDescription + currentEditingGoal 供弹窗与内联编辑复用；
 * - 菜单：isMenuOpen 与 showColorPicker 互斥管理，关闭菜单时一并收起子菜单；
 * 返回：
 * - { state, actions }，actions 含 setUIState/toggleMenu/closeMenu/...；
 * 性能：
 * - useMemo 缓存 actions，稳定引用，避免依赖变化导致的重渲染。
 */
import { useReducer, useMemo } from 'react'
import { Goal } from '../../types'

export type GoalUIState = 'idle' | 'editing' | 'loading' | 'error'

interface GoalState {
  uiState: GoalUIState
  isMenuOpen: boolean
  showColorPicker: boolean
  editTitle: string
  editDescription: string
  currentEditingGoal: Goal
  error?: string
}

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

const goalStateReducer = (state: GoalState, action: GoalAction): GoalState => {
  switch (action.type) {
    case 'SET_UI_STATE':
      return { ...state, uiState: action.payload, error: undefined }
    
    case 'TOGGLE_MENU':
      return { 
        ...state, 
        isMenuOpen: !state.isMenuOpen,
        showColorPicker: false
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
  }), [])

  return {
    state,
    actions
  }
}
