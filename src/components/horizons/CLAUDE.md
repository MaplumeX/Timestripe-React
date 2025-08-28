[根目录](../../../CLAUDE.md) > [src](../../) > [components](../) > **horizons**

# 时间地平线模块

## 模块职责

时间地平线模块是 OpenHorizons 的核心特色功能，实现了独特的多列时间管理视图。用户可以在不同时间粒度（时/日/周/月/年）间无缝切换，实现从宏观规划到具体执行的完整时间管理体验。

核心功能包括：
- **多列仪表盘视图**：同时展示4个时间维度的任务
- **单一时间视图**：专注于特定时间粒度的深度管理
- **时间导航控制**：前进/后退/回到今天的直观操作
- **任务时间分配**：将任务精确分配到对应时间段

## 入口与启动

### 主要入口点
- `HorizonsDashboard.tsx` - 多列仪表盘的主控制器，处理时间导航和视图切换
- `DayColumn.tsx` / `WeekColumn.tsx` / `MonthColumn.tsx` / `YearColumn.tsx` - 各时间维度的列组件
- `DaysView.tsx` / `WeeksView.tsx` / `MonthsView.tsx` / `YearsView.tsx` - 单一时间视图组件

### 组件层级关系
```
HorizonsDashboard
├── 仪表盘模式 (activeView === 'dashboard')
│   ├── DayColumn (referenceDate, navigation handlers)
│   ├── WeekColumn (referenceDate, navigation handlers)
│   ├── MonthColumn (referenceDate, navigation handlers)
│   └── YearColumn (referenceDate, navigation handlers)
└── 单视图模式 (activeView !== 'dashboard')
    ├── DaysView
    ├── WeeksView
    ├── MonthsView
    └── YearsView
```

## 对外接口

### HorizonsDashboard Props
```typescript
interface HorizonsDashboardProps {
  activeView: ActiveView  // 'dashboard' | 'hours' | 'days' | 'weeks' | 'months' | 'years'
}
```

### 时间列组件通用接口
```typescript
interface TimeColumnProps {
  referenceDate: Date
  onPrev: () => void
  onToday: () => void  
  onNext: () => void
  prevDisabled: boolean
  nextDisabled: boolean
  todayDisabled: boolean
}
```

### 导航限制
- **时间范围**: 2020年1月1日 - 2050年12月31日
- **年份边界检查**: 防止用户导航到无效时间范围
- **今天按钮状态**: 当前已在今天时自动禁用

## 关键依赖与配置

### 内部依赖
- `../../contexts/DataContext` - 获取任务数据和loading状态
- `../../types/index.ts` - ActiveView类型定义
- `../task/TaskItem.tsx` - 任务显示组件

### 时间计算工具
- 周开始日计算（周一为起始）
- 月份边界处理
- 年份切换逻辑
- 今天状态判断

### 数据流
```typescript
const { loading, error } = useData()  // 全局数据状态
const [currentDate, setCurrentDate] = useState(new Date())  // 当前参考日期
```

## 数据模型

### 时间导航状态
```typescript
// 中心化的时间状态管理
const [currentDate, setCurrentDate] = useState(new Date())

// 导航函数示例
const goToPrevDay = () => {
  setCurrentDate(prevDate => {
    const newDate = new Date(prevDate)
    newDate.setDate(prevDate.getDate() - 1)
    
    // 年份限制检查
    if (newDate.getFullYear() < 2020) {
      return new Date(2020, 0, 1)
    }
    
    return newDate
  })
}
```

### 任务过滤逻辑
每个时间列都会根据其时间粒度过滤和展示相应的任务：
- **Day列**: 显示 `plannedDay` 匹配当前日期的任务
- **Week列**: 显示 `plannedWeek` 匹配当前周的任务  
- **Month列**: 显示 `plannedMonth` 匹配当前月的任务
- **Year列**: 显示 `plannedYear` 匹配当前年的任务

## 测试与质量

### 当前测试状态
- 手动测试覆盖时间导航功能
- 边界条件测试（年份限制）
- 任务显示一致性验证

### 性能考虑
- React.memo 优化列组件渲染
- 时间计算函数的 useCallback 缓存
- 大量任务数据的虚拟化（待实现）

### 已知问题
- `HoursView` 功能暂时隐藏（`display: 'none'`）
- 移动端适配不完善
- 跨时间段拖拽功能缺失

## 常见问题 (FAQ)

### Q: 为什么HoursView被隐藏了？
A: 小时级时间管理的UX设计还未完善，当前版本优先保证日/周/月/年四个维度的稳定性。可通过移除`style={{ display: 'none' }}`恢复。

### Q: 时间导航的年份限制是否可以调整？
A: 可以修改各导航函数中的边界检查逻辑。当前设定为2020-2050是为了防止极端情况下的性能问题。

### Q: 如何添加新的时间粒度？
A: 需要同时更新：
1. `ActiveView` 类型定义
2. 创建对应的Column和View组件  
3. 在HorizonsDashboard中添加渲染逻辑
4. 扩展时间导航函数

### Q: 多列视图的性能如何优化？
A: 建议实现：
- 任务虚拟化滚动
- 智能的数据预加载
- 列组件的懒加载
- 时间范围外任务的延迟渲染

## 相关文件清单

```
src/components/horizons/
├── HorizonsDashboard.tsx   # 主仪表盘控制器（255行）
├── 列组件/
│   ├── DayColumn.tsx       # 日列视图
│   ├── WeekColumn.tsx      # 周列视图  
│   ├── MonthColumn.tsx     # 月列视图
│   └── YearColumn.tsx      # 年列视图
├── 单视图/
│   ├── HoursView.tsx       # 小时视图（隐藏）
│   ├── DaysView.tsx        # 日单视图
│   ├── WeeksView.tsx       # 周单视图
│   ├── MonthsView.tsx      # 月单视图
│   └── YearsView.tsx       # 年单视图
└── CurationPanel.tsx       # 策划面板（功能待完善）
```

### 代码统计
- **总行数**: 约2000行（估算）
- **核心逻辑**: HorizonsDashboard（255行）
- **组件数量**: 10个主要组件
- **TypeScript**: 100%类型覆盖

## 变更记录 (Changelog)

### 2025-08-28 - 当前状态
- 多列仪表盘基础功能完整
- 时间导航逻辑稳定运行
- 年份边界限制已实施
- HoursView暂时禁用待优化
- 单一时间视图组件就绪

### 未来规划
- 恢复并完善 HoursView 功能
- 添加拖拽重排序支持
- 实现跨时间段任务移动
- 移动端响应式适配
- 性能优化（虚拟化滚动）

---

*最后更新: 2025年08月28日 22:28:32*