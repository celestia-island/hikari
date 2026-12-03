---
title: SearchTrigger 搜索触发器
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger 搜索触发器

`HkSearchTrigger` 是页头的**搜索**能力——[FilterTrigger](./filter-trigger.md) 在外壳上完全对应的孪生：一颗位于页面外壳动作阶梯上的 ghost 图标按钮（宽屏 ghost/32、窄屏 ghost/28），带 Search 字形，锚定一块单字段关键词面板，并在关键词生效时戴上同样的绿色右下角点。「这个页面被筛选了」与「这个页面被搜索了」因此一眼看来读法一致，两颗按钮坐在同一行页头里。

- 当页面用一个关键词搜索一段文本命名空间（一份名册、一个目录）时用它。始终可见的搜索字段请直接用 [SearchInput](./search-input.md)；结构化条件请用 [FilterTrigger](./filter-trigger.md) 或 [FilterPanel](./filter-panel.md)。
- 关键词匹配什么**是宿主的事**——每个页面把它映射到自己的列上。本组件拥有一颗触发器、一块面板与一个关键词。
- 关键词的清空是一等的：空草稿会立刻提交 `""`，清空永远不需要单独的动词。

## 导入

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

Rust 形态是 `SearchTrigger(SearchTriggerProps { … })`。它接受关键词（`model_value`）加上 `placeholder`、`label`、`debounce`、`min_length`、`placement`、`narrow`，以及它自己的三个受控 prop（`open`、`draft`）与它们的写入器。在 `rsx!` 里一切都可以省略：没有关键词、没有占位符、`debounce` 300、`min_length` 1、`bottom-end`。

## 提交模型：草稿、防抖、最小长度

面板持有一份**本地草稿**，它在三个边界上提交到 `modelValue`：打字时防抖（默认 300 ms；计时器住在 `HkSearchInput` 里），按 Enter 时立即提交，草稿变为空时也立即提交。最后一条很重要——防抖的清空会让字段看上去已经空了、而生效点还赖着不走。非空但短于 `minLength`（下限为 1）的草稿不提交，所以面板里的编辑在尚不可提交时是自由的；空草稿总是放行，因为清空是一个动词，不是一次查询。与当前关键词相同的草稿是空操作。

关闭面板会冲掉草稿（`commit(draft)`），所以防抖窗口内的一次击键仍然到达宿主——弹层被拆掉，而这次拆解会杀死输入框的计时器。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

两张卡片都从生效的关键词（「atlas」）与点亮的点开始。打开 TSX 触发器并打字：关键词以防抖方式更新，Enter 立刻提交，清空字段则立即灭掉点。Rust 卡片是关闭状态触发器的快照——面板与打字在那里从不执行。

## 一份状态、两种形态：Vue 留在 ref 里、Rust 取作 prop 的东西

Vue 在组件内部保留三样东西：`open`、`draft`，以及（经由弹层）焦点。Rust 形态把 `open` 与 `draft` 取作 prop，并以 `on_open_change`、`on_draft_change`、`on_value_change` 上报；**打开边界的播种**（面板打开时 `draft := model_value`）与输入框的**焦点抢占**是宿主的工作，因为镜像没有 watcher，也没有元素句柄。提交闸门导出为纯函数 `search_trigger_commit_value(value, min_length, model_value, disabled)`，所有写入器——输入框的 search 事件、立即清空、Apply 冲掉——都经过它。

**在 Rust 里防抖同样归宿主**：镜像的 `SearchInput` 记录着，在这个运行时上任何渲染作用域的计时器都活不过一次重渲染，所以 `debounce` 在那里被接受但惰性，`onsearch` 只在 Enter 时发出。想要那 300 ms 窗口的 Rust 宿主自己调度它，并在到时后调用提交闸门。

`narrow` 的那一帧加上唯一那颗确认按钮（「Apply」），它**先冲掉草稿再关闭**——与 Vue 关闭处理器所用的顺序相同。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

两个 Rust 触发器是面板在两种足迹上打开的样子——宽的是裸输入框，窄的是带 Apply 页脚——两者都放在各自锚点上方，好让面板留在框内。Rust 形态只能靠 `open: true` 打开面板；快照不会点击。

## 两种阅读状态

触发器恰好有两张读者需要分辨的面孔：没有关键词，与关键词已提交。关键词的*内容*在装饰里完全不显示——点是唯一的信号，所以重要的是这两种状态，而快照两者都能画出。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

一张卡片无法在没人打字的情况下展示一次关键词提交，所以 Rust 一栏把两种状态并排带着：裸触发器，以及「atlas」已提交、点已亮的触发器。TSX 卡片展示裸的那颗；打开它、打字、按 Enter，就到达同样的第二帧。

## 禁用、定位与页面的另一个能力

`disabled` 禁用触发器与输入框，并禁用提交路径（Rust 闸门对禁用的组件返回 `None`，所以连一次清空都发不出）。`placement` 两边都默认 `bottom-end`。Rust 的层是相对触发器 `position: relative` 的内联几何：不测量、不自动翻转、不做视口钳制，而且**没有点击外部关闭**——由宿主关闭它，而关闭时它必须先跑 `search_trigger_commit_value(draft, …)`，才能得到与 Vue 拆解时同样的「最后一击键被冲掉」的效果。在窄足迹上，宿主还必须决定移动端底部抽屉的表现，而 Vue 是从它的弹层运行时那里拿到的。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

Rust 卡片是带生效关键词的禁用触发器——点仍然亮着，因为页面仍然处于被搜索的状态；按它已经既不能打开也不能提交。TSX 卡片是禁用的、没有关键词。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `SearchTrigger`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## 无障碍

- 触发器是真正的按钮，由 `label`（「Search」）命名，带 `aria-haspopup="dialog"` 与实时的 `aria-expanded`。默认名称就是图标所表示的那个词，这正是要点：图标与可访问名彼此一致。
- 生效点是 `aria-hidden` 的装饰。如果关键词的有无对屏幕阅读器用户重要，请在别处说明——结果计数行，或页面上一个带标签的「清空搜索」控件。
- 面板里的输入框由 `SearchInput` 自己的契约命名：本地化的「Search…」占位符，以及一颗带自己 `aria-label` 的清空按钮（默认「Clear search」；`clearAriaLabel` / `clear_aria_label` 可覆盖它）。占位符不是名字，所以当面板是页面唯一的搜索字段时，请给它命名——一个可见的说明文字，或经由宿主自己的包装器给字段加 `aria-label`。
- 按 Enter 提交这件事本组件哪里都不播报——搜索结果列表应当带一个 polite 实时区域（「12 results for atlas」），好让键盘用户不必离开字段就知道发生了什么。
- 清空按设计是即时的；删掉最后一个字符的用户不经过确认步骤就拿回未筛选的页面。请到页面的空状态里说明这一点，而不是加一个确认对话框。
- Rust 的层没有焦点管理：`open` 变为真时由宿主聚焦输入框，关闭时把焦点归还给触发器。

## 相关组件

- [FilterTrigger](./filter-trigger.md)——孪生能力：同样的外壳档、同样的点，用条件行代替关键词。
- [FilterBar](./filter-bar.md)——标准的筛选条带，用于页面同时携带两个表面的情形。
- [FilterChip](./filter-chip.md)——分面芯片，用于筛选一组已知备选项。
- [SearchInput](./search-input.md)——裸字段，当搜索框应当始终可见时用它。
