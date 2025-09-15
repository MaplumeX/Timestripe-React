import { useState, useEffect, useCallback } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { PinnedTasksModal } from './components/common/PinnedTasksModal'
import { TaskEditModal } from './components/common/TaskEditModal'
import { DataProvider } from './contexts/DataContext'
import { SettingsProvider, useSettings } from './contexts/SettingsContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { ActiveModule, ActiveView, Task } from './types'
import './App.css'

function AppContent() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')
  const [showPinnedTasksModal, setShowPinnedTasksModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [showTaskEditModal, setShowTaskEditModal] = useState(false)
  const { currentTheme } = useSettings()

  // 处理从收藏任务打开任务编辑模态框
  const handleOpenTaskFromPinned = useCallback((task: Task) => {
    setSelectedTask(task)
    setShowTaskEditModal(true)
    setShowPinnedTasksModal(false)
  }, [])

  // 处理TaskEditModal关闭
  const handleCloseTaskEditModal = useCallback(() => {
    setShowTaskEditModal(false)
    setSelectedTask(null)
  }, [])

  // 处理任务更新
  const handleTaskUpdated = useCallback((updates: Partial<Task>) => {
    if (selectedTask) {
      setSelectedTask(prev => prev ? { ...prev, ...updates } : null)
    }
  }, [selectedTask])

  // 处理任务删除
  const handleTaskDeleted = useCallback(() => {
    handleCloseTaskEditModal()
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
            onShowPinnedTasks={() => setShowPinnedTasksModal(true)}
            onOpenTaskEdit={handleOpenTaskFromPinned}
          />
        )}
        <MainContent 
          activeModule={activeModule}
          activeView={activeView}
        />
        <RightAmbientBar />
        
        {/* PinnedTasksModal */}
        <PinnedTasksModal
          isOpen={showPinnedTasksModal}
          onClose={() => setShowPinnedTasksModal(false)}
          onNavigateToTask={handleOpenTaskFromPinned}
        />

        {/* TaskEditModal */}
        {selectedTask && (
          <TaskEditModal
            isOpen={showTaskEditModal}
            task={selectedTask}
            onClose={handleCloseTaskEditModal}
            onTaskUpdated={handleTaskUpdated}
            onTaskDeleted={handleTaskDeleted}
          />
        )}
      </div>
    </DataProvider>
  )
}

function App() {
  return (
    <NotificationProvider>
      <SettingsProvider>
        <AppContent />
      </SettingsProvider>
    </NotificationProvider>
  )
}

export default App