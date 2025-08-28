import { useReducer, useCallback } from 'react'
import { Task } from '../../types'

// 任务状态类型
export type TaskUIState = 'idle' | 'editing' | 'loading' | 'error'

// 状态接口
interface TaskState {
  uiState: TaskUIState
  isMenuOpen: boolean
  showColorPicker: boolean
  editTitle: string
  editDescription: string
  currentEditingTask: Task
  error?: string
}

// 动作类型
type TaskAction =
  | { type: 'SET_UI_STATE'; payload: TaskUIState }
  | { type: 'TOGGLE_MENU' }
  | { type: 'CLOSE_MENU' }
  | { type: 'SHOW_COLOR_PICKER' }
  | { type: 'HIDE_COLOR_PICKER' }
  | { type: 'SET_EDIT_TITLE'; payload: string }
  | { type: 'SET_EDIT_DESCRIPTION'; payload: string }
  | { type: 'RESET_EDIT_FORM'; payload: Task }
  | { type: 'SET_CURRENT_EDITING_TASK'; payload: Task }
  | { type: 'SET_ERROR'; payload?: string }
  | { type: 'CLEAR_ERROR' }

// Reducer函数
const taskStateReducer = (state: TaskState, action: TaskAction): TaskState => {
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
        currentEditingTask: action.payload
      }
    
    case 'SET_CURRENT_EDITING_TASK':
      return { ...state, currentEditingTask: action.payload }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, uiState: 'error' }
    
    case 'CLEAR_ERROR':
      return { ...state, error: undefined, uiState: 'idle' }
    
    default:
      return state
  }
}

// Hook主体
export const useTaskState = (initialTask: Task) => {
  const initialState: TaskState = {
    uiState: 'idle',
    isMenuOpen: false,
    showColorPicker: false,
    editTitle: initialTask.title,
    editDescription: initialTask.description || '',
    currentEditingTask: initialTask
  }

  const [state, dispatch] = useReducer(taskStateReducer, initialState)

  // 封装的动作函数
  const actions = {
    setUIState: useCallback((uiState: TaskUIState) => {
      dispatch({ type: 'SET_UI_STATE', payload: uiState })
    }, []),

    toggleMenu: useCallback(() => {
      dispatch({ type: 'TOGGLE_MENU' })
    }, []),

    closeMenu: useCallback(() => {
      dispatch({ type: 'CLOSE_MENU' })
    }, []),

    showColorPicker: useCallback(() => {
      dispatch({ type: 'SHOW_COLOR_PICKER' })
    }, []),

    hideColorPicker: useCallback(() => {
      dispatch({ type: 'HIDE_COLOR_PICKER' })
    }, []),

    setEditTitle: useCallback((title: string) => {
      dispatch({ type: 'SET_EDIT_TITLE', payload: title })
    }, []),

    setEditDescription: useCallback((description: string) => {
      dispatch({ type: 'SET_EDIT_DESCRIPTION', payload: description })
    }, []),

    resetEditForm: useCallback((task: Task) => {
      dispatch({ type: 'RESET_EDIT_FORM', payload: task })
    }, []),

    setCurrentEditingTask: useCallback((task: Task) => {
      dispatch({ type: 'SET_CURRENT_EDITING_TASK', payload: task })
    }, []),

    setError: useCallback((error?: string) => {
      dispatch({ type: 'SET_ERROR', payload: error })
    }, []),

    clearError: useCallback(() => {
      dispatch({ type: 'CLEAR_ERROR' })
    }, [])
  }

  return {
    state,
    actions
  }
}