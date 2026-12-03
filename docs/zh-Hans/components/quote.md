---
title: Quote 引用块
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote 引用块

`HkQuote` 是 Markdown 引用块风格的信息块：行首一条按语气着色的竖线，旁边是把话当引言排出来的文字，下面可带一行动作按钮。它是「这块界面有话说、而不是有东西要展示」时的家族语法，并且刻意不带卡片外观——没有图标、没有背景、没有圆角、没有阴影。竖线**就是**视觉本体。

- 只是成段的说明文字、并非对读者发的某种提示时，直接排版即可；引用块是一种带语气的陈述，不是排版变体。
- 正文里的键帽是 [HkKbd](./kbd.md)；行内的方向记号是 [Arrow](./arrow.md) 那类箭头字形，不是引用块。
- 引用块不是空状态卡片：它不带插画也不带填充。当提示需要铺满一个主体区域时，传 `fit="fill"` 让块在宿主里自居中，而不是给它加装饰。

## 导入

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` 自身不持有任何状态：`title` 是引出句，`description` 是后续说明，默认插槽补充正文内容，`action` 插槽是那一行安静按钮。它默认是 `role="note"` 的区域，而它没有声明成 prop 的属性——`role`、`class`、`aria-*`——会透传到根元素上。

## 标题与说明

`title` 就是被引用出来的那句话本身——加粗、主色墨；`description` 是弱化、更小的后续文字，说明它的含义或下一步。两者都只在非空时渲染，因此一句话的引用只需要 `title`，不会留下空行。

默认插槽排在这两者下面、同一个正文列里，用来放链接、短列表或两个 prop 表达不了的放大数字。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## 语气

`tone` 只决定竖线的颜色，别的什么都不改：`primary`（默认）、`neutral`、`danger`、`warning`、`success` 各对应一个家族颜色令牌，而文字在所有语气下都用标准的主 / 次文本槽位。所以语气是对这条提示分量的判断，不是重新设计。

对错误提示来说，组件自带的 `note` 角色是被动区域、不是播报；`role` 不是声明过的 prop，需要「出现即被读出」的调用方要把 `role="alert"` 作为属性传进来，Vue 的透传属性会赢过渲染时的默认值。在 TSX 里这个属性没有类型：`vue-tsc` 会以 TS2322 拒绝 `<HkQuote role="alert" …>`，所以需要播报的 Vue 宿主应改用 `h(HkQuote, { …, role: "alert" })` 或包一层模板。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## 投放方式与动作区

`fit` 决定外盒做什么，从不改变块本身的样子：`fill`（默认）让外盒占满宿主的宽高，并把引用块居中放进去，这就是「空面板主体」的情形；`page` 让块独占一行，宽屏下有舒适的行宽上限并水平居中，适合内容流里一条独立的提示。

`action` 插槽在正文下方渲染一行可换行的安静按钮——「Edit panel」、「Retry」——它与正文是兄弟关系，所以用的是竖线块自己的间距，而不是正文内部更紧的间隔。

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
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
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## 无障碍

- 根元素是 `role="note"` 的区域，所以引用块是作为旁注、而不是正文被到达的；`note` 不是 live region，必须打断当前播报的提示需要在调用处传 `role="alert"`（见「语气」一节——该属性在 TSX 里没有类型）。
- 竖线是装饰，每种语气都保持标准文本墨色，所以颜色从不是唯一承载信息的东西——分量请写进 `title`。
- 竖线跟随书写方向（`border-inline-start`），因此引用块跟随周围的 `dir`，不会把自己钉在左边。
- `fit` 只改布局：不新增可聚焦元素，没有 `action` 插槽的引用块不在 Tab 顺序里占位。
- 动作区是调用方自己的标记，按钮的名称、角色与焦点描边都是按钮自己的事；`HkQuote` 只负责把它们排开。

## 相关组件

- [HkKbd](./kbd.md) —— 键帽原子，用于引用文字里提到的快捷键。
- [Typography](./typography.md) —— Rust 的文本原子，用于本来要由引用块承载的正文。
- [Comment](./comment.md) —— 评论块，用于带作者与时间戳的串式留言。
