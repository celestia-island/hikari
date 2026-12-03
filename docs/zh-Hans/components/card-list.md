---
title: CardList 卡片列表
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# CardList 卡片列表

`HkCardList` 是标准的细线列表：一张无内边距的卡片，其表体是一个 `role="list"` 的行列，行与行之间以细线分隔。每一行是一个 `HkListRow`——一枚可选、带色调的图标芯片，一个主列（标题、副标题、自由内容），以及一条尾部通道，用来放徽标、开关或控件。它之所以存在，是因为这套解剖结构在变成组件之前已经被复制粘贴到十个控制台视图里：一块带边框的表面，`px-4 py-3` 的行、12px 的沟槽、行间一条细线。

- 当记录*就是*一张网格——有宽度的列、排序、选择、批量操作——用 [HkTable](./table.md)；列表行没有列，也没有表头。
- 当行需要一个编辑器与逐行校验行时，用 [HkEditableTable](./editable-table.md)。
- 一组带图标、标题与尾部状态的记录，正是本组件的职责；若要给包含这样一个列表的标题分区，把它放进 [HkSectionCard](./section-card.md)。

## 导入

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

Rust 形态是两个普通函数，`CardList(CardListProps { … })` 与 `ListRow(ListRowProps { … })`。`CardList` 把子节点包进一张 `padded: false` 的 `Card`，与 Vue 完全一致；差别在于它如何判断到底有没有行，这正是第二节的主题。

## 行：图标、标题、副标题与尾部通道

`HkListRow` 是行的形状：`icon`（渲染为 `HkIconChip`）、`iconTone`（默认 `primary`，取自 `HkStatCard` 的调色板）、`title`、`subtitle`、用于主列中其余任何内容的默认插槽，以及一个钉在右侧边缘、用来放徽标、开关或小按钮的 `trailing` 插槽。每一部分都是可选的——只有标题的行是合法的，只有默认插槽的行就是自由形式的情形。

行是**列表项，不是按钮**。当整行都要下钻时设 `clickable`：它加上 `tabindex="0"`、`hk-list-row-clickable` 类（光标、焦点与悬停契约），以及一个 `click` 事件——它在指针点击时触发，*也*在行自身获得焦点时按 Enter / Space 触发——从可聚焦子节点冒泡上来的按键不受它干预。在 Vue 形态里，尾部通道内的点击会停在自己的包装器上，所以该通道里的开关或删除按钮自己拥有这次按下，绝不会让行的下钻被触发两次；Rust 镜像也会包裹这条通道（`div.hk-list-row-trailing`，样式在卡片列表的样式表里），但这个包装器不带点击拦截：尾部按下仍会冒泡到行处理器并连带触发下钻，Vue 形态则在包装器上把它截住。[ListRow](./list-row.md) 记录了这处同样的分歧。

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

字形不同是刻意的：Vue 一侧有整套 lucide（`Server`、`Database`），而 `MdiIcon` 是固定的枚举，没有数据库或盾牌字形，所以用了最接近的已发布替代（`CubeOutline`、`Package`、`Layers`）——同一份列表，三个不同的象形符号。镜像还有两条结构性说明。第一，`has_rows` 是一个显式标志：Rust 的 `Element` 总是存在，所以 Vue 那种「默认插槽渲染出东西了吗？」的探测无法存在——只要传了行就传 `has_rows: true`，否则列表会渲染空分支。第二，镜像的 `ListRow` **要求** `children`（它没有默认值），而 `empty_vnode()`——prelude 里的空文本节点——就是写空默认插槽的方式（`rsx! {}` 既没有元素也没有花括号表达式，宏会以 `Expected element, braced expression, or control flow` 拒绝它）；`trailing` 是一个 `Some(rsx! { … })` 插槽，这个示例略去了它，所以 Rust 卡片不显示徽标，而 TSX 卡片显示。

## 空状态，以及什么算「没有行」

空分支正是 Vue 那个 prop 无法对应的地方：组件检查默认插槽**渲染后**的 vnodes，而不是插槽函数，并把注释占位、空子节点数组或由假值组成的片段一律视为*什么都没渲染*。这正是让那条经典写法成立的原因——对空数组做 `<HkListRow v-for="row in rows">` 与用 `v-if` 控制的行都读作空，于是列表收拢为空通道，而不是显示一张空着的带边框卡片。

`empty` 插槽替换的是**整个列表表面**（没有 `role="list"` 包装器，没有细线）；没有 `empty` 插槽也没有行时，表体在卡片里就是空的。两种情况下列表都在一张无内边距的卡片里，所以空状态通道要自带内缩。

