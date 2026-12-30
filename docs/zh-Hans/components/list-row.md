---
title: 列表行
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow 列表行

`HkListRow` 是卡片列表里的一条条目：一枚可选、带色调的图标芯片，一个主列（标题、副标题以及一个自由形式的默认插槽），以及一个钉在行内末端的尾部列，用来放徽标、开关或按钮。这一行默认是 `role="listitem"`，只有你要求时才变成控件——`clickable` 加上整行的下钻（光标、悬停底色、焦点环、Tab 停靠点、Enter 与 Space）。这套解剖结构——带边框的表面，行按同一个内缩排列、彼此相隔一条细线，绝不用裸 `ul` / `ol`——是控制台家族的「卡片行」标准，而它在变成组件之前已经被复制粘贴到十个视图里。

- 把这些行堆起来、掌管列表表面、细线分隔与空状态的那条带是 [CardList](./card-list.md)。本页只讲行本身。
- 当每条条目都是一条自上而下读的记录时，用行：一台服务器、一个主题、一条已保存的查询。当数据是表格型的——每条记录有若干可比的列——列表就该是一张表。
- 行自带两类行级控件：`trailing` 插槽（始终可见，是记录自身内容的一部分）与 `actions` 通道（以名称标注、平时隐藏、参与后才显现的图标按钮）。`trailing` 插槽是行放常驻控件的地方；`actions` 是行的选项菜单住的地方。
- 只含一个动作的 `actions` 数组，与本库其余部分使用的独立「触发器 + 弹窗」组件 [RowActions](./row-actions.md) 是同一种「行操作」思路。两者是不同的组件、不同的标记；该用哪一个，是最后一节的主题。

## 导入

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

Rust 形态是普通函数 `ListRow(ListRowProps { … })`；在 `rsx!` 里元素形式是 `ListRow { … }`，每个 prop 都可以省略。该组件没有自己的样式表：它的规则住在卡片列表的样式表里，Rust 注册表已经在 `card-list` 名下携带了那份样式表。

## 解剖：图标、主列与尾部

这一行是一条最多三个格子的 flex 行。`icon`（Vue：任意图标组件）渲染在标准的 `HkIconChip` 里，`iconTone` 从统计卡片调色板里取出它的色调——默认 `primary`，另有 `success`、`warning`、`error`、`info` 与 `muted`。接下来是主列：`title` 与 `subtitle` 各占一行，两者都省略号截断而不是把行撑宽，默认插槽在它们下方渲染，作为行的自由形式表体。尾部格子是 `trailing` 插槽，被推到行内末端，只在插槽确实带了东西时才渲染。

省略 `icon` 会整格去掉芯片，于是主列从行自身的内缩处开始。Vue 把 `icon` 类型化为组件，并以芯片自身字形尺寸挂载它；Rust 镜像接受有类型的 `MdiIcon` 并渲染同一个芯片，所以两种形态产出相同的盒子，只是字形的管线不同。

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

行的自由形式表体是默认插槽（Vue 的 `slots.default`，Rust 的 `children`），渲染在副标题之后、主列之内。它是放进度条、标签行、段落的地方——任何仍然属于记录身份、而不是属于尾部控件的东西，这正是该插槽在主列*之内*而不是在其旁边的原因。

## 下钻，以及停在边界上的点击

`clickable` 把整行变成一个按下目标。它设置指针光标与悬停底色，给行加上 `tabindex="0"`，并让 Enter 与 Space 带原始事件发出 `click`——与指针按下发出的是同一个事件。没有 `clickable` 时行是惰性的：没有 Tab 停靠点、没有处理器、没有光标变化。

随之而来还有两道守卫。`trailing` 列内与 `actions` 通道内的按下停在自己的包装器上，所以在尾部格子里切换的开关、或动作通道里的删除按钮，绝不会同时选中该行——2026-11-13 的现场报告就是一次逐行删除同时打开了该行。键盘会在获得焦点的按钮上合成一次普通的冒泡 `click`，所以守卫装在容器上，同时覆盖两条路径。

**[D]** 这道守卫也正是两种形态键盘行为不同的原因。Vue 在行的 keydown 处理器里检查 `e.target !== e.currentTarget`，不干预从可聚焦子节点冒泡上来的按键；Rust 镜像没有事件目标，所以它的 keydown 处理器读到键就执行——冒泡守卫是通过 Vue 那份额外的检查表达的，而不是镜像。

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Rust 的 `ListRow` 通过 `onclick` 接收 `click` 事件；镜像把它克隆两次，一次进指针处理器、一次进 keydown 处理器，于是两个调用点共用一个处理器值，任一路都不会活得比它久。下面这个 Vue 形态是交互式的那个：按下第一行会更新计数，第二行的开关切换而不碰它——这就是现场演示的阻止传播契约。

## 动作通道：覆盖式、常驻式与触摸菜单

`actions` 是行的选项控件数组：`{ name, icon?, danger?, disabled?, onSelect }`。`name` 必填，因为它是按钮唯一的身份——指针设备上它是提示条的文字，触摸设备上（提示条永不会触发）它是菜单行的标签。

`actionsMode` 决定布局。`overlay`（默认）把这个数组停在流之外：不占用行的宽度、保持隐藏，参与期间临时覆盖尾部内容——指针设备上是悬停或键盘聚焦，触摸设备上是轻触。`persistent` 把这个数组放到最后一列并让它常驻可见。前一种布局用 `role="toolbar"` 与 `actionsLabel` 给通道命名。

