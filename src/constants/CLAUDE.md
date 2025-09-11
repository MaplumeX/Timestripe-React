# Constants模块 - 常量定义系统

[根目录](../../CLAUDE.md) > [src](../) > **constants**

## 变更记录 (Changelog)
- **2025-09-11 14:01:21** - 初始化constants模块文档

## 模块职责

Constants模块负责管理应用程序中的所有常量定义，包括时间导航限制、拖拽动画配置、容器标识符、视图类型映射等。通过集中化的常量管理，确保代码的可维护性和类型安全。

## 入口与启动

- **主入口**: `src/constants/viewConstants.ts`
- **模块类型**: 常量定义模块
- **导出方式**: 命名导出，使用 `as const` 确保类型安全

## 常量分类

### 1. 时间导航常量 (TIME_NAVIGATION)
```typescript
export const TIME_NAVIGATION = {
  MIN_YEAR: 2020,
  MAX_YEAR: 2050,
  MIN_DATE: new Date(2020, 0, 1),
  MAX_DATE: new Date(2050, 11, 31)
} as const
```
- **用途**: 限制时间导航的有效范围
- **作用**: 防止用户导航到无意义的时间范围，保护系统性能

### 2. 拖拽动画常量 (DRAG_ANIMATION)
```typescript
export const DRAG_ANIMATION = {
  DURATION: 150,
  CUSTOM_ORDER_STEP: 100
} as const
```
- **DURATION**: 拖拽动画持续时间（毫秒）
- **CUSTOM_ORDER_STEP**: 自定义排序步长，确保排序数值的合理分布

### 3. 容器ID前缀 (CONTAINER_PREFIXES)
```typescript
export const CONTAINER_PREFIXES = {
  DAY: 'day',
  WEEK: 'week', 
  MONTH: 'month',
  YEAR: 'year'
} as const
```
- **用途**: 为拖拽容器生成统一的ID前缀
- **确保**: 不同时间维度的容器具有唯一标识符

### 4. 视图类型映射 (VIEW_TO_TIME_CONTEXT)
```typescript
export const VIEW_TO_TIME_CONTEXT = {
  days: 'day',
  weeks: 'week',
  months: 'month', 
  years: 'year',
  dashboard: 'dashboard'
} as const
```
- **用途**: 将视图名称映射到对应的时间上下文
- **支持**: HorizonsDashboard和各种Views的时间上下文匹配

### 5. 上下文列映射 (VIEW_TO_CONTEXT)
```typescript
export const VIEW_TO_CONTEXT = {
  days: { type: 'week', key: 'weekContext' },
  weeks: { type: 'month', key: 'monthContext' },
  months: { type: 'year', key: 'yearContext' }
} as const
```
- **用途**: 定义每个视图的上下文列配置
- **层级关系**: 日->周，周->月，月->年的上下文层级

### 6. 默认排序配置 (DEFAULT_SORT_CONFIG)
```typescript
export const DEFAULT_SORT_CONFIG = {
  type: 'createdAt',
  direction: 'desc'
} as const
```
- **用途**: 提供系统默认的排序方式
- **策略**: 按创建时间降序排列

## 关键依赖与配置

### 类型安全设计
- 所有常量使用 `as const` 断言，确保字面量类型
- 支持TypeScript严格模式下的类型推断
- 提供IDE智能提示和自动补全

### 无外部依赖
- 纯JavaScript/TypeScript常量定义
- 不依赖任何外部库或模块
- 可被其他模块安全导入

## 使用模式

### 导入方式
```typescript
import { 
  TIME_NAVIGATION, 
  DRAG_ANIMATION,
  CONTAINER_PREFIXES,
  VIEW_TO_TIME_CONTEXT,
  DEFAULT_SORT_CONFIG 
} from '../constants/viewConstants'
```

### 典型使用场景
1. **时间导航边界检查**
   ```typescript
   const isValidYear = year >= TIME_NAVIGATION.MIN_YEAR && 
                      year <= TIME_NAVIGATION.MAX_YEAR
   ```

2. **容器ID生成**
   ```typescript
   const containerId = `${CONTAINER_PREFIXES.DAY}-${dateString}`
   ```

3. **视图映射**
   ```typescript
   const timeContext = VIEW_TO_TIME_CONTEXT[activeView]
   ```

## 设计原则

### 1. 集中化管理
- 所有应用常量集中在constants模块
- 避免魔术数字和字符串散布在代码中
- 便于统一修改和维护

### 2. 类型安全
- 使用 `as const` 确保类型推断
- 支持严格的TypeScript检查
- 提供编译时错误检测

### 3. 语义清晰
- 常量名称具有明确的语义
- 分组结构反映使用场景
- 易于理解和使用

## 扩展建议

### 即将需要的常量
1. **颜色主题常量**: 系统默认颜色配置
2. **存储键常量**: localStorage和IndexedDB键名
3. **API端点常量**: 如果引入后端API
4. **国际化常量**: 语言代码和格式配置

### 重构建议
1. **拆分文件**: 当常量增多时，按功能拆分到不同文件
2. **环境配置**: 区分开发和生产环境的常量
3. **动态配置**: 考虑从配置文件或环境变量读取部分常量

## 常见问题 (FAQ)

**Q: 为什么使用 `as const` 断言？**
A: `as const` 确保TypeScript将常量推断为字面量类型而不是宽泛的类型，提供更好的类型安全和IDE支持。

**Q: 可以在运行时修改这些常量吗？**
A: 不可以，这些常量在编译时确定，运行时为只读。如需动态配置，应考虑使用配置对象。

**Q: 如何添加新的常量？**
A: 保持现有的分组结构，添加语义清晰的常量名，并使用 `as const` 断言。

## 相关文件清单

```
src/constants/
├── viewConstants.ts          # 主要常量定义文件
└── CLAUDE.md                # 本文档
```

## 模块统计

- **文件数量**: 1个
- **常量组**: 6个主要常量对象
- **类型安全**: 100%使用严格类型
- **外部依赖**: 0个
- **使用模块**: components, hooks, utils

---

*本文档生成时间: 2025-09-11 14:01:21*