`total` 是滚动进度的分母：它被转发给最近的一层已启用 [HkScrollProgressDock](./scroll-progress-dock.md)，省略它会让停靠去数已交付的 DOM 行——对完整交付的列表是对的，对窗口化的列表则会偏少。

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

TSX 卡片从空开始并显示 `empty` 通道；删掉一个非空列表的最后一行会把它翻回同一条通道，而宿主不需要任何 `v-if`。Rust 卡片是同一个分支，由 `has_rows: false` 驱动——而且它的 `children` 被整个省略了，镜像的 `CardList` 并不需要它（只有 `ListRow` 要求 children）。

## 行操作：覆盖通道与触摸菜单

`actions` 把一行变成一个带具名命令的记录。在指针设备上，这个数组渲染为一条内联的图标按钮通道，每个按钮由其 `name` 命名（那个字符串既是按钮的可访问名*也是*它的提示条），`danger` 以破坏性样式绘制它，`disabled` 拒绝按下；这条通道被包在一个 `role="toolbar"` 里，由 `actionsLabel` 命名，在悬停 / 内部聚焦时显现——隐藏时它不占用行的任何宽度。`actionsMode: "persistent"` 把这条通道推进流里，让它常驻可见。

在触摸优先的客户端（`hover: none` 或 `pointer: coarse`）上，同一个 `actions` 数组变成一个 ⋯ 触发器，打开 `HkMenu` 弹出菜单，因为提示条在那里永远不会触发。这个切换是自动的；`actionsMenuLabel` 命名该触发器与菜单标题（回退到 `actionsLabel`）。在行内轻触会显现覆盖通道；在别处轻触则遣散它。

每个动作都需要一个 `name`。它是菜单选择映射回的动作所用的键，所以同名动作就是同一个条目——请在每行内保持唯一。

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

动作通道仅限 Vue。镜像携带了行外壳、图标芯片、标题 / 副标题 / 默认插槽与尾部插槽——但没有 `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`，所以需要逐行命令的 Rust 列表把它们渲染在**尾部槽或默认插槽里**，并自己负责点击处理（以及触摸菜单）。如果这些命令在两种形态上必须表现一致，Rust 宿主用 [HkTable](./table.md) 的 `manageable` 列会更省事，那一列镜像确实携带。

`HkCardList` 自己的 Vue prop 列表很短——只有 `total`。本页描述的 Vue API 其余部分都长在 `HkListRow` 上（它的 prop、它的 `click` 事件与它的插槽），上面生成的表格没有覆盖这些：它是按页面的 `component.vue` / `component.rust` 名字生成的，而行是第二个导出。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**属性** — `CardList`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 行列表是真正的 `role="list"`，其子节点是 `role="listitem"`，所以屏幕阅读器会播报条目数。图标芯片按契约是装饰性的（`aria-hidden`），所以行的含义必须落在它的标题 / 副标题文字上——不要把唯一的标签放进芯片里。
- `clickable` 的行是 `<div role="listitem" tabindex="0">` 加一个 Enter / Space 处理器：它可触达、可激活，但它**不是**链接也不是按钮，所以它作为没有自身角色的列表项被播报——一次必须以导航形式播报的下钻，应当在行的主内容里包一个 `<button>` 或 `<a>`。在 Vue 形态里，在可聚焦子节点（开关、通道按钮）上按下的键留给那个子节点；镜像的键盘处理器没有这种目标检查，所以在可点击的 Rust 行里，对焦点控件的 Enter 也会执行该行的 `onclick`。
- 指针动作通道是一个 `role="toolbar"`，由 `actionsLabel` 命名，每个动作一个具名按钮；没有 `actionsLabel` 时工具栏没有名称。触摸形态是一个 `aria-haspopup="menu"` 触发器，其 `aria-expanded` 跟随弹窗。
- 尾部通道与动作通道内的点击停在其包装器上，所以这些通道里的按钮绝不会触发行的下钻——包括键盘 Enter 合成的那次点击。
- `total` 只是进度分母；它不由列表本身播报，报告进度的是停靠的药丸。

## 相关组件

- [HkTable](./table.md)——当记录需要宽度、排序、选择或批量行操作时使用的列网格。
- [HkEditableTable](./editable-table.md)——带校验的内联编辑所用的可编辑网格。
- [HkSectionCard](./section-card.md)——用标题、提示与脚注为列表定框的标题分区。
- [HkScrollProgressDock](./scroll-progress-dock.md)——`total` 所喂养的那颗药丸，为长列表数行。
- [HkEmptyState](./empty-state.md)——本列表的 `empty` 插槽通常渲染的标准空通道。
