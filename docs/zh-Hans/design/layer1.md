# Layer1 - 基础层级（Foundation）

## 概述

Layer1 是 Hikari 设计系统的基础层级，定义了全局 CSS 变量，为所有组件提供默认值。这些变量是整个设计系统的"单一事实来源"（Single Source of Truth）。

## 文件位置

```
packages/theme/styles/foundation.scss
```

## 变量分类

### 1. 颜色系统

#### 主色调
```scss
:root {
  // 品牌色
  --hi-color-primary: #ff4f00;           // 主色（橙红色）
  --hi-color-primary-light: #ff6b33;     // 主色浅色
  --hi-color-primary-dark: #cc3f00;      // 主色深色

  // 辅助色
  --hi-color-secondary: #3b82f6;         // 辅助色（蓝色）
  --hi-color-secondary-light: #60a5fa;
  --hi-color-secondary-dark: #2563eb;
}
```

#### 语义色
```scss
:root {
  // 状态色
  --hi-color-danger: #ef4444;            // 危险/错误
  --hi-color-warning: #f59e0b;           // 警告
  --hi-color-success: #22c55e;           // 成功
  --hi-color-info: #3b82f6;              // 信息
}
```

#### 文字颜色
```scss
:root {
  --hi-color-text-primary: rgba(0, 0, 0, 0.87);    // 主要文字
  --hi-color-text-secondary: rgba(0, 0, 0, 0.6);   // 次要文字
  --hi-color-text-disabled: rgba(0, 0, 0, 0.38);   // 禁用文字
  --hi-color-text-hint: rgba(0, 0, 0, 0.38);       // 提示文字
}
```

#### 背景颜色
```scss
:root {
  --hi-color-bg-primary: #ffffff;        // 主背景
  --hi-color-bg-secondary: #f5f5f5;      // 次背景
  --hi-color-bg-surface: #ffffff;        // 表面背景
  --hi-color-bg-overlay: rgba(0, 0, 0, 0.5); // 遮罩背景
}
```

#### 边框颜色
```scss
:root {
  --hi-color-border: rgba(0, 0, 0, 0.12);        // 默认边框
  --hi-color-border-light: rgba(0, 0, 0, 0.06);  // 浅边框
  --hi-color-border-focus: var(--hi-color-primary); // 焦点边框
}
```

### 2. 圆角系统

```scss
:root {
  // 基础圆角
  --hi-radius-none: 0;
  --hi-radius-sm: 4px;
  --hi-radius-md: 8px;
  --hi-radius-lg: 12px;
  --hi-radius-xl: 16px;
  --hi-radius-2xl: 24px;
  --hi-radius-full: 9999px;              // 全圆

  // 组件圆角
  --hi-radius-button: var(--hi-radius-md);
  --hi-radius-input: var(--hi-radius-md);
  --hi-radius-card: var(--hi-radius-lg);
  --hi-radius-modal: var(--hi-radius-xl);
}
```

### 3. 动画系统

#### 时长
```scss
:root {
  --hi-duration-instant: 0ms;            // 即时
  --hi-duration-fast: 150ms;             // 快速
  --hi-duration-normal: 300ms;           // 正常
  --hi-duration-slow: 500ms;             // 慢速
  --hi-duration-slower: 800ms;           // 更慢
}
```

#### 缓动函数
```scss
:root {
  --hi-ease-linear: linear;
  --hi-ease-in: cubic-bezier(0.4, 0, 1, 1);
  --hi-ease-out: cubic-bezier(0, 0, 0.2, 1);
  --hi-ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --hi-ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
  --hi-ease-smooth: cubic-bezier(0.25, 0.1, 0.25, 1);
}
```

### 4. 阴影系统

```scss
:root {
  // 基础阴影
  --hi-shadow-none: none;
  --hi-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --hi-shadow-md: 0 4px 6px rgba(0, 0, 0, 0.1);
  --hi-shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);
  --hi-shadow-xl: 0 20px 25px rgba(0, 0, 0, 0.15);

  // 发光阴影
  --hi-glow-color: rgba(255, 79, 0, 0.3);
  --hi-glow-sm: 0 0 8px var(--hi-glow-color);
  --hi-glow-md: 0 0 16px var(--hi-glow-color);
  --hi-glow-lg: 0 0 24px var(--hi-glow-color);
}
```

### 5. 间距系统

```scss
:root {
  --hi-spacing-0: 0;
  --hi-spacing-1: 0.25rem;               // 4px
  --hi-spacing-2: 0.5rem;                // 8px
  --hi-spacing-3: 0.75rem;               // 12px
  --hi-spacing-4: 1rem;                  // 16px
  --hi-spacing-5: 1.25rem;               // 20px
  --hi-spacing-6: 1.5rem;                // 24px
  --hi-spacing-8: 2rem;                  // 32px
}
```

### 6. 排版系统

