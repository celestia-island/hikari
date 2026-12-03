---
title: FilterPanel 筛选面板
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel 筛选面板

`HkFilterPanel` 是筛选能力内部的条件行列表，也是本库定义**筛选条件模型**的唯一地方。一条条件是 `{ key, op, value }`——哪个字段、哪个运算符、什么文本——而一个字段是 `{ key, label, kind, options?, operators?, placeholder? }`。面板为每条条件显示一行（`[字段标签 | 运算符开关 | 值控件 | 删除]`），再加一个生长动词「Add condition」，它打开声明字段的选择器。

- 它是 [FilterBar](./filter-bar.md) 的弹层与 [FilterTrigger](./filter-trigger.md) 的页头按钮那一对的另一半：那些组件拥有*表面*，本组件拥有*条件*。把它放进栏的字段插槽或放在触发器背后，就是全部的组合。
- 备选项事先已知的单个分面（一份 provider 列表、一组状态）根本不需要条件行——那是 [FilterChip](./filter-chip.md)。关键词是 [SearchTrigger](./search-trigger.md)。
- 语义也作为纯函数导出（`hkFieldMatches`、`hkConditionMatches`、`sanitizeNumberInput`）：页面可以用面板所描述的完全相同的那条规则筛选自己的行，也可以把服务端约束在同一条规则上，而不是重新发明一遍。

## 导入

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

Rust 形态是 `FilterPanel(FilterPanelProps { … })`；状态类型在两边都是 `FilterState = Vec<FilterCondition>`。在 `rsx!` 里只有 `fields` 与 `model_value` 要紧——`disabled`、`label`、三个受控状态 prop 与三个处理器都默认「关闭 / 无」。

## 条件模型：按类型分的运算符，以及它们如何组合

每种字段类型提供固定的运算符集：`text` → `approx` / `napprox`（包含 / 不包含），`number` → `lt` / `lte` / `eq` / `gte` / `gt`，`select` → `eq` / `ne`，`date` → `gte` / `lte`。字段上的 `operators` 覆盖该集合——而用 `[]` 覆盖之后仍然是空的（`??` 只在 `undefined` 时落空），所以某字段可以一个运算符都不提供。

同一个字段可以携带**多条**条件：状态是一个有序数组，不是一张 map。它们按两个类别组合——*匹配*类（`approx`；对 `select` 再加 `eq`）按 OR 组合，所以 `≈banana` 与 `≈apple` 会匹配包含任一个的行；其余每条条件都必须各自成立（AND），所以 `≥10` 与 `≤50` 构成一个区间，而 `≉draft` 起排除作用。空值被整个跳过；空列表匹配一切。

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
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
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

两张卡片展示同样的四行；TSX 卡片还额外为每个字段的一条样本行打印 `field_matches`（「Apple juice」命中文本类，「24」落在区间内）。在 TSX 卡片里编辑值是实时的——那些控件是真的——而 Rust 的行只是画出给定的状态。

## 固定行、选择器与未声明的键

面板携带**两类条件**。声明了 `pinned` 的字段渲染为顶部一行常驻行：每个字段一行、始终可见、永不可删——清除它靠的是它自己值控件里的「All」条目。固定字段从不出现在选择器里。其余每个字段都按需藏在「Add condition」之后，它的菜单列可添加的字段；重新选一个面板已持有、且带一条相同空条件的字段，什么也不会加。

状态里某个键已经不再对应已声明字段的条目（页面在活状态之下重命名了一个字段）仍然会渲染——一行只点出原始键的裸行，可删但不可编辑——所以遗留状态从不悄悄消失。

> **Rust 缺口。** `FilterFieldDef` 没有 `pinned` 字段，Rust 面板把每个状态条目都渲染为普通的可删行。固定带是仅 Vue 的形状；在 Rust 一侧，请按它「All」条目的方式表达一个常驻字段——一条值为空的 select 条件，在未被选中之前不筛选任何东西。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

