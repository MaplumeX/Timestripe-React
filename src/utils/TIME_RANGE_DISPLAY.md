# 时间范围显示工具 (timeRangeDisplay.ts)

## 概述

`timeRangeDisplay.ts` 提供了智能的时间范围显示功能，能够根据任务的时间精度（day、week、month、year）自动生成相应格式的时间显示文本。

## 主要功能

### 1. 智能时间格式检测

系统会自动检测任务的时间精度：
- **Day级别**: 如果任务有 `plannedDay` 字段
- **Week级别**: 如果任务有 `plannedWeek` 和 `plannedYear` 字段
- **Month级别**: 如果任务有 `plannedMonth` 和 `plannedYear` 字段  
- **Year级别**: 如果任务只有 `plannedYear` 字段

### 2. 相对时间显示

#### Day级别任务
- `Today` - 今天的任务
- `Tomorrow` - 明天的任务
- `Yesterday` - 昨天的任务
- `Monday`, `Tuesday`, etc. - 本周内的其他日期
- `March 15` - 更远的日期

#### Week级别任务
- `This Week` - 当前周的任务
- `Next Week` - 下一周的任务
- `Last Week` - 上一周的任务
- `W38, 2024` - 更远的周数

#### Month级别任务
- `This Month` - 当前月的任务
- `Next Month` - 下个月的任务
- `Last Month` - 上个月的任务
- `March` - 当前年份的其他月份
- `March 2024` - 其他年份的月份

#### Year级别任务
- `This Year` - 当前年的任务
- `Next Year` - 下一年的任务
- `Last Year` - 去年的任务
- `2024` - 其他年份

## API参考

### generateTimeRangeDisplay(task: Task): string

生成完整的时间范围显示文本。

```typescript
import { generateTimeRangeDisplay } from '../utils/timeRangeDisplay'

// 日级别任务
const dayTask = {
  plannedDay: new Date('2024-03-15'),
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(dayTask)) // "March 15" 或 "Today"

// 周级别任务
const weekTask = {
  plannedWeek: 38,
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(weekTask)) // "W38, 2024" 或 "This Week"

// 月级别任务
const monthTask = {
  plannedMonth: 3,
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(monthTask)) // "March 2024" 或 "This Month"
```

### generateShortTimeRangeDisplay(task: Task): string

生成简短的时间范围显示，适用于空间受限的场景。

```typescript
// 相同的任务，但显示更简洁
console.log(generateShortTimeRangeDisplay(dayTask)) // "Mar 15" 或 "Today"
console.log(generateShortTimeRangeDisplay(weekTask)) // "W38" 或 "This Week"
console.log(generateShortTimeRangeDisplay(monthTask)) // "Mar" 或 "This Month"
```

### getTimeRangeTheme(task: Task): 'day' | 'week' | 'month' | 'year'

获取任务的时间精度主题，用于UI颜色区分。

```typescript
const theme = getTimeRangeTheme(task)
// 可用于应用不同的CSS类或颜色主题
```

## 使用场景

### 1. TaskEditModal 的 date-stamp

```typescript
// 在TaskEditModal中显示智能时间范围
const renderBreadcrumb = () => {
  if (task?.parentId && parentPath.length > 0) {
    return (
      <div className="breadcrumb-container">
        {/* 面包屑路径 */}
        <span className="breadcrumb-current">
          {generateTimeRangeDisplay(task)}
        </span>
      </div>
    )
  }
  
  return generateTimeRangeDisplay(task!)
}
```

### 2. 任务列表项

```typescript
// 在任务列表中显示时间范围
function TaskListItem({ task }) {
  return (
    <div className="task-item">
      <span className="task-title">{task.title}</span>
      <span className="task-time-range">
        {generateShortTimeRangeDisplay(task)}
      </span>
    </div>
  )
}
```

### 3. 任务卡片

```typescript
// 在任务卡片中显示详细时间信息
function TaskCard({ task }) {
  const timeTheme = getTimeRangeTheme(task)
  
  return (
    <div className={`task-card task-card--${timeTheme}`}>
      <h3>{task.title}</h3>
      <div className="task-meta">
        <span className="time-range">
          {generateTimeRangeDisplay(task)}
        </span>
      </div>
    </div>
  )
}
```

## CSS样式建议

```css
/* 不同时间精度的颜色主题 */
.task-card--day { border-left: 4px solid #10b981; }
.task-card--week { border-left: 4px solid #3b82f6; }
.task-card--month { border-left: 4px solid #8b5cf6; }
.task-card--year { border-left: 4px solid #f59e0b; }

/* 面包屑当前项突出显示 */
.breadcrumb-current {
  color: #ff8c00;
  font-weight: 600;
  padding: 2px 3px;
  border-radius: 4px;
  background-color: rgba(255, 140, 0, 0.1);
}

/* 时间范围标签样式 */
.time-range {
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
}
```

## 扩展建议

### 1. 国际化支持

可以扩展函数支持多语言：

```typescript
export const generateTimeRangeDisplay = (
  task: Task, 
  locale: 'en' | 'zh' = 'en'
): string => {
  // 根据locale参数返回不同语言的时间显示
}
```

### 2. 自定义格式

可以添加自定义格式选项：

```typescript
interface TimeDisplayOptions {
  format: 'relative' | 'absolute' | 'mixed'
  showYear: boolean
  shortForm: boolean
}

export const generateTimeRangeDisplay = (
  task: Task,
  options?: TimeDisplayOptions
): string => {
  // 根据options自定义显示格式
}
```

### 3. 时区支持

```typescript
export const generateTimeRangeDisplay = (
  task: Task,
  timezone?: string
): string => {
  // 支持不同时区的时间显示
}
```

## 注意事项

1. **性能考虑**: 函数中避免了复杂的日期计算，大部分操作都是O(1)复杂度
2. **边界处理**: 对于缺失时间字段的任务，会优雅降级到显示创建日期
3. **类型安全**: 所有函数都有完整的TypeScript类型支持
4. **一致性**: 与现有的时间处理工具保持一致的设计模式

## 测试建议

```typescript
describe('timeRangeDisplay', () => {
  test('显示相对时间 - Today', () => {
    const task = {
      plannedDay: new Date(),
      plannedYear: new Date().getFullYear()
    }
    expect(generateTimeRangeDisplay(task)).toBe('Today')
  })
  
  test('显示周范围 - This Week', () => {
    const now = new Date()
    const task = {
      plannedWeek: getWeekNumber(now),
      plannedYear: now.getFullYear()
    }
    expect(generateTimeRangeDisplay(task)).toBe('This Week')
  })
  
  // 更多测试用例...
})
```