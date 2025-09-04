import { useState } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { DataProvider } from './contexts/DataContext'
import { SettingsProvider } from './contexts/SettingsContext'
import './App.css'

export type ActiveModule = 'horizons' | 'calendar' | 'progress'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')

  return (
    <SettingsProvider>
      <DataProvider>
        <div className={`app ${activeModule === 'calendar' ? 'no-secondary-sidebar' : ''}`}>
          <PrimaryIconBar 
            activeModule={activeModule} 
            onModuleChange={setActiveModule} 
          />
          {/* 仅在非calendar模块时显示secondary-sidebar */}
          {activeModule !== 'calendar' && (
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
    </SettingsProvider>
  )
}

export default App