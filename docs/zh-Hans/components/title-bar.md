---
title: 标题栏
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar 标题栏

`HkTitleBar` 是混合外壳窗口的标题带——一个 Tauri 自定义标题栏或 Electron 无边框窗口。它左边渲染应用图标、标题与副标题，中间一个弹簧，右边一簇窗口按钮（可选的自定义动作，然后是最小化、最大化 / 还原与关闭），并且**发出**这三个意图，而不去碰任何外壳 API。Hikari 保持零依赖：`minimize` / `toggle-maximize` / `close` 由宿主接到自己的窗口上。

拖拽是纯 CSS——栏上的 `app-region: drag`——加上 Tauri 注入的处理器所依赖的 `data-tauri-drag-region` 属性。这条栏用 hikari 的深层拖拽区标记自己，所以整个表面都能拖、双击能最大化，而可交互的子节点保留自己的指针语义。

- 没有标题、只有三个按钮的裸一簇是 [WindowControls](./window-controls.md)——两者是兄弟，不是组合：本组件画自己的按钮，不挂载那个。
- 页面之内的应用内页头是 `AdminHeader` / `PageHeader`；标题栏是窗口外壳，只适用于宿主自己拥有窗口框的场合。
- Rust 形态 `TitleBar` 镜像同样的 DOM 与同样三个窗口按钮；它已记录的差异是最后一节的主题。

## 导入

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` 是 barrel 的默认导出（旧别名 `HTitleBar` 指向同一个模块）；窗口按钮的文字经库的 i18n 上下文解析，而不是来自 prop。`TitleBar` 是 crate 根上的普通函数——`TitleBar(TitleBarProps { … })`——而 `TitleBarAction`（自定义动作记录）也在 crate 根，**不在** prelude 里，`TitleBarProps` 则在。

## 标题、副标题、图标与插槽

`title` 与 `subtitle` 是左侧块里的两个文本 span；`subtitle` 只在真值时渲染。`icon` 是一个 **`<img src>` URL**，不是节点：它渲染 `.hk-titlebar-icon`，带 `alt=""`——图标是装饰，名字来自它旁边的文字。空的 `icon` 完全不渲染 `<img>`。

`left` 插槽**取代**整个默认标题块，而不是增补它——这是给想要把面包屑或状态灯放进标题带的宿主的逃生口。`actions` 插槽渲染在 `.hk-titlebar-actions` 里、在自定义动作按钮与窗口按钮*之前*，所以宿主提供的控件坐在三个窗口按钮的左边。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

两张卡片是同样的三条栏，而快照展示的正是标记契约所承诺的：第二条栏带 `data-maximized="true"`，它的第二个按钮读作 `aria-label="Restore"` 并配着叠方块字形；第三条栏只有最小化与关闭。注意**最大化按钮的标签跟随 `maximized`**，两种形态都如此——这个状态在两边都是受控 prop，所以外壳报告尺寸变化时由宿主去翻转它。

## 窗口按钮与自定义动作

`showMinimize` / `showMaximize` / `showClose` 是三个各自独立的布尔值，都默认 `true`；渲染顺序是自定义动作、最小化、最大化/还原、关闭，而且从不重排——样式表的 `:last-child` 圆角依赖关闭排在最后。只有关闭按钮额外带 `hk-titlebar-btn-close` 类（那个方正的窗口角）。

`customActions` 是一个 `{ id, label, icon? }` 数组：每个都渲染成 `button.hk-titlebar-btn`，位置在**最小化左边**，`label` 同时用作 `title` 与 `aria-label`，按下会带着那个 `id` 发出 `action`。图标按节点渲染，所以宿主想传什么字形就传什么字形。每个按钮都在发出之前调用 `stopPropagation`，所以一次窗口按钮按下绝不会触到这条栏自己的手势。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

自定义动作正是两种形态肉眼可见的差异所在：Vue 把 `a.icon` 作为节点渲染进按钮，镜像收一个 `Option<Element>`，这里传的是 `None`，所以那只 Rust 按钮除了 `aria-label` 之外是空的。两个实现都没有为自定义动作提供默认字形——请自己提供，否则那个按钮就是一个看着没标签的矩形，只带一个提示条。

**[D] 两处刻意的差异。** 第一，窗口按钮的提示条：Vue 读它预设包里的 `hikari::titleBar.*` 键；镜像通过 `hikari_i18n::t` 读 `components.hk.titleBar.{minimize,maximize,restore,close}`，并以 Vue 的英文词作回落。在某个区域包带上这四个键之前，每个区域设置都渲染英文窗口按钮文字，而那正是 Vue 显示的词——所以英文 DOM 完全一致，而一个加上这些键的包就能让镜像本地化。第二，镜像把宿主的 `class` 追加在 `hk-titlebar` 之后，而 Vue 自己合并透传的类；最终渲染出的类列表一样。

还有一处差异值得直说，因为它在快照里看着像 bug：**回调缺席的窗口按钮在两种形态里都渲染成启用状态并且什么也不做**。那就是 Vue 没有监听器的 `emit`，而镜像刻意照抄了它——隐藏是 `show_*` prop 的活。（它的兄弟 [WindowControls](./window-controls.md) 做了相反的决定，把自己接不上的那部分禁用掉。）

**窗口遮罩**（2026-12-24）。窗口打开期间，这根标题带也会戴上每个 `.hk-chrome-band` 都有的那层遮罩：标题翼在半透明遮罩下变模糊、不再接受点击，带子仍可拖动（遮罩板是带子自己的 `::before` 盒子，按压解析到带子本身，深层拖拽区域照样命中），只有三个窗口按钮通过 `.hk-chrome-band-free` 被豁免——窗口必须始终可以关闭。`actions` 插槽与 `customActions` 是宿主的页面动作，留在遮罩之下。契约见 [WindowControls](./window-controls.md)；Rust 镜像没有带子也没有遮罩（标志位来自 Vue 的弹层管理器）。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**属性** — `TitleBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## 无障碍

