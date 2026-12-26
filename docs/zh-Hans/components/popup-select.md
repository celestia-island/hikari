---
title: 弹出选择器
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect 弹出选择器

`HkPopupSelect` 是受控选择器：一个字段形状的触发器加一个锚定的列表弹窗，手机上则是底部抽屉。它为那些作为原生 `<select>` 会显得过大的密集行而生——一条筛选条件的值、工具条的单位、某个表格单元格的归属者——它是本组里最小的一个组件，而它的身份是*完整控件*而不是表面。

- 在原生 `<select>` 装不下行解剖（第二行描述、勾选标记、滚动封顶）、而周围那一行已经给字段命名（`hideLabel`）的地方用它。普通表单字段用 [Select](./select.md)；内容不是值列表的面板用 [Popover](./popover.md)。
- **它消费本组其余的一切。** 在 Vue 里它为图层渲染 `HkPopover`（`placement="bottom"`、`offset: 4`、`backdrop: false`、`sheetOnMobile`，字段标签作抽屉标题），为滚动视口渲染 `HkScrollContainer`。在 Rust 里它挂载镜像的 `Popover`、props 完全一样——锚定几何经由那个镜像来自 `feedback::popover::popover_position_style`——所以本页的表面行为是 [Popover](./popover.md) 的，而字段行为是它自己的。
- 列表行携带与 [SelectPanel](./select-panel.md) 相同的 `data-highlighted` / `data-select-index` / `data-checked` 语法；这两个组件是兄弟，不是彼此的层。

## 导入

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

Rust 形态是 `PopupSelect(PopupSelectProps { … })`。Vue 除了 `options` prop 之外还接受一个由 `HkPopupSelectOption` 组成的默认插槽；Rust 镜像只渲染 `options`。该插槽里的自定义行每次渲染都会收到一个 `HkPopupSelectSlot` 作用域——`select(value)` 发射并关闭、`close()` 仅关闭、`highlight(i)` 与 `active(i)` 移动并绘制键盘光标——与原生行所接的线相同。锚点是一个 `PopoverAnchorRect`（Vue 自己测量它的 `triggerRef`），并被透传给复用的 `Popover`。方向键上下按 `options.length` 循环光标，所以插槽里超出 `options` 的行只能用指针到达；滚动定位以行的 `data-select-index` 为键。

## 触发器：它说什么，以及它怎么走步

模型为空时触发器的文本是占位符，否则是匹配选项的标签，否则是原始值——`popup_select_display_label` 是那条回落链的导出陈述，而 `popup_select_trigger_value` 加上最后一道守卫（解析出的标签为空时再次回落到占位符）。雪佛龙在 `md` 下是 16px、在 `sm` 下是 14px，`data-state` 报告 `open` / `closed`。

按键，重新表述为纯函数 `popup_select_key_action(key, open)`：

- `Enter` / 空格——切换。
- **关闭**时的 `ArrowDown` / `ArrowUp`——打开（Vue 随后通过一个 watch 从模型重新种入光标；`popup_select_open_highlight` 就是那次种入）。
- **打开**时的 `ArrowDown` / `ArrowUp`——移动光标，带环绕。
- 打开时的 `Escape`——关闭**并消费**，好让承载这个选择器的表面保住自己的 Escape；关闭时——一个安静的、继续冒泡的空操作。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```
```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

两张卡片都显示**关闭**的控件：`div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]`，其中 `span.hk-popup-select-value` 读作「Inbox」，外加雪佛龙。这不是 Rust 示例的缺陷——它就是诚实的默认，因为在有人打开它之前，两边 `open` 都是 `false`。TSX 卡片是活的：按下去、用方向键走、选一行；Rust 卡片渲染它 props 所描述的帧，并通过 `on_value_change` 报告选中的值。

> **来源缺口（Rust）。** 被复用的 `Popover` 没有 Teleport，所以图层以由 `anchor` 推导出的行内 `position: fixed` 几何就地绘制。给 Rust 的 `PopupSelect` 一个显式 `anchor`（就像下面第二个示例那样），否则气泡会回落到样式表的默认盒子——而在静态渲染里 `data-hk-outside` 护盾属性缺席（没有页面可监听），这是预期的，不是坏了。

## 打开的帧，以及行的解剖

带 `description` 的选项长出一个两行内容区（`span.hk-popup-select-item-body` → `-label` + `-desc`）；没有描述的选项保持**完全**标准的行——一个裸标签 span，没有包裹层，没有视觉位移。这种不对称在上游是有意的（R2 契约）：带描述的解剖不得渗进那些没什么可描述的行里。

在 Rust 一侧 `open`、`highlighted_index` 与 `anchor` 都是受控的（`on_open_change` / `on_highlight_change` 写入者），因为 crate 什么都不存；Vue 三者都放在本地变量里，并通过模块级的 `activePopupId` 单例协调各实例，好让同一时刻只有一个弹窗打开。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```
```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

