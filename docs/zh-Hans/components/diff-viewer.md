---
title: 差异查看器
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer 差异查看器

`HkDiffViewer` 把一条统一 diff 渲染成**分组、可折叠的 hunk**。它把 diff 解析成 hunk，把每个 hunk 画成一张可折叠的卡片，并把 hunk 之间未改动的区域收拢成展开行——所以一次改动总是在它的邻域里被看到，而不是作为一坨平铺的着色行 `<pre>`。

未改动的内容本来就不属于 diff，所以在 Vue 一侧展开是异步的：传 `loadContext(start, count)`（从 1 开始，按新侧编号），组件就经宿主所用的任何传输按需取回那些被藏起来的行。没有它，展开行渲染成静态分隔条。失败会在行内渲染，下一次点击重试。

- 代码样例是 [MarkdownRenderer](./markdown-renderer.md)；diff 是一次改动，而这个组件是唯一会解析它的那个。
- 并排视图不是 Vue 的功能：镜像以 Rust 侧扩展的形式提供 `diff_split_rows`，把每一段删除与取代它的那段新增配对。
- 两种形态共享同一套解析器语义（`parse_unified_diff` / `compute_gaps` 是 `diffParse.ts` 的直译），所以能在一边解析的 diff 在另一边也能解析。

## 导入

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` 是这个模块在 barrel 的默认导出。`DiffViewer` 是 crate 根上的普通函数 `DiffViewer(DiffViewerProps { … })`；`DiffViewerProps` 在 prelude 里，而行/行型的形状（`DiffLineKind`、`DiffContextLine`）是 crate 根名字。

## Hunk、空档与裸回退

diff 文本过 `parseUnifiedDiff`：文件头被跳过，hunk 头（`@@ -a,b +c,d @@`，可带一节说明）被解析，每一行正文被归类为上下文、新增（`+`）或删除（`-`）。旧侧与新侧行号各自独立追踪，且都从 1 起；计数为零的 hunk 锚点遵循统一 diff 的常例；CRLF 被容忍；一个撞上未知行的 hunk 就停在那儿，而不是让整份文档失败。

从解析出的 hunk 出发，`computeGaps` 推导出它们之间的**未改动区域**，而 `totalLines`（当前新侧的行数）让最后一个空档得以存在——没有它就没有尾部区域。每个空档知道它前面那个 hunk、它锚定在那个邻域的开头还是末尾，以及它装着多少行。

如果输入**一个 hunk 都产不出来**，组件不会什么都不渲染：它退化成一段 `pre.hk-diff-viewer__raw`，原样装着这份 diff，于是一次无法解析的粘贴仍然是可读的文本，而不是一个空盒子。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

两张卡片渲染同样的 hunk 头（`@@ -1,3 +1,4 @@`，带 `+2` / `−1` 统计）、同样五行连同两道行号槽与它们的 `+` / `−` / 空白符号，以及同样的尾部 `5 unchanged lines` 分隔条——因为 `total_lines` / `totalLines` 是 `9`，而那个 hunk 覆盖了其中四行。这里的尾部分隔条是一个**静态** `div`（没有传展开处理器），这是诚实的默认值。

## 折叠、展开与滚动映射

`contextChunk`（默认 40）是一次展开点击揭示多少行。一个空档在 Vue 一侧的状态机是 `idle` → `loading` → 要么揭示出更多行（要么 `failed`，在行内渲染，并让下一次点击重试）。hunk 头是按钮：按下就折叠或展开那个 hunk 的体，而头部是 hunk 里唯一的壳层元素——它不携带文档范围。

`scroll-map` 在 Vue 一侧被专门发出，好让一份 diff 能诚实地驱动一个滚动容器：映射的文档单位是**新侧文件行**（被删除的行不带单位——它们不在当前文件里），它的 DOM 单位是渲染出来的那些行的实测像素，而总量是**折叠不变的**，所以展开一个区域会把它的范围从分隔条那一档挪到真实的行上，却不改变文档。把它绑到某个滚动容器的 `mapSegments` 上，无论折叠了什么，滚动条都仍然是整份文件的地图。

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

渲染出来的 Rust 卡片带两个 hunk 与两个可交互的空档分隔条（它们之间 `37 unchanged lines`，第二个之后 `39 unchanged lines`，是 `total_lines: 80` 让后者存在）——两张卡片展示了这次交互的两个半边。Rust 卡片传 `collapsed: Some(vec![1])`，所以它的**第二个 hunk 是折叠的**：只画头部、`aria-expanded="false"`，而第一个 hunk 保住它的体、`aria-expanded="true"`。它还接了 `on_toggle_hunk` 与 `on_expand_gap`，正是这让它那些空档分隔条成为带 `data-state="idle"` 的真 `button`、而不是静态 div。TSX 卡片展示异步那一半：`loadContext` 在场意味着同样的分隔条可以按，组件按需取数。

**[D] 折叠状态在 Rust 里是 prop、在 Vue 里是一个 `Set`，而取数变成一个列表。** Vue 把 `collapsedHunks` 放在 `ref<Set<number>>` 里并拥有取数生命周期（`loading` / `failed` 状态属于那次往返）。镜像没有信号状态，所以 `collapsed: Option<Vec<usize>>` 就是折叠状态（`None` = 每个 hunk 都开着），`on_toggle_hunk` 汇报要翻转的索引，而异步取数器加 `contextChunk` 被替换成一个**受控的 `revealed` 列表**：宿主去取数，把行以 `DiffContextLine { new_no, text }` 交回来，镜像按它们在每个空档里的新侧行号决定渲染到哪儿。因此空档分隔条只有两个状态——`idle`（可交互，存在 `on_expand_gap` 处理器）与 `static`；没有往返，`loading` 与 `failed` 就没有意义。一个范围已被宿主的 `revealed` 行覆盖的空档会彻底失去分隔条，而那些行改为按普通上下文行渲染。

**[D] Rust 里没有语法高亮。** `language` 是仅限 Vue 的 prop；镜像没有语法引擎、也不建模它，所以行文本是一个纯文本节点（由 tairitsu 转义，从不用 `innerHTML`）。Vue 通过共用的 `useHighlight` 基础设施懒高亮，语法落地后重给行上色，用一个以 `(language, text)` 为键的备忘，等 wasm 模块到达时丢弃。

**[D] Rust 里没有 `scroll-map`。** 这个 emit 是给滚动容器的*实测像素*映射；没有布局引擎就没有东西可测。需要比例滚动条的 Rust 宿主用 `total_lines` 与各 hunk 的范围自己搭。

**[D] Rust 侧没有 `annotations`。** 行侧徽标是给拥有讨论模型的消费者用的交互元素（哪些行有线程、几条、哪些需要注意）；镜像只渲染 diff，没有这样的模型可查。需要它的 Rust 宿主在镜像之外自行组合徽标。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**属性** — `DiffViewer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 一个 hunk 头是带 `aria-expanded` 的 `<button>`——体打开时 `"true"`、折叠时 `"false"`——它的内容是范围文字加上 `+n` / `−n` 统计，所以播报出来的名字读起来像 `@@ -1,3 +1,4 @@ +2 −1`。因此折叠状态是被陈述的，不只是被画出来的。
- 雪佛龙跟随状态（打开时向下、折叠时向右），并且是装饰；没有任何东西依赖看见它。
- 行号是普通 `<span>`，一个给旧侧、一个给新侧，某一侧没有号码的地方放一个空 span（删除没有新行）。它们按文档顺序作为文本被读取，所以屏幕阅读器为一次删除听到的是 `2`、*(空)*、`−`、`println!("old");`——真正承载含义的是那个符号槽。
- 空档分隔条在可交互时是 `<button>`、静态时是 `<div>`。标签是唯一的文本（`5 unchanged lines`），所以一个可操作的分隔条只播报它的计数、对按下它会做什么只字不提；如果这个区分要紧，请把上下文（"load more context"）留在宿主里。里面的图标是装饰。
- 无法解析输入的回落是一个装着裸 diff 的 `<pre>`——没有角色、没有交互元素、作为纯文本完全可读。
- hunk 头部、可交互空档分隔条以及每个注记徽标都可聚焦；各行本身不是停靠点，所以一份长文件是数量合理的停靠点而不是每行一个。屏幕阅读器会在行号与符号之间读到徽标的标签。
- 滚动映射（Vue）是一条数据通道，不是一个无障碍特性：它为视力正常的用户提升了滚动条的诚实度，对无障碍树不加任何东西。

## 相关组件

