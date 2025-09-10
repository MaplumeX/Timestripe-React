import { useState, useEffect } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { DataProvider } from './contexts/DataContext'
import { SettingsProvider, useSettings } from './contexts/SettingsContext'
import { ActiveModule, ActiveView } from './types'
import './App.css'

function AppContent() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')
  const { currentTheme } = useSettings()

  // 应用主题到根元素
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme)
    
    // 避免主题切换时的闪烁
    document.documentElement.setAttribute('data-theme-transitioning', 'true')
    const timer = setTimeout(() => {
      document.documentElement.removeAttribute('data-theme-transitioning')
    }, 200)
    
    return () => clearTimeout(timer)
  }, [currentTheme])

  return (
    <DataProvider>
      <div className={`app ${(activeModule === 'calendar' || activeModule === 'workspace') ? 'no-secondary-sidebar' : ''}`}>
        <PrimaryIconBar 
          activeModule={activeModule} 
          onModuleChange={setActiveModule} 
        />
        {activeModule !== 'calendar' && activeModule !== 'workspace' && (
          <SecondarySidebar 
            activeModule={activeModule}
            activeView={activeView}
            onViewChange={setActiveView}
            onModuleChange={setActiveModule}
          />
        )}
        <MainContent 
          activeModule={activeModule}
          activeView={activeView}
        />
        <RightAmbientBar />
      </div>
    </DataProvider>
  )
}

function App() {
  return (
    <SettingsProvider>
      <AppContent />
    </SettingsProvider>
  )
}

export default App