[根目录](../../CLAUDE.md) > [src](../) > [components](../) > **layout**

# 布局系统模块

## 模块职责

布局系统是 OpenHorizons 的核心UI架构，实现了经典的四区域布局设计：

- **主导航栏（左）**：图标式导航，支持Horizons、Calendar、Progress模块切换
- **次级侧边栏（中左）**：上下文相关的文本导航和功能入口
- **主内容区域（中）**：动态内容展示区域，根据当前模块渲染不同视图
- **装饰区域（右）**：视觉装饰和未来功能预留空间

## 入口与启动

### 主要入口点
- `PrimaryIconBar.tsx` - 主导航栏组件
- `MainContent.tsx` - 内容路由和渲染逻辑
- `SecondarySidebar.tsx` - 次级导航和上下文菜单
- `RightAmbientBar.tsx` - 右侧装饰区域

### 组件关系
```
App.tsx
├── PrimaryIconBar (activeModule, onModuleChange)
├── SecondarySidebar (activeModule, activeView, onViewChange)
├── MainContent (activeModule, activeView)
└── RightAmbientBar
```

## 对外接口

### PrimaryIconBar Props
```typescript
interface PrimaryIconBarProps {
  activeModule: ActiveModule
  onModuleChange: (module: ActiveModule) => void
}
```

### MainContent Props
```typescript
interface MainContentProps {
  activeModule: ActiveModule
  activeView: ActiveView
}
```

### SecondarySidebar Props
```typescript
interface SecondarySidebarProps {
  activeModule: ActiveModule
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  onModuleChange: (module: ActiveModule) => void
}
```

## 关键依赖与配置

### 内部依赖
- `../../types/index.ts` - 类型定义（ActiveModule, ActiveView）
- `../horizons/HorizonsDashboard.tsx` - 时间地平线视图
- `../progress/ProgressView.tsx` - 进度追踪视图

### 样式依赖
- CSS类名基于模块功能命名
- 响应式布局支持（需进一步完善）
- Flexbox布局系统

## 数据模型

### 状态管理
布局系统本身是无状态的，状态由父组件App.tsx管理：

```typescript
// App.tsx中的状态
const [activeModule, setActiveModule] = useState<ActiveModule>('horizons')
const [activeView, setActiveView] = useState<ActiveView>('dashboard')
```

### 模块定义
```typescript
type ActiveModule = 'horizons' | 'calendar' | 'progress'
type ActiveView = 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'
```

## 测试与质量

### 当前测试状态
- 无自动化测试覆盖
- 依赖手动功能测试
- 布局响应性需要跨设备验证

### 质量监控
- TypeScript 严格类型检查
- Props 接口完整定义
- 组件职责单一明确

## 常见问题 (FAQ)

### Q: 如何添加新的模块？
A: 需要同时修改：
1. `types/index.ts` 中的 ActiveModule 类型
2. `PrimaryIconBar.tsx` 添加导航图标
3. `MainContent.tsx` 添加路由逻辑
4. `SecondarySidebar.tsx` 添加对应的侧边栏内容

### Q: 为什么采用四区域布局？
A: 参考Timestripe的设计理念，平衡功能密度与用户体验：
- 图标导航提供快速模块切换
- 文本导航提供详细的功能入口
- 主内容区域最大化信息展示空间
- 装饰区域提供视觉平衡

### Q: 响应式设计考虑？
A: 当前实现优先桌面端，移动端适配需要：
- 折叠式侧边栏
- 底部导航栏替代
- 内容区域优化

## 相关文件清单

```
src/components/layout/
├── PrimaryIconBar.tsx      # 主导航栏（88行）
├── SecondarySidebar.tsx    # 次级侧边栏（123行）
├── MainContent.tsx         # 内容路由（47行）
└── RightAmbientBar.tsx     # 装饰区域（14行）
```

## 变更记录 (Changelog)

### 2025-08-28 - 初始版本
- 四区域布局基础实现
- 模块切换逻辑完成
- TypeScript类型定义完善
- 日历模块占位符实现

---

*最后更新: 2025年08月28日 22:28:32*