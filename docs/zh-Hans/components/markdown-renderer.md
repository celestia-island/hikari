---
title: Markdown 渲染器
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer Markdown 渲染器

`HkMarkdownRenderer` 把一段 markdown 字符串变成画出来的散文：标题、段落、列表、引用、表格、围栏代码与链接，在抵达 DOM 之前先净化。它是 markdown 家族只读的那一半，也是 [MarkdownEditor](./markdown-editor.md) 的预览栏；它属于那个组合件。

它同时也是流式渲染器：一段一块块抵达的回复会合并它的解析，所以逐个 token 增长的主体不必为每一块付一次完整解析。聊天记录、智能体轨迹、正在拼装的报告，用的都是同一个组件。

### 何时使用

- 只要宿主有一段 markdown 文本、想要渲染结果——消息正文、文档查看器、评论串——就用它。
- 编辑的那一半是 [MarkdownEditor](./markdown-editor.md)；本页只讲渲染。
- 宿主注册了引擎时，` ```mermaid ` 围栏通过 [MermaidDiagram](./mermaid-diagram.md) 变成活图表；没有引擎时它渲染为普通代码块。

## 导入

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` 必填，是驱动输出的唯一输入。`[D]` 两侧**不**共享解析器。Vue 惰性加载 `marked`（开 GFM，`breaks: true`），覆盖它的代码与表格渲染器，并用 DOMPurify 加一轮针对危险 `href` / `src` 取值的净化后扫掠来净化结果。Rust crate 不允许加依赖，所以镜像自带一个确定性的 GFM **子集** tokenizer 与渲染器——第二节确切说明它覆盖哪些构造。

## Vue 渲染器处理什么

Vue 渲染完整 GFM：标题、段落、嵌套列表、表格、引用、围栏代码与行内强调，带 `breaks: true`，所以单个换行变成 `<br>`。如果消费方把 `highlight.js` 装成全局，围栏代码获得宿主的语法高亮——与 mermaid 引擎相同的约定——否则是一个转义过的 `<pre>` 块。

`marked` 之上还有两处覆盖。目标为危险协议的链接渲染为没有 `href` 的惰性 `<span>`，所以没有什么可拦截、也没有什么可打开；而在净化之后，第二轮扫掠遍历最终 HTML 里每个锚点的 `href` 与图片的 `src`，因为直接写进 markdown 的原始 HTML 从不经过链接 token 的覆盖。正文里渲染的一切都通过一个链接协调器激活，而 webview 自己从不导航。

`linkContext` 是携带在每次链接激活上的不透明逐面标签——宿主的协调器用它限定解析范围。hikari 从不解释它。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` 是随每次链接激活携带的不透明表面标签——宿主的链接协调器用它界定解析范围；hikari 从不解释它。

### 图片与媒体链接

正文里的图片，或目标按扩展名读作媒体文件的链接（png/jpg/gif/webp/avif/svg/bmp、mp4/webm/mov/m4v/mkv、mp3/wav/ogg/m4a/aac/flac、pdf/docx/doc/pptx/ppt/xlsx/xls），在宿主监听时触发 `mediaActivate`，载荷 `{ kind, src }`——报告媒体入口据此在查看器 / 附件窗口或宿主决定的任何地方打开它。无监听器时什么都不变：裸图片没有默认行为，链接内的图片与媒体链接回落到普通链接路径，普通链接始终经协调器。类型只按扩展名判断；渲染器从不请求目标。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## Rust 子集，以及它略过什么

镜像支持的块是 ATX 标题 `#`…`######`、带信息串的围栏代码（` ``` ` 或 `~~~`）、带表头与分隔行的 GFM 表格、`-` / `*` / `+` 与 `1.` 列表、`>` 引用、三种分隔线形式与段落。支持的行内是 `**strong**`、`*em*`、`~~strike~~`、`` `code` ``、`[text](href)`、`![alt](src)` 以及把裸换行当 `<br>`。

它刻意**不**做的：下划线强调（从不猜测，所以 `snake_case` 保持字面）、列表项内的嵌套块（缩进的标记开启一个兄弟项）、setext 标题、引用式链接、脚注、任务列表、HTML 直通（转义，从不解析）与 highlight.js 着色（没有语法引擎——`hljs` 类仍然发出，好让宿主 CSS 上色）。表格对齐标记会被解析但不发出。

安全性的差别在机制而不在意图：镜像不跑净化器，因为它从不发出调用方可控的标记——每个调用方字符串都过 `md_escape`，围栏语言按 Vue 自己的 `[a-zA-Z0-9+#._-]{1,32}` 规则白名单，每个链接与图片目标都过 `markdown_sanitize_url`，它在折叠空白与大小写之后拒绝活跃协议（`javascript:`、`vbscript:`、`data:`、`file:`、`blob:`）。被拒的目标渲染为字面文本，绝不是锚点。

如果你写的 Rust 快照依赖那个子集之外的构造，两份预览不会一致；上面那段就是对照清单。

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## 流式、加载与纯文本模式

一块块抵达的正文就是流式情形，也正是 Vue 组件不是一层薄 `innerHTML` 的地方。过去每一块都跑整条流水线——解析、净化、URL 扫掠、innerHTML 替换、整棵 mermaid 重挂载——那是 O(n·L) 的工作量换来 O(L) 的可见文本。现在落在 50 ms 窗口内的块合并成一次针对最新 props 的解析：渲染器空闲时前沿立刻渲染，窗口内的变化推迟到窗口结束，而尾沿保证最后一块总会被渲染。更新的解析总是胜过更晚完成的旧解析。

Mermaid 图表在重解析中靠**复用**存活，而不是重建：文本未变的围栏把它的活挂载图表交给新正文，所以正文在末尾长出一段不会重排它上方每一张图。

`loading` 在正文上罩一层转圈薄幕。`plain` 完全跳过 markdown，把整段源码转义进一个 `<pre>`——日志或原始载荷的正确模式。

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**属性** — `MarkdownRenderer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 输出是块元素里的普通散文——标题仍是标题、列表仍是列表、表格仍是表格——所以读屏用户按标题、按表格导航渲染出的正文，而不是按位置。
- 链接协调器拦截每一次锚点激活，包括带修饰键的点击；锚点保留 `href`，所以辅助技术仍把它们宣告为链接、并提供"在新标签页打开"，由协调器决定它实际去哪里。
- 危险目标根本不是锚点：它是一个 span，携带链接文本与一条说明链接已被移除的 `title`，所以文本没丢，而不安全的动作也没被提供。
- 代码块与表格滚动器采用家族浮层滚动条，它们不抢 Tab 顺序；宽表格在自己框内滚动，而不是把页面往旁边推。
- `loading` 在正文上渲染一层转圈薄幕，而内容仍留在 DOM 里，所以文本不会在块与块之间闪没；`[D]` Rust 镜像渲染同样的薄幕，但它的内容是一次确定性的处理，所以没有什么可流式。
- 没有注册引擎的 mermaid 围栏——以及 Rust 镜像下的每一个围栏——是普通 `<pre><code>`，按代码宣告，那是诚实的兜底而不是一个空框。

## 相关组件

- [MarkdownEditor](./markdown-editor.md) — 其预览栏挂载本渲染器的双栏编辑器。
