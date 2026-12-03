---
title: FilterBar 筛选栏
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar 筛选栏

`HkFilterBar` 是列表页与表格页标准的筛选条带，有两种标准化的形状：`inline` 是裸行——一块表面、默认插槽里一行对齐的字段，以及一条承载生效筛选计数与 Reset 动词的尾部动作列；`popover` 是收拢的形状——一颗触发器按钮（图标 + 标签 + 计数）锚定同一批字段，再加一条 Apply/Reset 页脚。这条栏拥有装饰、计数与两个动词；**字段是你的。**

- *就是*页面主要交互的筛选（比如一份密集台账）走 `inline`；只是收窄页面的筛选走 `popover`，也就是默认姿态——一条筛选带不该永久占用页面。
- 两个邻居持相反立场：[FilterTrigger](./filter-trigger.md) 把同一块面板放在页头图标按钮背后，[SearchTrigger](./search-trigger.md) 则为关键词这么做。当字段始终可见或只有一行深时用本栏；当页面应当只显示一个带标记的能力时用触发器。
- 本栏的面板放进更窄的表面时所要容纳的条件行是 [FilterPanel](./filter-panel.md)；从一颗芯片打开的单个分面多选是 [FilterChip](./filter-chip.md)。

## 导入

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 形态是 `FilterBar(FilterBarProps { … })`；`mode` 是 `FilterBarMode::{Inline, Popover}`，`label` 是一个 `Option<String>`，其 `None` 回退到本地化的「Filters」，字段则是 `children` 插槽。在 `rsx!` 里一切都可以省略；默认模式是 `Inline`，页脚默认开启。

## Inline：一行、一个计数与一个 Reset 动词

内联形状渲染 `role="search"`，`aria-label` 取自 `label`，一个装着你的控件的 `.hk-filter-bar-fields` 格子，以及一条 `.hk-filter-bar-actions` 列。计数芯片（一颗 `sm` 的主色徽标）**只在有东西生效时**渲染；Reset 按钮是 ghost/小尺寸，并且在零时**禁用**而不是隐藏——能力仍留在原来的位置。Reset 发出 `reset` 且自己不改变任何状态：清空意味着什么，由你的字段决定。

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

上面两个字段是惰性的替身——本页讲的是栏的装饰，而 Rust 卡片是静态快照。它们画出 TSX 卡片的起始画面：一个已选区域（EU）、一个空的 owner，以及停在 1 的生效计数。要一条活的栏，请换成真正的字段组件。

## Popover：收拢的形状与它的页脚

收拢的形状包着一颗 secondary/小尺寸按钮，由 `label` 标注（里面带筛选字形与计数芯片），打开一个装着字段的 `.hk-filter-bar-panel`，并且在 `showFooter` 保持开启时，再加一条 Apply/Reset 页脚。Apply 动词**先**关闭面板、**然后**发出 `apply`——这个顺序是刻意的（`open = false`，然后 `emit("apply")`），所以在 `apply` 上重新取数的宿主已经处在关闭之后；页脚里的 Reset 发出与内联形状相同的 `reset`。只在字段自己实时提交时才把页脚关掉。

弹层自己的打开状态是 Vue 的（它从关闭开始，由 Vue 的 `update:modelValue` 驱动）；Rust 形态把 `open` 当作受控 prop、把 `on_open_change` 作为出口。**快照无法打开弹层**，所以下面的 Rust 示例传 `open: true` 来静态渲染打开的那一帧——那是状态，不是交互。

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

第一条 Rust 栏是收拢的那一帧（`aria-expanded="false"`，DOM 里没有面板）；第二条是打开的——面板、字段与页脚。TSX 卡片从收拢开始：按下触发器就能看到同样的打开画面，按 Apply 关闭它。没有把「打开」写成 TSX prop 的办法，因为那个 ref 归 Vue 所有。

**[D]** 在 Vue 上，触发器的计数芯片与面板共用触发器自己的那个弹层；在 Rust 上根本没有弹层运行时——面板是经由 `filter_popup_layer_style` 绝对定位在栏自己那个 `position: relative` 根上的，所以 Rust 栏上的 `placement` 接受一个 `PopoverPlacement` 并就地定位该层，不做测量、不翻转也不做视口钳制。Vue 的 `placement` 抵达真正的 popper。屏幕上同一位置（对 bottom-start 面板而言），机械不同——在滚动或裁剪祖先内部的锚定可能不同。

## 禁用、计数契约与动词顺序

`disabled` 抵达三处：reset 动词（总是）、页脚里的 Apply 动词，以及弹层触发器。它从不禁用你的字段——那是你的控件，栏也无从知道「禁用」对它们意味着什么。计数是**你提供的数字**（`activeCount`）；栏不检查字段，所以一条显示 `3` 的栏在告诉你三条条件生效，让这个数字诚实是你的职责。

计数规则在整个筛选家族里是共享的：[FilterTrigger](./filter-trigger.md) 把非零计数变成一颗角点，[FilterPanel](./filter-panel.md) 数非空的条件值，[FilterChip](./filter-chip.md) 数一次选择。每个页面挑同一条计数规则，好让各处标记彼此一致。

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

在零个生效筛选时，内联 Reset 是禁用的（不是消失的），计数芯片完全不渲染，弹层触发器带 `disabled`；打开的 Rust 栏展示同样的触发器状态，外加页脚两个动词的禁用。Rust 栏上的 `class` 追加到根节点；Vue 一侧接受一个普通的透传类。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**属性** — `FilterBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 内联形状是一个**搜索地标**：`role="search"`，由 `label` 命名。请传一个说明在筛选什么的标签（「Ledger filters」），而不是泛泛的「Filters」，好让地标列表可导航。
- 弹层触发器是真正的按钮，以 `label` 标注，并带 `aria-haspopup="dialog"` 与实时的 `aria-expanded`，所以展开状态总是被声明。Rust 形态里同样的属性也挂在按钮上；两边都没有 `aria-controls`（面板没有稳定 id）——如果面板需要一个带标签的标题，请自己给。
- 计数芯片是触发器或动作列里的文本（`2`）；它自己没有标签，所以若单看数字有歧义，请在按钮的 `label` 里说「2 filters active」。
- Reset 动词在零时是 `disabled` 而不是隐藏——一个出现又消失的控件比一个变灰的更难找到。手搓动作列时请保持这个行为。
- Apply/Reset 页脚只属于弹层形状；内联形状没有页脚，所以实时提交的内联栏不需要额外的动词。
- 栏里的字段是你的：给它们加标签（本库输入框上的 `ariaLabel`），并让字段的 DOM 顺序成为你想要的阅读顺序。

## 相关组件

- [FilterTrigger](./filter-trigger.md)——同一块面板放在页头图标按钮背后，用一颗角点而不是计数。
- [FilterPanel](./filter-panel.md)——内联栏可以在它的字段插槽里容纳的条件行。
- [FilterChip](./filter-chip.md)——单个分面的芯片触发器，用于栏旁边的分面条。
- [SearchTrigger](./search-trigger.md)——触发器的关键词孪生，供同时还要搜索的页面。
- [Table](./table.md)——本栏所收窄的名册。
