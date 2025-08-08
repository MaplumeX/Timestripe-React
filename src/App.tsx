import { useState } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { DataProvider } from './contexts/DataContext'
import './App.css'

export type ActiveModule = 'horizons' | 'calendar' | 'progress'
export type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

function App() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')

  return (
    <DataProvider>
      <div className="app">
        <PrimaryIconBar 
          activeModule={activeModule} 
          onModuleChange={setActiveModule} 
        />
        <SecondarySidebar 
          activeModule={activeModule}
          activeView={activeView}
          onViewChange={setActiveView}
        />
        <MainContent 
          activeModule={activeModule}
          activeView={activeView}
        />
        <RightAmbientBar />
      </div>
    </DataProvider>
  )
}

export default App