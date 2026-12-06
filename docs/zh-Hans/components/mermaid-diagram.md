---
title: Mermaid 图表
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram Mermaid 图表

`HkMermaidDiagram` 把一段 mermaid 源码字符串渲染成真正的图表：解析产出一个已布局的节点与边模型，模型画在本库的画板表面上——一台可平移缩放的相机、可选的小地图与缩放控件。它属于 markdown-editor 组合件，因为 [MarkdownRenderer](./markdown-renderer.md) 为 ` ```mermaid ` 围栏挂载它。

组件从不打包解析器。想要图表的宿主在 `globalThis.hkMermaidParser` 上装一个引擎——正是通过 `globalThis.hljs` 提供语法高亮的同一个约定——而一方引擎可在 `@celestia-island/hikari/mermaid` 子路径后面取用。没有引擎、解析失败或图表类型不受支持时，源码回退为普通代码块：永远不是一个坏掉的表面。

本页**仅 Vue**：`packages/components/src` 里没有声明 `#[component] pub fn MermaidDiagram`，所以它没有 Rust 快照。下面的每个示例都是 TSX 围栏。

### 何时使用

- 宿主自己手上有 mermaid 源码、而不是在 markdown 正文里时，直接用它——一份设计文档、一张架构视图。
- 在 markdown 里，你通过渲染器免费得到它；你只需知道宿主必须注册什么。
- 相机、缩放梯与小地图是画板的契约，所以交互词汇与 [Board](./board.md) 相同；本页只讲图表特有的部分。

## 导入

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` 是原始 mermaid 文本，是唯一必填输入；组件在每次变化时解析它。引擎注册表不是响应式的——像宿主接线 `hljs` 那样，在启动时、第一个正文渲染之前注册——所以引擎还不存在时挂载的图表会停在加载态，直到引擎模块落定，然后自行解析。

## 源码、引擎与兜底梯

解析经 `getMermaidEngine()` 运行，它读那个全局。结果要么是一个解析好的文档（节点、边、类、注释、子图），要么是解析失败给出的 `null`，要么是因为引擎当时还不在而给出的 `null`——后两者是刻意区别对待的。引擎模块还在加载时，组件显示转圈而不是原始源码；显示原始文本对一张即将出现的图表来说是虚伪的预览。只有**已落定**的失败才回退到代码块。

兜底真的触发时，它渲染成一张带框（或齐边）的说明，逐字装着源码，所以内容永不丢失——读者看到的是源码而不是一个空框。

引擎异步加载，所以一个响应式 epoch 在它落定后重跑解析；没有它，第一次解析会把失败永久缓存下来。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## 它画在上面的画板

布局好的模型变成画板的节点与边：形状带着自己的轮廓画笔——圆角盒、菱形、药丸、子程序、圆柱、六边形、平行四边形、梯形、旗帜与双圆——而边带着样式、锚点、虚线、箭头与标签，包括类重数。边墨色设为主要颜色的 62%，而不是画板默认的低饱和色，因为图表的边*就是*它的内容，必须与节点边框处在同一条可读性带上。

`height: "auto"`（默认）用布局建议的高度，由 `maxHeight` 封顶（默认 `40vh`；`"none"` 取消）。显式数字或 CSS 长度取代两者。默认值刻意可读：高图以 50% 的下限平移，而不是自动塞成一张读不清的缩略图，而 `fitCap: 1` 阻止小图被放大超过它自然大小。

`framed`（默认 true）给独立图表自己的边框；嵌入的卡片传 `false`，好让外层卡片拥有唯一的框。`grid` 默认关闭——图表不是地图。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## 装饰、交互与它的两个宿主

`interactive` 给画布手势把门——拖动与滚轮缩放——而节点点击两种情况下都仍可用。`minimap` 打开画板的完整总览（节点地图、实时视口矩形、平移手势与缩放控件）；`minimapCollapsible` 让那张地图折成它标准的图标按钮，而 `minimapFitReserve` 让默认相机不会把节点停在总览下面。

缩放治理是一条百分比梯，而不是抽象刻度：`minZoomPercent`（50）、`maxZoomPercent`（200）与 `zoomStepPercent`（5）是梯级，而 `fitCap`（1）是自动适应的上限。

有两种进入方式，它们不同。**独立**时，宿主挂载这个组件并拥有每个 prop。**在 markdown 里**，[MarkdownRenderer](./markdown-renderer.md) 为每个 ` ```mermaid ` 围栏以 `minimap: false` 与 `interactive: true` 挂载它——报告上下文是一条狭窄的阅读栏，总览在那里是噪音——并且当重解析遇到字节相同的围栏时*复用*已挂载的图表，所以流式正文不会重排增长段落上方每一张图。

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## 无障碍

- 渲染出的图表是 `role="img"`，无障碍名称由图类与前一行非注释源码构成（`mermaid graph diagram: graph TD`），所以读屏用户得到这张图的身份，而代码块不会被宣告成一堆标签。
- 加载态是名为 "Loading mermaid diagram" 的 `role="status"`，内含转圈，所以等待是被宣告的，而不是以空框示人。
- 兜底是 `role="note"`，用 `<pre><code>` 装着源码，按代码宣告并完全可读——解析失败降级为文本，而不是降级为什么都没有。
- 画布是指针仪器：平移与缩放是拖动与滚轮手势，没有键盘等价物，而小地图提供的缩放控件是带名称的真按钮（"Zoom in"、"Zoom out"、"Reset view"）。不能使用指针的读者仍可通过画板的 DOM 标签层把节点标签当文本触及。
- 在 markdown 正文里，图表作为渲染出的 HTML 内部的一个子应用挂载，所以它的标签像任何其他内容一样参与页面的无障碍树；渲染器自己的链接与图表的节点是彼此独立的激活路径。

## 相关组件

- [MarkdownRenderer](./markdown-renderer.md) — 为 mermaid 围栏挂载本组件的渲染器，也是记录宿主一次性完成引擎注册的那一页。
