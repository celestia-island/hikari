---
title: FilterTrigger 筛选触发器
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger 筛选触发器

`HkFilterTrigger` 是页头筛选能力：一颗位于页面外壳动作阶梯上的 ghost 图标按钮（宽屏 ghost/32、窄屏 ghost/28），桌面端把 [FilterPanel](./filter-panel.md) 锚定在弹层里、移动端锚定在底部抽屉里，并在任一条条件带值时戴上一颗绿色的右下角点。它是 [FilterBar](./filter-bar.md) 收拢后的兄弟：同一块面板、同一份状态，但页面只显示一颗带标记的按钮，直到有人来问。

- 当筛选不该占用页面的一条带时用它——页头动作行里、搜索能力旁边。当字段就是页面主要交互时，用 [FilterBar](./filter-bar.md)。
- 它的孪生是 [SearchTrigger](./search-trigger.md)：同样的外壳档、同样的角点、同样的单面板交互，只差一个字形。一个页面通常两者都带，并排在页头动作行里，筛选在搜索之前。
- 应用语义是刻意的：**桌面端没有确认按钮**（编辑实时提交，面板靠点外面遣散）；**移动端恰好一个确认按钮**，它关闭抽屉。没有取消，清除一条条件的办法是重新打开面板并清空它的值。

## 导入

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

Rust 形态是 `FilterTrigger(FilterTriggerProps { … })`。它接受面板的 prop（`fields`、`model_value`、`disabled`、`label`）加上自己的（`placement`、`narrow`、`open`），并把面板的三对受控状态原样透传（`add_menu_open` / `add_highlight` / `open_row` 及其处理器）。在 `rsx!` 里除两个面板输入外每个 prop 都可以省略，它们默认是空的。

## 生效点、外壳阶梯与面板

当至少一条条件带非空值时点就亮，包括落在页面已不再声明的字段上的条件，所以过期状态仍然读作「这个页面被筛选了」。它是一枚标记，不是一个动词：它住在角标组件的点形态里（`success` 色调、右下、1px 偏移），`aria-hidden`，且不拦截任何东西。

按钮的档位是共享的外壳阶梯（宽屏 `ghost/32`、窄屏 `ghost/28`——与搜索和设置按钮同档），于是页头那一簇读作一行。那个档位，而且只有它，才是 Rust 的 `narrow` prop 在自己一侧所改变的东西：镜像把 `narrow` 花在外壳档位**和**移动端确认页脚上，而 Vue 从 `useBreakpoint()` 推导出后者。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

两张卡片都展示关闭状态、点已亮的触发器。TSX 卡片点击时打开真正的弹层；Rust 卡片只渲染它的 `open` prop 所说的东西——弹层 / 面板在这里是状态，不是交互。

## 一个受控 `open`，两种足迹

Vue 把 `open` 保存在本地 ref 里，并把同一个布尔交给它的弹层。Rust 形态把 `open` 取作 prop 并发出 `on_open_change`，于是宿主把同一个布尔同时接到触发器与该层上；面板自己的受控状态随行不受影响（`on_value_change` 就是状态写入，并且它是实时发出的，与桌面端完全一致）。

`open` 的那一帧随形态因子而不同：在窄足迹上该层带一条页脚，里面只有一颗主色「Apply」按钮，Apply 关闭抽屉——编辑早已提交。宽足迹上根本没有页脚。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

两个 Rust 触发器是同一块面板在两种足迹上打开的样子：左边是宽的（没有页脚），右边是 `narrow` 的（ghost/28 按钮加上 Apply 页脚），并且被放在锚点上方，好让打开的面板留在框内。TSX 卡片从关闭开始：按漏斗就能看到宽的打开画面。只有 Vue 运行时知道足迹何时变窄，所以移动端页脚在那里不加 prop 就会自己出现——那是 TSX 卡片在桌面预览里唯一无法展示的形状。

`aboveChrome` 是仅 Vue 的 prop（`isNative()` 宿主会转发它）：它把面板抬到窗口标题带之上。Rust 的层是一个绝对定位的盒子，由 `filter_popup_layer_style` 相对触发器自己的 `position: relative` 定位，所以它没有标题带意识，也不接受这样的 prop。

## 禁用、定位与宿主拥有些什么

`disabled` 抵达触发器按钮、页脚里的 Apply 按钮，以及面板内部的每个控件（面板自身也是 `disabled`）。如果状态仍然生效，触发器保留它的点——一个被筛选的页面上的禁用筛选按钮，仍然应该说这个页面被筛选了。

`placement` 是锚定关系（两边默认都是 `bottom-end`）。Rust 的层是内联几何：不测量、不自动翻转、不做视口钳制，也没有点击外部关闭——遣散归宿主（点击外部、Escape、路由变化），当触发器坐在底部带时传一个 `Top*` 定位。Vue 从它的弹层运行时那里拿到这一切。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

一个被禁用的触发器：按钮带 `disabled`，它里面的面板是惰性的，而生效状态仍然点亮那颗点——Rust 卡片展示的正是这样（禁用、点亮）。TSX 卡片是禁用的、且尚无任何生效条件。在 TSX 卡片里按它什么也不会打开；这就是禁用契约的全部。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**属性** — `FilterTrigger`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## 无障碍

- 触发器是真正的按钮，由 `label`（「Filters」）标注，带 `aria-haspopup="dialog"` 与实时的 `aria-expanded`。当页面有多个筛选表面时，请传一个说明它筛选什么的名称。
- 生效点是 `aria-hidden` 的装饰。除非页面在别处说明，否则无障碍树里没有任何东西说「筛选生效中」——比如触发器标签里的生效计数提示，或列表自己的「showing N of M」行。
- 页头动作行保持固定顺序——创建动作、然后筛选按钮、然后搜索能力——所以两个入口在页面之间从不换位。那个顺序属于页面外壳，不属于本组件。
- 桌面端面板靠点击外部遣散并实时提交；没有可播报的确认按钮。移动端那颗唯一的 Apply 按钮就是关闭动词。不要加取消按钮——它的缺席就是设计。
- 面板本身就是 [FilterPanel](./filter-panel.md)，携带那一页的无障碍契约（带标签的运算符组、按下状态、选择器的菜单模式）。
- Rust 的层没有焦点管理：打开时宿主必须把焦点移进面板，关闭时归还给触发器，并且必须在 Escape 时关闭。

## 相关组件

- [SearchTrigger](./search-trigger.md)——孪生能力：同样的外壳档、同样的点，用关键词面板代替条件。
- [FilterPanel](./filter-panel.md)——本触发器所展示的条件行。
- [FilterBar](./filter-bar.md)——始终可见的条带，当筛选值得占一行时用它。
- [FilterChip](./filter-chip.md)——单个分面的芯片触发器，用于页头动作旁边的分面条。