TSX 卡片在两条按需行上方显示固定带；Rust 卡片复现同样的两条条件行，只是 scope 作为一条普通行存在，其空值渲染为本地化的「All」条目。可见的差别是固定行缺少删除动词、位置固定——这是仅 Vue 的形状。

## 受控状态：Vue 留在 ref 里、Rust 取作 prop 的东西

Vue 在本地 ref 里保存三个瞬态：选择器（`addMenuOpen`、`addHighlight`），以及每一行自己的弹窗控件（`open`）。Rust 镜像把这三者全部取作 prop——`add_menu_open`、`add_highlight: i32`（`-1` = 无）、`open_row: Option<u32>`——并以 `on_add_menu_change`、`on_open_row_change` 与 `on_value_change` 为出口。一次宿主接线就驱动整块面板，而镜像不存任何东西。Vue 的 `watch(fields)` 协调变成纯函数 `add_menu_reconciled`（菜单为空时关闭选择器、越界的高亮被钳制）；键盘模型是 `add_menu_key`（方向键带环绕移动高亮，Enter/Space 确认，Escape 关闭一层并阻止冒泡）。

**快照跑不了弹层。** Rust 选择器渲染为面板的一个绝对定位*兄弟节点*——Vue 则传送自己的那个，两者在静态预览里都不会执行——所以下面的示例传 `add_menu_open: true` 与 `add_highlight: 1` 来静态绘制打开的选择器。在 TSX 一侧选择器是真正的弹层：按「Add condition」看同一帧。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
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
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

Rust 卡片绘制空面板、选择器打开、第二个字段高亮；TSX 卡片从空开始、选择器关闭，点击时打开。另一个仅 Rust 的状态是同一时刻只有一行的弹窗：`open_row: Some(0)` 打开第一行的值控件，而在 Vue 里每一行各持自己的 ref。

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

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**属性** — `FilterPanel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## 无障碍

- 面板根由 `label`（`aria-label`）命名——「Ledger filters」——并携带样式表所读取的 `data-active` / `data-empty` 标记；两者都不被播报。
- 每行的运算符列是一个 `role="group"`，命名为「`<字段标签> — <面板标签>`」，所以运算符字形与它们的字段一起被读出。每个运算符都是真正的按钮，被选中的那一个带 `aria-pressed`、一个 `aria-label` 与匹配的 `title`；标签是真正的操作（「contains」、「at least」），绝不是字形名。
- `[D]` 在 Rust 一侧，`select` 字段的精确对子被绘制并命名为**equals / not equals**（= / ≠），而 Vue 换成模糊对的字形与措辞（≈ "fuzzy match"）。与 `condition_matches` 一致的是 tairitsu 那种形态；把 Vue 的措辞当作偏差，而不是参照。
- 删除动词是一个带 `aria-label` / `title`「Remove condition」的按钮；若你在同一字段上渲染了多条条件，请把字段名加进行上下文（「Remove condition: Name, contains banana」）——默认标签无法区分兄弟行。
- 生长动词是 `aria-haspopup="menu"` 加实时 `aria-expanded` 与 `data-state`；它的选择器是一个 `role="menu"`，内含名为「Choose a field to add」的 `role="menuitem"` 按钮。焦点留在触发器上，方向键移动高亮——宿主若渲染自己的选择器就必须镜像这套游走模式。
- 固定行不带删除动词，所以用户无法去掉那个字段；该行的值控件是唯一的动词。如果状态不明显，请在标签或提示里说明。
- 未声明键的行是惰性的：它们的运算符按钮与控件是 `disabled`，因为没有已声明的东西可以对照编辑。它们仍然可删。

## 相关组件

- [FilterBar](./filter-bar.md)——内联或在其弹层里承载本面板的那条带。
- [FilterTrigger](./filter-trigger.md)——把本面板作为对话框承载的页头按钮。
- [FilterChip](./filter-chip.md)——分面替代方案，用于一组已知备选项。
- [SearchTrigger](./search-trigger.md)——坐在筛选按钮旁边的关键词孪生。