这条通道还有第二张面孔，由设备而不是 prop 来选择。在触摸优先的视口上，行渲染一个 `⋯` 触发器而不是逐动作按钮；该触发器带 `aria-haspopup="menu"` 与 `aria-expanded`，打开一个以动作名称为行的弹出菜单，并且只执行被选中动作的 `onSelect`。`actionsMenuLabel` 命名该触发器与菜单标题，回退到 `actionsLabel`。

动作通道仅限 Vue。Rust 的 `ListRow` 没有 `actions`、没有 `actionsMode`、也没有触摸触发器——Rust 行的控件就是宿主放进 `trailing` 的那些。

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

没有任何事件携带通道里的按下，所以这一行仍然恰好只有一个事件——`click`——而通道从不产生它：每个动作自己的 `onSelect` 就是汇报，完全像 [Tabs](./tabs.md) 的附着 `actions` 里那种逐动作回调。

## 行内的行操作，以及它旁边的 RowActions

现在有两个组件都提供「行上的一个 `⋯`」，而它们不可互换：

- **动作通道**（本组件的 `actions`）是列表行的一个属性。在指针设备上它是一条具名图标按钮的工具栏，在触摸设备上它是单个菜单触发器，它住在行自己的最后一列内部，由 `HkListRowAction` 数组喂养。
- **`HkRowActions`** 是一颗独立的 ghost 图标按钮，带可选的 `HkMenu` 弹窗、`open` / `select` 事件、一个 `size` 档与一个本地化的默认标签。它是表格以及任何不是卡片列表的容器的通用行控件能力。见 [RowActions](./row-actions.md)。

想要朴素「`⋯` + 菜单」能力的卡片列表，可以把一个 `HkRowActions` 放进 `trailing`，而不用动作通道；表格行使用 `HkRowActions`，根本没有通道。
<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**属性** — `ListRow`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 值、chevron 与禁用行

`value` 在主列与尾随插槽之间加一列右对齐的状态文本——“开启”“自动”或一个计数——并带省略截断样式，让长值不会把尾随控件挤出整行。`chevron` 在尾随插槽之后追加一个装饰性的 `ChevronRight`（aria-hidden）：它标示可下钻的行，而不增加文字标签。

`disabled` 把整行标为不可交互：渲染 `aria-disabled="true"`，去掉 Tab 停靠点与可点击悬停契约，可点击的行不再在指针按压以及 Enter 或 Space 上发出 `click`。尾随内容保留自己的 stopPropagation 守卫，因此宿主未禁用的开关或按钮仍拥有自己的按压。

Rust 镜像携带同样三个字段（`value: Option<String>`、`chevron: bool`、`disabled: bool`），并渲染相同的 `hk-list-row-value`、`hk-list-row-chevron` 与 `hk-list-row-disabled` 标记；禁用的行会去掉 tabindex、点击与 keydown 处理器。

## 无障碍

- 行是 `role="listitem"`；`CardList` 在它外面提供 `role="list"`，两者应当成对出现——列表之外的列表项会被播报成不伦不类的东西。
- `clickable` 是让行可触达的东西：它加上 `tabindex="0"` 与一个 Enter / Space 处理器，于是这一行是一个 Tab 停靠点，表现得像按钮却不声称那个角色。已经会导航的容器（比如被链接包住的瓷贴）里的一个 `clickable` 行，会在一个停靠点上放两个激活行为。
- 图标芯片是 `aria-hidden` 的，所以只有图标的一行根本没有可访问文本。请给这样的一行一个标题或副标题，或者让它的默认插槽承载芯片所替代的那段文字。
- **[D]** 芯片的默认色调不同：Vue 的 `iconTone` 默认 `primary`，而 Rust 的 `icon_tone` 字段没有自己的 `#[default]`，因此落到 `StatTone` 的默认值 `muted`。应当以 primary 芯片打头的 Rust 行必须显式传 `icon_tone: StatTone::Primary`；省略它渲染出的是灰色芯片，而 Vue 行显示的是带色调的芯片。
- 每个动作上的 `name` 是按钮的可访问名（`aria-label`），不是装饰：没有 `name` 的动作渲染出无名的按钮。`actionsLabel` 命名工具栏，于是通道到达时是「Record actions, toolbar」，而不是一串零散的按钮。
- 触摸时通道收拢为一个触发器，带 `aria-haspopup="menu"` 与 `aria-expanded`，所以打开状态会被播报；菜单自己的行携带与指针通道提示条相同的名称。
- 点击守卫是语义性的，不是外观性的：没有它，行级的删除会顺带下钻，键盘用户按一次 Enter 会得到两个动作。

## 相关组件

- [CardList](./card-list.md)——堆叠行、绘制细线并渲染空状态的那块表面。
- [RowActions](./row-actions.md)——独立的 `⋯` 触发器及其菜单，适用于不是卡片列表条目的行。
- [Badge](./badge.md)——尾部格子通常的内容。
- [Switch](./switch.md)——证明点击守卫的尾部控件：它切换而不打开该行。
- [IconChip](./icon-chip.md)——前置图标所渲染的芯片，以及它的色调调色板。
