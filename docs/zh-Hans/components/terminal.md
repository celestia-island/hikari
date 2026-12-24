---
title: 终端
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal 终端

`HkTerminal` 是本库的终端渲染表面：它拥有 xterm.js 的整个生命周期——创建、适配、图像协议解码、从 hikari 主题通道取主题、以及销毁——并把**数据**交给你。你通过暴露的 `write` 句柄喂字节进去（`Uint8Array` 直通，让被切开的 UTF-8 片段与 APC / SIXEL / kitty 载荷保持完整），监听 `data` / `resize` 来驱动你的传输。它属于 `HkMarkdownRenderer` 那一类的富组件，不是薄包装。

Rust 形态 `Terminal` 不是模拟器：wasm32-wasip2 没有 xterm.js、没有 canvas、也没有 `ResizeObserver`，所以镜像把**屏幕**渲染成一个面向行的表面，画已提交的行、并施加真实屏幕会施加的同一套缓冲管线。请把两者视为同一套 API、两种渲染模型——本页会明确说清它们在哪里分道。

- 已收集日志行的只读查看器，带标签页与暂停/复制/清空控件，是 [LogWindow](./log-window.md)。
- 不是交互会话的代码样例是 [MarkdownRenderer](./markdown-renderer.md)；带围栏代码块的 markdown 文档是 `MarkdownRenderer`。
- 这个组件拥有表面（边框、圆角、深色画布）。不要再把它裹进第二个带框的盒子——双层框是一个被报告过的缺陷。

## 导入

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` 是这个模块在 barrel 的默认导出（别名 `HTerminal`）。`Terminal` 是 crate 根上的普通函数 `Terminal(TerminalProps { … })`，`TerminalProps` 在 prelude 里。Vue 一侧还依赖 xterm 自己的样式表（`@xterm/xterm/css/xterm.css`），这个模块自己导入它——宿主不必加载。

## 属性、暴露的句柄与事件

Vue：`cols`（80）与 `rows`（24）是初始网格，`autoFit`（true）经 `ResizeObserver` 让网格贴合宿主盒子，`enableImages`（true）在带内解码 kitty 图形 / SIXEL / iTerm2 IIP，`fontSize`（13）与 `fontFamily`（hikari 等宽字族）设定排版，`scrollback`（2000）定缓冲大小、`cursorBlink`（true）定光标闪烁。`autoFit` 与 `enableImages` 是**仅在挂载时生效**的——挂载后再切换没有作用，所以请在渲染之前就设好。

setup 暴露一个命令式句柄：`write(data: string | Uint8Array)`、`writeln(data)`、`clear()`、`reset()`、`fit()`、`focus()`、`hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()`、`paste(data)` 与一个 `dimensions` 取值器（`{ cols, rows } | null`，挂载前为 null）。选区方法读取 xterm 的实时状态（无选区时 `hasSelection()` / `getSelection()` / `getSelectionPosition()` 返回 `false` / `""` / `undefined`），`clearSelection()` 清除选区，`paste(data)` 走 xterm 自己的粘贴路径、由 `data(text)` 送出；组件自身不读写浏览器剪贴板。回来两个事件：`data(text)` 承载按键与粘贴（xterm 发出的 UTF-8）以及 `resize({ cols, rows })` 在网格变化时触发——无论来自 `autoFit` 还是选项变更。当 `term.resize()` 已经触发 xterm 自己的事件时，组件刻意不再发第二次 `resize`；每次变化你只收到一个。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

TSX 卡片挂载的是一个**空**终端——xterm 的画布在挂载时创建、在宿主写入之前保持空白，这正是「这是一个终端」的诚实静图。Rust 卡片被给了两行已提交的行并画出它们，每行一个 `div.hk-terminal-line`，光标在最后一行。它们不是同一张图，因为它们不是同一台机器：一个是还没有输入的活动模拟器，另一个是一块屏幕会显示什么的快照。

## 主题化，以及画布颜色的来处

画布是终端，在**每一种应用主题里都保持深色**。背景与前景默认为一套固定的终端调色板（`#14161a` / `#d6dde6`），选区为 `#3b4356` 加一个 `88` 透明度后缀，而光标强调色从 hikari 的 `--color-primary` 通道推导。浅色终端被当作网页窗格，而不是终端。宿主用 `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection` 重新调整三个表面通道；这些通道可以写成 `r g b` 三元组、也可以写成完整颜色，并且组件会在 document 元素的类或样式变化时重新推导调色板（这正是应用切换明暗的机制）。