Rust 卡片是**打开**的帧，以 props 写出：`open: true`、光标在第 1 行、一个锚点矩形——因为快照没法按触发器。它画的是被复用的气泡图层（`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`），里面是 `div.hk-popup-select-viewport`，每个选项一个 `div.hk-popup-select-item`，第二个带 `data-highlighted`、第一个带 `data-checked`。TSX 卡片一开始关闭——按下去就能真看到同一图层，两行式行与标准行并排。

`[D]` **没有跨实例单例。** Vue 的 `activePopupId` 在某个弹窗打开时关掉其他所有打开的弹窗。Rust 镜像什么都不存，所以想要「同一时刻只开一个」的宿主得在自己的状态里保留一个共享的打开 id，并把其他的渲染成关闭。

`[D]` **没有 `scrollIntoView`。** Vue 查询 `[data-select-index="…"]` 并把光标滚进视野；镜像发出同样的 `data-select-index` 钩子，好让宿主能做到，但光标本身只是移动。

`[D]` **没有 `HkScrollContainer`。** 那个组件没有 Rust 镜像，所以 `.hk-popup-select-viewport` 直接渲染，容器的两项职责写成行内样式（`popup_select_viewport_style()`：flex 列、`--space-2` 的间隙与内嵌量，以及 `overflow-y: auto`，好让面板自带的 240px 上限滚动而不是裁剪）。覆盖式滚动条的控件按同一条规则缺席。

## 尺寸、标签、错误与无标题变体

`size` 是密度档：`md` 是表单字段的标准档（2.5rem 触发器），`sm` 是给密集行用的紧凑档（2rem）——与 `DatePicker` 和 `Input` 携带的同一套划分。`error` 给触发器上色（`data-error` 原样保留消息字符串）并在控件下方渲染一行 `p.hk-popup-select-error`。`required` 在标题里追加 `*` 标记。

`hideLabel` 压制标题，同时保持 `label` 的**语义**：触发器把它当 `aria-label`，抽屉把它当标题。这正是 [FilterPanel](./filter-panel.md) 的 `[字段 | 运算符 | 值]` 网格需要的样子——字段在那一行里已经被命名，控件上方再来一个标题会读成重复。

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```
```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

两张卡片都渲染这个无标题、带错误的控件：没有 `label.hk-popup-select-label`，触发器上取而代之的是 `aria-label="Scope"`，它上面还带 `data-error="Pick a scope before saving."`，消息行在下。注意 `hideLabel` 打开之后 `required` 做什么：`*` 住在标题里，而没有标题可标——所以 `required` 标志在这个形态里两边都**没有可见效果**。如果这个形态必须说「必填」，就说在占位符或错误文本里。

`[D]` **sm 档以下触发器标记不同。** 对 `md`，Vue 渲染的是 `class={["hk-popup-select-trigger", ""]}`（一个空数组项）；Rust 镜像丢掉那个空档，好让类名列表永远不会序列化出双空格。只是观感问题，但它意味着两棵树之间严格的 `class="…"` 字符串比较，对每个 `md` 选择器都会不同。

`[D]` **disabled 属性的序列化方式不同。** Vue 渲染裸布尔 `disabled`；Rust 镜像写 `disabled=""`。两者都是合法 HTML，都匹配 `[disabled]`，但对确切属性字符串做查询或断言的宿主会看到不一致。用 `[disabled]` 测，永远不要用 `[disabled="true"]`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**属性** — `PopupSelect`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 无障碍

- 触发器是一个真正的 `button type="button"`；标题被隐藏时，它由 `aria-label={label}` 命名，所以 `hideLabel` 永远不会让控件丢掉名字。即使要藏，也请把 `label` 设上。
- 弹窗是 [Popover](./popover.md) 的：一块由字段标签命名的 `role="dialog"` 面板，在手机上停靠成阻塞式抽屉并带抓手与 ✕。行本身是携带 `data-*` 标记的普通 div——这个控件在外观上是 listbox，而两边都不发出 `role="listbox"` / `aria-activedescendant`。页面若需要 listbox 语义，由宿主在这个控件周围提供。
- 方向键移动的是一个视觉光标式的高亮，不是选中：只有按下一行或使用 `Enter` 时值才改变，而 `Escape` 只关闭一层。
- `error` 既渲染成文本、也渲染成触发器上的 `data-error`；这条消息在两边都没有接到 `aria-describedby` 或 `aria-invalid`。如果校验失败必须被播报，就得由周围的表单字段来承载。
- `required` 是视觉的：触发器上没有 `aria-required`，而在 `hideLabel` 形态下那个标记根本不渲染。
- 被 `disabled` 的触发器不会在点击或任何键上打开（`popup_select_key_action` 只在未禁用时才被咨询）——但标题仍然渲染，所以禁用的字段保住了自己的名字。

## 相关组件

- [Popover](./popover.md)——本控件所挂载的图层。
- [SelectPanel](./select-panel.md)——另一块下拉表面，用于自定义内容而不是值列表。
- [Select](./select.md)——标准字段，当看起来原生的控件就够用时。
- [FilterPanel](./filter-panel.md)——`hideLabel` 为之而设计的行网格。
