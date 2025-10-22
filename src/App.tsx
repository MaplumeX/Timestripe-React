import { useState, useEffect, useCallback } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { GoalEditModal } from './components/common/GoalEditModal'
import { DataProvider, useData } from './contexts/DataContext'
import { SettingsProvider, useSettings } from './contexts/SettingsContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { SyncProvider } from './contexts/SyncContext'
import { AuthProvider } from './contexts/AuthContext'
import { ActiveModule, ActiveView, Goal } from './types'
import './App.scss'

function AppWithData() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [showGoalEditModal, setShowGoalEditModal] = useState(false)
  const { currentTheme } = useSettings()
  const { goals } = useData()

  // 根据selectedGoalId从最新的goals数组中获取目标数据，确保状态同步
  const selectedGoal = selectedGoalId ? goals.find(t => t.id === selectedGoalId) || null : null

  // 处理从收藏目标打开目标编辑模态框
  const handleOpenGoalFromPinned = useCallback((goal: Goal) => {
    setSelectedGoalId(goal.id)
    setShowGoalEditModal(true)
  }, [])

  // 处理GoalEditModal关闭
  const handleCloseGoalEditModal = useCallback(() => {
    setShowGoalEditModal(false)
    setSelectedGoalId(null)
  }, [])

  // 处理目标更新 - 现在不需要手动更新状态，因为DataContext会自动更新
  const handleGoalUpdated = useCallback((updates: Partial<Goal>) => {
    void updates
    // selectedGoal现在直接从DataContext.goals获取，会自动反映最新状态
    // 不需要手动更新selectedGoal状态
  }, [])

  // 处理目标删除
  const handleGoalDeleted = useCallback(() => {
    handleCloseGoalEditModal()
  }, [])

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
          onOpenGoalEdit={handleOpenGoalFromPinned}
        />
      )}
      <MainContent 
        activeModule={activeModule}
        activeView={activeView}
      />
      <RightAmbientBar />

      {/* GoalEditModal */}
      {selectedGoal && (
        <GoalEditModal
          isOpen={showGoalEditModal}
          goal={selectedGoal}
          onClose={handleCloseGoalEditModal}
          onGoalUpdated={handleGoalUpdated}
          onGoalDeleted={handleGoalDeleted}
        />
      )}
    </div>
  )
}

function AppContent() {
  return (
    <DataProvider>
      <AppWithData />
    </DataProvider>
  )
}

function App() {
  return (
    <NotificationProvider>
      <SettingsProvider>
        <AuthProvider>
          <SyncProvider>
            <AppContent />
          </SyncProvider>
        </AuthProvider>
      </SettingsProvider>
    </NotificationProvider>
  )
}

export default App