- 每个窗口按钮都是真正的 `<button type="button">`，同时带 `title` 与 `aria-label`，两者字符串相同，所以提示条与可访问名从不打架："Minimize"、"Maximize" 或 "Restore"、"Close"。标签跟随受控的 `maximized` prop，所以最大化窗口的中间那颗按钮播报 "Restore"。
- 字形是装饰：它们作为受信的静态标记注入到一个 `style="display:contents"` 的宿主里，`<svg>` 上带 `aria-hidden="true"`，所以它们既不进名字、也不在布局里占盒子。
- 应用图标是 `<img alt="">`——显式装饰。一个身份只靠图标的窗口，需要 `title` prop，或者一个带真实文字的 `left` 插槽。
- 自定义动作的名字是它的 `label`，同时用于 `title` 与 `aria-label`。空 `label` 会让按钮没有名字，而镜像的 `icon: None` 情形还让它没有任何可见内容。
- 栏的根是一个没有角色的 `<div>`：它不是工具栏，也不管理焦点。Tab 顺序按渲染顺序穿过按钮（自定义动作、最小化、最大化、关闭），而关闭按钮是页面下一个区域之前的最后一个停靠点——这正是用户在右上角所预期的。
- 栏自己的源码注释说整个表面禁用了文本选择（窗口按钮是外壳，不是内容），所以别指望能选中窗口按钮上的文字；镜像通过共用的样式表照抄了同一条规则。
- 拖拽是一种没有键盘等价物的指针手势；宿主自己的外壳快捷键（以及那三个按钮）是键盘路径。镜像渲染同一个 `data-drag-region` 标记，但不加任何 JS 拖拽逻辑——平台的 CSS 拖拽区在两边就是整套机制。

## 相关组件

- [WindowControls](./window-controls.md)——给已经有自己标题行的宿主的、独立的最小化 / 最大化 / 关闭一簇。