```scss
:root {
  // 字体族（与 packages/vue/src/theme/fontContext.ts 保持同步）
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif;
  --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;

  // 字号
  --hi-font-size-xs: 0.75rem;            // 12px
  --hi-font-size-sm: 0.875rem;           // 14px
  --hi-font-size-base: 1rem;             // 16px
  --hi-font-size-lg: 1.125rem;           // 18px
  --hi-font-size-xl: 1.25rem;            // 20px
  --hi-font-size-2xl: 1.5rem;            // 24px

  // 行高
  --hi-line-height-tight: 1.25;
  --hi-line-height-normal: 1.5;
  --hi-line-height-relaxed: 1.75;

  // 字重
  --hi-font-weight-normal: 400;
  --hi-font-weight-medium: 500;
  --hi-font-weight-semibold: 600;
  --hi-font-weight-bold: 700;
}
```

### 7. 图标系统

```scss
:root {
  // 图标尺寸
  --hi-icon-size-xs: 12px;
  --hi-icon-size-sm: 16px;
  --hi-icon-size-md: 20px;
  --hi-icon-size-lg: 24px;
  --hi-icon-size-xl: 32px;

  // 图标颜色
  --hi-icon-color: var(--hi-color-text-primary);
  --hi-icon-color-secondary: var(--hi-color-text-secondary);
  --hi-icon-color-disabled: var(--hi-color-text-disabled);
}
```

### 8. Z-Index 系统（分组区间）

Z 层级遵循**单一注册上下文**模型：每个层级家族独占一个分组区间（band），
区间内成员按 DOM 顺序叠放（浏览器默认行为）；跨组顺序由 token 表统一管理。

```scss
:root {
  /* 0–9      局部 — 组件内部自足叠放（自含堆叠上下文） */
  --z-base: 0;
  --z-above: 1;
  --z-overlay: 2;
  --z-top: 3;

  /* 10–99    内容浮动 — 粘性列、页内提升、小地图 */
  --z-content: 10;
  --z-floating: 50;

  /* 100–199  应用框架 — 页眉、页脚、页眉弹层 */
  --z-header: 100;
  --z-footer: 110;
  --z-header-popup: 150;

  /* 200–899  应用覆盖 — 预留给应用级装饰 */
  /* 900–999  应用 sheet — 抽屉侧栏、底部弹层 */
  --z-sheet: 900;
  --z-sidebar: 900;

  /* 1000–1999 弹出层栈 — 由 usePopupManager 注册分配（1000 + 2n，
   *  栈空归零）。modal / drawer / popover / select 弹层 / 菜单 sheet /
   *  locale 选择器都必须注册；固定层（toast/tooltip/fatal/titlebar）不注册。 */
  --z-modal: 1000;
  --z-modal-base: 1000;
  --z-modal-step: 2;

  /* 固定层（高于弹出层栈，永不注册） */
  --z-toast: 9999;     /* 提示 */
  --z-tooltip: 10000;  /* 气泡提示 */
  /* --z-fatal: 10001    致命页（消费方定义） */
  /* --z-titlebar: 100001 原生标题栏（Tauri） */
  /* --z-top-layer: 100002 标题条之上层（hikari 的 #hk-top-root 专用，
   *   见 8.2；其余 100002 用途如面包屑由消费方定义） */
  /* --z-breadcrumb: 100002 模态栈面包屑（消费方定义） */
}
```

> 规则：overlay 类组件必须调用 `usePopupManager().register(kind)` 领取
> z 值（落在 1000–1999 区间），严禁硬编码 1000+ 的数值——否则后打开的
> modal（1000+2n）会盖住未注册的弹层。同 band 内多个成员依靠 DOM 顺序
> 自然堆叠，无需手工管理。

#### 8.1 窗口标题条层（chrome band 契约）

全局叠放次序的顶端是**窗口标题条层**（`--z-titlebar: 100001`）：所有浮动
层（modal 遮罩、toast、tooltip）都画在 `#hk-overlay-root` 内部，而标题条层
压在它之上——即 **内容 chrome < 浮动层 < 致命页 < 窗口标题条**。这样任何
modal 打开时窗口仍可拖动、窗控按钮仍可点击，标题条不会被 modal 遮罩压暗。
但自 2026-12-24 起，字幕带在窗口打开期间会戴上**自己的**遮罩腿（模糊 + 拦截
点击，拖动保留）：除窗控按钮外整条带子都视为被阻塞，见 WindowControls。

- `HkTitleBar`（真实标题条）自带该层。
- `HkAdminHeader` 的 `chrome` 模式（页头即窗口标题条）自动挂上该层。
- **宿主自绘标题条**（拖拽区行 + `HkWindowControls`，如 chest 聊天面的
  `s-header-bar--chrome` 与登录条）：给条元素挂 **`.hk-chrome-band`**
  class（`styles/admin-tokens.scss`）。该 class 只声明层级归属——弱规则
  给 `position: relative`（让 z 生效，宿主自带的 fixed/sticky 声明可覆盖），
  强规则（双写 class 提升 specificity）把 `z-index` 钉到标题条层。

