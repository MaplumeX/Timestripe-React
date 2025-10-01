import { useState, useEffect, useCallback } from 'react'
import { PrimaryIconBar } from './components/layout/PrimaryIconBar'
import { SecondarySidebar } from './components/layout/SecondarySidebar'
import { MainContent } from './components/layout/MainContent'
import { RightAmbientBar } from './components/layout/RightAmbientBar'
import { TaskEditModal } from './components/common/TaskEditModal'
import { DataProvider, useData } from './contexts/DataContext'
import { SettingsProvider, useSettings } from './contexts/SettingsContext'
import { NotificationProvider } from './contexts/NotificationContext'
import { ActiveModule, ActiveView, Task } from './types'
import './App.css'

function AppWithData() {
  const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [showTaskEditModal, setShowTaskEditModal] = useState(false)
  const { currentTheme } = useSettings()
  const { tasks } = useData()

  // 根据selectedTaskId从最新的tasks数组中获取任务数据，确保状态同步
  const selectedTask = selectedTaskId ? tasks.find(t => t.id === selectedTaskId) || null : null

  // 处理从收藏任务打开任务编辑模态框
  const handleOpenTaskFromPinned = useCallback((task: Task) => {
    setSelectedTaskId(task.id)
    setShowTaskEditModal(true)
  }, [])

  // 处理TaskEditModal关闭
  const handleCloseTaskEditModal = useCallback(() => {
    setShowTaskEditModal(false)
    setSelectedTaskId(null)
  }, [])

  // 处理任务更新 - 现在不需要手动更新状态，因为DataContext会自动更新
  const handleTaskUpdated = useCallback((updates: Partial<Task>) => {
    // selectedTask现在直接从DataContext.tasks获取，会自动反映最新状态
    // 不需要手动更新selectedTask状态
  }, [])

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
          onOpenTaskEdit={handleOpenTaskFromPinned}
        />
      )}
      <MainContent 
        activeModule={activeModule}
        activeView={activeView}
      />
      <RightAmbientBar />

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
        <AppContent />
      </SettingsProvider>
    </NotificationProvider>
  )
}

export default App