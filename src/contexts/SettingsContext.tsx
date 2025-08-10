import React, { createContext, useContext, useEffect, useState } from 'react'

export type DateDisplayMode = 'chinese' | 'english'

interface SettingsContextType {
  dateDisplayMode: DateDisplayMode
  setDateDisplayMode: (mode: DateDisplayMode) => void
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}

interface SettingsProviderProps {
  children: React.ReactNode
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({ children }) => {
  const [dateDisplayMode, setDateDisplayModeState] = useState<DateDisplayMode>('chinese')

  // 从 localStorage 加载设置
  useEffect(() => {
    const savedMode = localStorage.getItem('dateDisplayMode') as DateDisplayMode
    if (savedMode === 'chinese' || savedMode === 'english') {
      setDateDisplayModeState(savedMode)
    }
  }, [])

  // 保存设置到 localStorage
  const setDateDisplayMode = (mode: DateDisplayMode) => {
    setDateDisplayModeState(mode)
    localStorage.setItem('dateDisplayMode', mode)
  }

  const value: SettingsContextType = {
    dateDisplayMode,
    setDateDisplayMode
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}