**前提与几何兜底**：z 认领只在「条与 body 之间不存在 z < 90000 的堆叠
上下文祖先」时成立——宿主若用此类包裹层截留（如 chest 的 `#app` 壁纸
上下文），可改为声明几何腿 **`--hk-chrome-band-inset`**（顶部长度）：
modal 遮罩（含 blur plate）的顶端从此让位到标题条之下，完全不参与 z
竞争。两腿可同时声明，互为冗余；缺省 `0px` 保持全视口遮罩不变。

事故背景（2026-11-12）：chest 设置窗口与「屏幕与显示」托盘窗口打开时，整条
拖拽区被 modal 遮罩压暗、拖动与窗控全部失灵——宿主标题条从未认领过标题条层，
且 chest 的 `#app` 堆叠上下文使纯 z 方案失效，几何腿由此而来。

#### 8.2 标题条之上层（caption attachments，2026-11-17 用户裁决）

标题条是**页面**的最高主（任何 modal 遮罩都让位给它），但它自己的按钮打开的
**井**必须画在它之上——否则通知中心、账号菜单、工作区切换会被挂靠的那一行
压住。同理，被显式允许压在标题条上的 tooltip 也要画在它之上；而这份抬升是
**按触发器、只在显示期间动态授予**的。

落地 = `overlay/topRoot.ts` 的 `#hk-top-root`：与 overlay root 同构的
`isolation: isolate` fence，文档层 elevation `--hk-z-top-layer: 100002`
（位于 `--hk-z-titlebar: 100001` 之上，其余层级表不变）。

| 面 | 开关 |
|---|---|
| `HkPopover` / `HkSelectPanel` / `HkMenu` / `HkSelect` | `aboveChrome`（默认 false；宿主按 `isNative()` 传） |
| `HkNotificationBell` | `aboveChrome`（透传给面板） |
| `HkAdminHeader` 的 chrome 模式 | 内部头像菜单自动接 `aboveChrome` |
| `HkTooltip` / 文档级 tooltip 桥 | `allowBandOverlap` / `data-hk-tooltip-band-overlap`（动态；可挂在单个触发器上，也可**挂在整条 band 上一次**、子元素继承——最近的标记生效，显式 `false` 可向下豁免） |

落位语义：opt-in 的面板/气泡在 `#hk-top-root` 内仍按 popup manager 的序位
叠放，并改按**原始窗口**定位（跳过 popupBounds 的标题条下限），因此可以贴着
/压过标题条；未 opt-in 的浮层保持原契约（默认永不覆盖标题条）。两个根之间
互不结算 z：异根的层在 outside-click 判定里一律视为「页面」，不会因为数字大小
而互相豁免。

**嵌套继承**（2026-11-17 首轮验证发现）：锚点已经落在 `#hk-top-root` 里的
浮层/气泡自动继承该根（`HkPopover` / `HkSelectPanel` / `HkTooltip` /
文档级 tooltip 桥都按锚点就近判定），宿主不必给子级再传开关——否则子级会被
自己的父面板压住，父面板的异根 outside-click 还会把它一起关掉。

## 主题切换

### 亮色主题（默认）

```scss
:root {
  --hi-color-bg-primary: #ffffff;
  --hi-color-text-primary: rgba(0, 0, 0, 0.87);
}
```

### 暗色主题

```scss
[data-theme="dark"] {
  --hi-color-bg-primary: #1a1a1a;
  --hi-color-text-primary: rgba(255, 255, 255, 0.87);
  --hi-color-text-secondary: rgba(255, 255, 255, 0.6);
  --hi-color-border: rgba(255, 255, 255, 0.12);
}
```

### 自定义主题

```scss
[data-theme="custom"] {
  --hi-color-primary: #your-color;
  --hi-color-secondary: #your-color;
  // ... 其他变量
}
```

## 使用示例

### 在 SCSS 中使用

```scss
.my-component {
  color: var(--hi-color-text-primary);
  background: var(--hi-color-bg-surface);
  border-radius: var(--hi-radius-md);
  padding: var(--hi-spacing-4);
  transition: all var(--hi-duration-normal) var(--hi-ease-smooth);

  &:hover {
    box-shadow: var(--hi-shadow-md);
  }
}
```

### 在 Rust 中使用

```rust
// 通过 css_vars 属性覆盖
Button {
    css_vars: Some(vec![
        ("--hi-button-bg", "var(--hi-color-primary)".to_string()),
    ]),
    "Themed Button"
}
```

## 最佳实践

1. **始终使用语义化变量**：使用 `--hi-color-text-primary` 而不是直接使用颜色值
2. **保持一致性**：同一类型的组件使用相同的变量
3. **避免硬编码**：所有设计值都应通过变量定义
4. **主题感知**：使用变量确保主题切换时样式正确更新

## 相关文档

- [设计系统概述](./overview.md)
- [Layer2 组件层级](./layer2.md)
- [Custom 自定义层级](./custom.md)
