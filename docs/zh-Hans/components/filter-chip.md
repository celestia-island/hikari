---
title: 筛选芯片
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip 筛选芯片

`HkFilterChip` 是筛选家族里的分面成员：一颗芯片触发器打开一个弹层（移动端是底部抽屉），里面装着一组多选药丸——同一个类别的各个备选项，全在一处。芯片自身的文字镜像当前选择，所以页面不打开任何东西就能读出它的筛选状态。

- 当一个页面按少数几个**可枚举**分面并排筛选时用它——provider、tier、region——每个分面是一组已知值，且组内的选择按 OR 组合。自由形式的条件请用 [FilterTrigger](./filter-trigger.md) 与 [FilterPanel](./filter-panel.md)；始终可见的一行请用 [FilterBar](./filter-bar.md)。
- 芯片不是一个 `toggle`：`toggle(value)` 上报的是**一个**选项被翻转，`all()` 上报的是「全选」药丸；由**宿主**决定「全选」意味着清空还是选中全部。选中的值在这里从不改变——`selected` 是唯一的真相来源。
- 药丸组本身就是 [PillToggleGroup](./pill-toggle-group.md)；本组件加上触发器、标签镜像与弹窗。

## 导入

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` **不是**根 barrel 的导出——从包根做具名导入会失败（`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`），上面那条子路径导入才是能解析的写法。Rust 形态是 `FilterChip(FilterChipProps { … })`；它的选项类型是 `FilterChipOption`（`value`、`label`、`icon`、`trailing`）。在 `rsx!` 里 `options`、`selected`、`hint`、三处字形接缝与各处理器都可以省略；`label` 与 `all_label` 必填。

## 标签镜像与「全选」药丸

没有选中任何项时，芯片文字是 `allLabel`，否则是**按选项规范顺序**（而不是点击顺序）排列的已选标签，用逗号连接，最多三个，其余以 ` +N` 收尾——一个有十二项选择的分面不该把这条带撑宽。`chipText` 为芯片要表达别的东西的宿主整份覆写这个镜像（比如一个区间走廊读作「VI – ★」）；可访问名遵循同一规则：没有选中项时只是 `label`，一旦有选择或覆写生效就是 `label: chipText`，所以可见状态绝不会被一个光秃秃的类别名掩盖。 `icon` 把触发器换成**图标锚**按钮：收起的芯片渲染那颗字形——一个预先构造的 vnode（如 `h('svg', …)`）——而不是它的文字，样式走幽灵工具条按钮（家族里 28px 的图标档位），选中状态落在该变体自己的 `--on` 面上。`label` 仍是可访问名，所以按钮永远不会读成一个没有名字的字形；而选择镜像虽然眼睛已经看不见它，依然进到那个名字里。

只有当什么都没选时，前置的「all」药丸才戴生效色——「all」是一种状态，不是一个动作。按它会发出 `all()`，自身不改变任何东西。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

四项全部选中，所以两张卡片都读作 **DeepSeek, OpenAI, Anthropic +1**，芯片戴着它的生效面孔。在 TSX 卡片里按芯片打开药丸组；Rust 卡片是关闭状态的快照——那里不会打开弹层。

## 弹窗、提示与宿主的接缝

弹窗内部，每颗药丸都是一颗不带 `role` 的按钮，带 `aria-pressed`（该组是一个 `role="group"`，由 `label` 命名），每颗药丸可以带一个前置字形（`icon`）与一个后置字形（逐选项的 `trailing`，全选药丸用 `allTrailing`）。`hint` 在组下方追加一行——分面的语义（「multi-select」、「clears the others」）是宿主该讲的故事，不是组件的。`chipText` 按前述方式覆写镜像。

宿主接缝存在的理由，是那些不属于本组件职责的条带级关切：排序 / 方向箭头（触发器上的 `renderChipTrailing`，每颗药丸上的 `renderPillTrailing(value)`），弹窗的内容内缩（`padding`，默认 `lg`，因为弹窗装的是内容，不是菜单的「人声」），以及外层关闭（`closeOnBackdrop`），供自己掌管遣散的条带使用。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

这里芯片文字是显式覆写 `This month`，提示行位于药丸下方。两张卡片都展示这个**打开**的帧——TSX 卡片是因为它的 `open` ref 从 true 开始，Rust 卡片是因为 `open: true` 是快照打开它的唯一方式。关闭 TSX 芯片，就能看到收拢的触发器带着同样的覆写文字。

## 单选分面、Rust 缺口与色调

一个必须表现得像**单选**的分面是宿主的规则，不是组件的：读 `onToggle`，然后用那一个值重建 `selected`（就像上面的示例那样）。药丸组在构造上就是多选。

> **Rust 缺口。** 镜像有四处——这里是 Vue 独有的属性与接缝，而不是这一侧漏掉的东西：`selected` 是 `Vec<String>` 而不是 `Set`（成员判断是契约所需的全部，而 Vec 让 prop 可比较）；`icon` 是 `Element` 插槽，而不是该组要解析的组件或名称；也**没有图标锚模式**——触发器永远画文字，这一侧的 `icon` 指的是药丸的前置字形（`FilterChipOption::icon`）；并且**没有色调通道**——Vue 的 `options[].tone` / `data-tone`（逐通道的色相染色）没有对应物，所以镜像只发出 `data-active`。随附样式表里的色调规则在 Rust 形态里是惰性的，而不是错误的。

Rust 里也没有移动端底部抽屉分支：`sheetOnMobile` 是 Vue 从弹层运行时那里拿到的表现，而镜像保持锚定层，由宿主决定形态因子。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

什么都没选中：芯片在静止面孔里读作「All tiers」，而里面那颗「全选」药丸会是着色的那颗。Rust 卡片没有 `padding`——内缩是 Vue 弹层的关切；镜像的表体就是样式表自己的盒子。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**属性** — `FilterChip`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## 无障碍

- 触发器是真正的按钮，带 `aria-haspopup="dialog"` 与实时的 `aria-expanded`；它的可访问名（只是 `label`，或 `label: chipText`）一旦有选择生效就始终包含眼睛所见的那段文字，所以状态不会被类别名掩盖。`title` 携带光秃秃的类别，那正是长芯片所需要的提示条。
- 触发器渲染**没有尖角标记**：展开由 `aria-expanded` 播报，这正是该属性不是可选装饰的原因。不要把芯片造型成让展开状态只体现为视觉。
- 药丸组是一个 `role="group"`，由 `label` 命名。每颗药丸都是带 `aria-pressed` 的切换按钮；全选药丸属于同一个组，所以它的按下状态（「一切都在显示」）与各项选择使用同一套语汇陈述。
- 提示行是组下方的普通文本——没有角色。如果分面的语义（多选、清除其余）是关键承载，请在 `hint` 里或在组的上下文里说出来，好让屏幕阅读器用户听到。
- Rust 的层没有焦点管理，也没有点击外部关闭：由宿主打开它（写入 `open`）、聚焦第一颗药丸、在 Escape 或点击外部时关闭它，并把焦点归还给芯片。

## 相关组件

- [PillToggleGroup](./pill-toggle-group.md)——这个弹窗所包裹的多选。
- [FilterBar](./filter-bar.md)——这些芯片所在的条带。
- [FilterTrigger](./filter-trigger.md)——结构化条件的替代方案，用于不是一组已知备选项的筛选。
- [FilterPanel](./filter-panel.md)——触发器背后的条件行，当一个分面不够用时。
- [SearchTrigger](./search-trigger.md)——与这些芯片共用页头的关键词能力。