镜像读不到计算样式，所以同样四个通道以 prop 到来——`background`、`foreground`、`cursor`、`selection`——经 `terminal_channel_to_hex`（Vue 的 `channelToHex`）解析：`r g b` 三元组变成 `#rrggbb`，已经是完整颜色的原样通过，其他一切回落。它们以 `.hk-terminal` 自定义属性的形式留下，而只有光标从它们上色，因为 xterm 的画布已经不存在了。

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

Rust 卡片正是缓冲管线显形的地方：`lines` 先过 ANSI 剥离，再过 `scrollback` 上限，然后在 `cols` 处硬换行，最后画 `rows` 行的跟随窗口。`scrollback: 5000` 加三行时什么都没被裁；`rows: 8` 时每一行都在窗口里。`foreground: "214 221 230"` 三元组解析为 `#d6dde6`，与 Vue 的 `#d6dde6` 回落产出同一个值。

## 镜像的模型：行，而不是一台 VT

Rust 的 `Terminal` 是**一个你往里递行的屏幕**，而它的差异清单就是对这处差别的诚实描述：

- **`lines` 取代命令式的 `write`。** 调用方喂已提交的行、镜像把它们画出来；对一个握着原始 PTY 块的宿主，`terminal_split_chunk` 是 `write` 的纯等价物（回车覆写、退格、制表、换行、ANSI 剥离），`terminal_trim_scrollback` 是 `scrollback` 选项，`terminal_wrap_line` 是 `cols` 处的自动换行，`terminal_tail_window` 是「`autoFit` 加跟随」的视口。四个都是纯函数。
- **`autoFit` 与 `enableImages` 不是 prop。** 它们是仅在挂载时生效的 DOM 行为，没有镜像等价物，而一个什么都不改的 prop 比缺席的 prop 更糟。钉住跟随改为 `follow: bool`（默认 true）；`autoFit` 变成「把你渲染进去的那个盒子传进来」。
- **没有 `data`，也没有 `resize` 事件。** 没有键盘：镜像只画文字、从不收集按键，所以需要输入的 Rust 宿主自己拥有输入框，并把结果行追加进去。`data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` 改为以属性形式暴露给宿主 CSS。
- **选区与粘贴只存在于 Vue。** `hasSelection()`、`getSelection()`、`getSelectionPosition()`、`clearSelection()` 与 `paste(data)` 只挂在 Vue 句柄上：面向行的 Rust 镜像没有选区状态，也不收集输入，因此没有对应物。
- **`aria_label` 是镜像一侧的新增。** Vue 没有这个 prop——xterm 的屏幕不是带标签的区域——所以镜像的 `role="log"` 加上 `aria_label` 给了 Rust 宿主一个 Vue 一侧从来没有的名字（见「无障碍」一节）。
- **图标与字形：** 光标是一个从解析出的主题上色的 `span.hk-terminal-cursor`；别的什么都不画。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**属性** — `Terminal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- **Vue：** xterm 渲染它自己的 DOM，包括一个接收焦点与按键的隐藏辅助 `<textarea>`——终端之所以能用键盘操作，靠的就是它。屏幕内容由 xterm 自己的无障碍层暴露，组件不覆盖它；它也自己不加任何标签，所以在 Vue 一侧，除非周围的标记给它命名，终端是**无名的**。
- **Rust：** 根是 `role="log"`——「一个新信息按有意义顺序加入的活动区域」——并以 `aria_label` 为名。`log` 区域在更新时会被播报，这对构建日志是对的，对一块用户逐行阅读的屏幕则是错的；如果内容不是追加式的，考虑用 `aria_label` 加一个非活动的外层包裹。
- 光标 `span.hk-terminal-cursor` 是空的、也没有隐藏：它不贡献文字，所以既不命名也不污染任何东西，但它是无障碍树里一个没有角色的元素。它是装饰，可以在宿主 CSS 里设为 `aria-hidden`。
- 在 Rust 一侧，被画出来的窗口**只是尾部**：`follow: true` 且行数多于 `rows` 时，较早的行根本不在 DOM 里。因此屏幕阅读器够不到那些在 Vue 的 xterm 视口里视力正常的用户能滚回去看的滚动缓冲。如果完整历史必须可得，请在组件之外渲染它，或者把 `rows` 设成能覆盖它。
- ANSI 序列是被剥离而不是被解释的，所以 PTY 流里的彩色严重级别到达 Rust 用户时是纯文本——信息一点没丢，但强调也没幸存。
- 焦点：Vue 终端是一个真正的焦点目标（xterm 的辅助 textarea），`focus()` 把光标放过去；Rust 镜像**完全没有可聚焦元素**，所以它从不进 Tab 顺序，也从不拦截按键。

## 相关组件

- [LogWindow](./log-window.md)——带标签页的日志查看器，用于已收集的行，当一块表面只需要被读、而不需要被敲进去的时候。
