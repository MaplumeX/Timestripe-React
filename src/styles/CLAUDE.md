[根目录](../../CLAUDE.md) > [src](../) > **styles**

# Styles - 样式系统模块

## 变更记录 (Changelog)
- **2025-09-11 14:01:21** - 新增样式系统模块文档

## 模块职责

样式系统模块负责管理 Timestripe React 的整体视觉风格与主题系统，提供一致的设计语言和动态主题切换能力。

## 核心特性

### 1. 双主题系统
- **浅色主题**: 默认主题，采用白色背景和深色文字
- **深色主题**: 通过 `[data-theme="dark"]` 选择器切换
- **系统跟随**: 支持跟随系统主题设置自动切换

### 2. CSS变量架构
```css
/* 五层背景系统 */
--bg-primary: 主背景（内容区域）
--bg-secondary: 次要背景（页面背景）
--bg-tertiary: 三级背景（侧边栏）
--bg-elevated: 浮起元素（模态框、卡片）
--bg-hover: 悬停状态背景

/* 六层文本层级 */
--text-primary: 主文本（标题、重要信息）
--text-secondary: 次要文本（描述、提示）
--text-tertiary: 三级文本（辅助信息）
--text-muted: 静音文本（不重要信息）
--text-placeholder: 占位符文本
--text-disabled: 禁用状态文本
```

### 3. 品牌色系统
- **主品牌色**: `#ff8c00` (橙色) - 保持跨主题一致性
- **功能色系**: 成功/警告/危险/信息 - 针对深色主题优化可读性

### 4. 阴影层级系统
```css
--shadow-xs: 微阴影（按钮边框等）
--shadow-sm: 小阴影（卡片）
--shadow-md: 中阴影（下拉菜单）
--shadow-lg: 大阴影（模态框）
--shadow-xl: 特大阴影（全局遮罩）
```

## 入口与启动

### 样式加载顺序
1. `src/styles/index.scss` - 全局基础样式（Sass）
2. `src/styles/themes.scss` - 主题系统定义（Sass）
3. 组件级CSS模块 - 特定功能样式

### 主题初始化
```typescript
// 主题由 SettingsContext 管理
// 通过 data-theme 属性控制文档级主题
document.documentElement.setAttribute('data-theme', 'dark')
```

## 关键接口

### 主题工具函数
```typescript
// src/utils/themeUtils.ts
getThemeColor(cssVariable: string): string
getThemeColors(cssVariables: string[]): Record<string, string>
getHeatmapColor(intensity: number, baseColor?: string): string
```

### 主题切换接口
```typescript
// SettingsContext
interface ThemeSystem {
  theme: 'light' | 'dark' | 'system'
  setTheme: (theme: ThemeType) => void
  isDarkMode: boolean
}
```

## 关键依赖

### 外部依赖
- **CSS Variables**: 现代浏览器原生支持
- **CSS Grid & Flexbox**: 布局系统

### 内部依赖
- `utils/themeUtils.ts`: 主题颜色动态获取
- `contexts/SettingsContext.tsx`: 主题状态管理
- `components/common/ThemeToggle.tsx`: 主题切换组件

## 架构设计

### 1. 分层样式策略
```
全局样式 (index.scss)
├── 重置样式 (CSS Reset)
├── 基础排版 (Typography)
└── 布局容器 (Layout Containers)

主题系统 (themes.scss)
├── 颜色变量定义
├── 阴影层级定义
└── 主题切换动画

组件样式 (Component CSS)
├── 模块化CSS
├── BEM命名规范
└── 主题变量引用
```

### 2. 响应式设计
```css
/* 移动端优化 */
@media (max-width: 768px) {
  .progress-view { padding: 16px; }
  .filter-buttons { flex-wrap: wrap; }
}
```

### 3. 性能优化
- **CSS变量缓存**: 减少重复计算
- **过渡动画优化**: 仅对必要属性应用动画
- **主题切换防闪烁**: `[data-theme-transitioning]` 临时禁用动画

## Progress模块专用样式

### 活动时间线样式
- 时间轴布局与排版
- 活动项卡片设计
- 过滤按钮组样式
- 日期选择器界面

### 响应式适配
- 移动端布局优化
- 触控友好的交互元素
- 文字大小与间距调整

## 常见问题 (FAQ)

### Q: 如何添加新的主题色？
A: 在 `themes.scss` 中添加CSS变量定义，并在两个主题中都提供对应的颜色值。

### Q: 组件如何获取动态主题色？
A: 使用 `themeUtils.getThemeColor()` 函数动态获取CSS变量值。

### Q: 如何确保新组件支持主题切换？
A: 使用CSS变量而非硬编码颜色值，避免使用固定的颜色常量。

## 相关文件清单

```
src/styles/
├── index.scss         # 全局样式
├── themes.scss        # 主题系统定义
└── CLAUDE.md         # 本文档

相关工具:
├── utils/themeUtils.ts      # 主题工具函数
├── contexts/SettingsContext # 主题状态管理
└── components/common/ThemeToggle # 主题切换组件
```

## 测试与质量

### 当前状态
- **视觉测试**: 手动测试两个主题的一致性
- **响应式测试**: 移动端与桌面端布局验证
- **性能测试**: 主题切换流畅性检查

### 建议改进
- 引入视觉回归测试工具
- 建立设计系统文档
- 增加无障碍性(a11y)检查

---

*本文档记录了样式系统的核心架构与使用方式，最后更新: 2025-09-11 14:01:21*
