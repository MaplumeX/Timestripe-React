# 时间范围显示工具 (timeRangeDisplay.ts)

## 概述

`timeRangeDisplay.ts` 提供了智能的时间范围显示功能，能够根据目标的时间精度（day、week、month、year）自动生成相应格式的时间显示文本。

## 主要功能

### 1. 智能时间格式检测

系统会自动检测目标的时间精度：
- **Day级别**: 如果目标有 `plannedDay` 字段
- **Week级别**: 如果目标有 `plannedWeek` 和 `plannedYear` 字段
- **Month级别**: 如果目标有 `plannedMonth` 和 `plannedYear` 字段  
- **Year级别**: 如果目标只有 `plannedYear` 字段

### 2. 相对时间显示

#### Day级别目标
- `Today` - 今天的目标
- `Tomorrow` - 明天的目标
- `Yesterday` - 昨天的目标
- `Monday`, `Tuesday`, etc. - 本周内的其他日期
- `March 15` - 更远的日期

#### Week级别目标
- `This Week` - 当前周的目标
- `Next Week` - 下一周的目标
- `Last Week` - 上一周的目标
- `W38, 2024` - 更远的周数

#### Month级别目标
- `This Month` - 当前月的目标
- `Next Month` - 下个月的目标
- `Last Month` - 上个月的目标
- `March` - 当前年份的其他月份
- `March 2024` - 其他年份的月份

#### Year级别目标
- `This Year` - 当前年的目标
- `Next Year` - 下一年的目标
- `Last Year` - 去年的目标
- `2024` - 其他年份

## API参考

### generateTimeRangeDisplay(goal: Goal): string

生成完整的时间范围显示文本。

```typescript
import { generateTimeRangeDisplay } from '../utils/timeRangeDisplay'

// 日级别目标
const dayGoal = {
  plannedDay: new Date('2024-03-15'),
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(dayGoal)) // "March 15" 或 "Today"

// 周级别目标
const weekGoal = {
  plannedWeek: 38,
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(weekGoal)) // "W38, 2024" 或 "This Week"

// 月级别目标
const monthGoal = {
  plannedMonth: 3,
  plannedYear: 2024
}
console.log(generateTimeRangeDisplay(monthGoal)) // "March 2024" 或 "This Month"
```

### generateShortTimeRangeDisplay(goal: Goal): string

生成简短的时间范围显示，适用于空间受限的场景。

```typescript
// 相同的目标，但显示更简洁
console.log(generateShortTimeRangeDisplay(dayGoal)) // "Mar 15" 或 "Today"
console.log(generateShortTimeRangeDisplay(weekGoal)) // "W38" 或 "This Week"
console.log(generateShortTimeRangeDisplay(monthGoal)) // "Mar" 或 "This Month"
```

### getTimeRangeTheme(goal: Goal): 'day' | 'week' | 'month' | 'year'

获取目标的时间精度主题，用于UI颜色区分。

```typescript
const theme = getTimeRangeTheme(goal)
// 可用于应用不同的CSS类或颜色主题
```

## 使用场景

### 1. GoalEditModal 的 date-stamp

```typescript
// 在GoalEditModal中显示智能时间范围
const renderBreadcrumb = () => {
  if (goal?.parentId && parentPath.length > 0) {
    return (
      <div className="breadcrumb-container">
        {/* 面包屑路径 */}
        <span className="breadcrumb-current">
          {generateTimeRangeDisplay(goal)}
        </span>
      </div>
    )
  }
  
  return generateTimeRangeDisplay(goal!)
}
```

### 2. 目标列表项

```typescript
// 在目标列表中显示时间范围
function GoalListItem({ goal }) {
  return (
    <div className="c-goal">
      <span className="c-goal__title">{goal.title}</span>
      <span className="c-goal__time-range">
        {generateShortTimeRangeDisplay(goal)}
      </span>
    </div>
  )
}
```

### 3. 目标卡片

```typescript
// 在目标卡片中显示详细时间信息
function GoalCard({ goal }) {
  const timeTheme = getTimeRangeTheme(goal)
  
  return (
    <div className={`c-goal-card c-goal-card--${timeTheme}`}>
      <h3>{goal.title}</h3>
      <div className="c-goal-card__meta">
        <span className="time-range">
          {generateTimeRangeDisplay(goal)}
        </span>
      </div>
    </div>
  )
}
```

## CSS样式建议

```css
/* 不同时间精度的颜色主题 */
.c-goal-card--day { border-left: 4px solid #10b981; }
.c-goal-card--week { border-left: 4px solid #3b82f6; }
.c-goal-card--month { border-left: 4px solid #8b5cf6; }
.goal-card--year { border-left: 4px solid #f59e0b; }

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
  goal: Goal, 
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
  goal: Goal,
  options?: TimeDisplayOptions
): string => {
  // 根据options自定义显示格式
}
```

### 3. 时区支持

```typescript
export const generateTimeRangeDisplay = (
  goal: Goal,
  timezone?: string
): string => {
  // 支持不同时区的时间显示
}
```

## 注意事项

1. **性能考虑**: 函数中避免了复杂的日期计算，大部分操作都是O(1)复杂度
2. **边界处理**: 对于缺失时间字段的目标，会优雅降级到显示创建日期
3. **类型安全**: 所有函数都有完整的TypeScript类型支持
4. **一致性**: 与现有的时间处理工具保持一致的设计模式

## 测试建议

```typescript
describe('timeRangeDisplay', () => {
  test('显示相对时间 - Today', () => {
    const goal = {
      plannedDay: new Date(),
      plannedYear: new Date().getFullYear()
    }
    expect(generateTimeRangeDisplay(goal)).toBe('Today')
  })
  
  test('显示周范围 - This Week', () => {
    const now = new Date()
    const goal = {
      plannedWeek: getWeekNumber(now),
      plannedYear: now.getFullYear()
    }
    expect(generateTimeRangeDisplay(goal)).toBe('This Week')
  })
  
  // 更多测试用例...
})
```
