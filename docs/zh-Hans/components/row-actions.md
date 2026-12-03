---
title: RowActions 行操作
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions 行操作

`HkRowActions` 是本库标准的、位于数据行末端边缘的那个 `⋯`。它是一颗处于名册尺寸档的 ghost 图标按钮，带一个本地化的可访问名，并且有两种模式：**触发器**模式只汇报这次按下（`open`，携带按钮本身，好让窗口关闭时能把焦点还给它），**菜单**模式则在你交给它的条目之上承载一个 `HkMenu` 弹窗并汇报选择。这个组件之所以存在，是因为「`HkIconButton` 加 `MoreHorizontal`」这套组合在一个又一个视图里被手搓；它所标准化的，是字形、尺寸档、标签与点击隔离。

- 当某一行的选项菜单应当在它所属的行旁边打开时用它：表格行、面板行、任何不是卡片列表的列表。
- 它拥有的是能力本身，从不拥有目的地。触发器模式下由使用者决定打开什么；菜单模式下弹窗是本库自己的，所以需要窗口而不是菜单的行应当选触发器模式。
- 按下会被阻止到达祖先，所以放在可点击单元格或可点击行里的触发器只会打开它自己。这与 [CopyBadge](./copy-badge.md) 遵循的是同一条契约，也是行级下钻永远不会触发两次的原因。
- **仅限 Vue。** 没有 Rust 形态：`packages/components/src` 不提供 `RowActions`，镜像的卡片列表行通过 [ListRow](./list-row.md) 自己的 `actions` 数组来表达逐行控件。Rust 页面自己渲染 `⋯` 按钮与菜单。

## 导入

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

该组件是 barrel 的单个默认导出，所以一条导入路径同时覆盖组件本身与它 `items` prop 所接受的条目类型。

## 两种模式

`label` 是触发器的可访问名，在菜单模式下也是弹窗的标题。省略时回退到本库本地化的「Row actions」（`hikari::table.rowActions`），所以一个没有名字的烤肉串永远到不了页面上。

`size` 从 `HkIconButton` 的阶梯里选一档——`16 | 24 | 28 | 32 | 36 | 40`，默认 `28`，即行管理模式所标准化的名册档。字形跟着盒子走：到 `28` 为止是 14 单位，从 `32` 起是 16，所以大触发器不会是放在大圆环里的小烤肉串。`disabled` 让触发器变暗、吞掉按下并阻止它把菜单打开。

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

那个示例里的 `opened` 正是触发器模式的要点：`open` 的载荷是触发器自己的 `<button>` 元素，所以调用方可以把它交给一个管理窗口，作为窗口关闭时要归还焦点的元素。它永远不是 `null`——如果组件自己的 ref 还没落地，它会退回被点击的那个元素。

## 菜单模式

传入 `items`，同一颗按钮就变成菜单的锚点：触发器上出现 `aria-haspopup="menu"` 与 `aria-expanded`，按下会切换弹窗，被选中的行以完整的 `HkMenuItem` 发出 `select`（在弹窗自行关闭之后）。`HkMenuItem` 的每个字段都可用——`key`、`label`、`icon`、`danger`、`disabled`、`checked`、`badge`、嵌套的 `children`——因为弹窗就是真正的 `HkMenu`，而不是它的精简副本。

`placement` 决定桌面弹层的定位：默认 `bottom-end`，因为行坐在表格的尾部边缘，`bottom-start` 面板会挂到屏幕外。低于本库通行的 768px 断点时，同一个弹窗以共享面板表面的形式停靠为移动端底部抽屉，此时 `placement` 不再生效。

在同一个 `⋯` 上再按一次会关闭菜单。这是刻意的：本组件所替换的那些手搓的「烤肉串 + 菜单」组合在重复点击时切换，而弹窗内的锚点命中包含否则会吞掉这次按下。

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## 无障碍

- 触发器是来自 `HkIconButton` 的真正 `<button type="button">`，`aria-label` 取自 `label`（或本地化的「Row actions」），所以一个没有可见文字的 `⋯` 仍然有名字。屏幕上有好几行时，请给它一个逐行的标签（「Actions for api-prod-01」）：重复二十次的「Row actions」什么也没命名。
- 菜单模式下触发器带 `aria-haspopup="menu"` 与实时的 `aria-expanded`，所以打开状态会被播报，弹窗在打开之前就被标识。弹窗本身由 `label` 命名（移动端是抽屉的页头，桌面端是弹层的标签），它的行是可用 Tab 到达的普通按钮，而不是 `role="menu"` 结构——完整契约见 [Menu](./menu.md)。
- `disabled` 给触发器的 `<button>` 加上原生 `disabled` 属性（经由 `HkIconButton`），所以它被播报为不可用并跳过激活，而不是悄悄吞掉一次按下。当触发器应当保持可触达、只有部分条目不可用时，用菜单自己的逐条 `disabled`。
- 触发器阻止自己的点击传播，这使行级动作不会同时触发行级导航。它不阻止键盘事件：在自己 keydown 处理器上监听 Enter 的行仍然会看到那个键——请给这样的行加上 [ListRow](./list-row.md) 记录的target 检查。
- 字形是具名按钮内部的装饰；关于它什么都不播报，也没有任何状态挂在字形的形状上。

## 相关组件

- [ListRow](./list-row.md)——卡片列表的行，它自己的 `actions` 数组是这套能力的列表形状版本。
- [Table](./table.md)——`RowActions` 触发器惯常作为尾部单元格的容器。
- [Menu](./menu.md)——菜单模式所挂载的弹窗，及其条目、定位与键盘契约。
- [IconButton](./icon-button.md)——本组件所组合的按钮；当行控件不是 `⋯` 时直接用它。
- [CopyBadge](./copy-badge.md)——同样遵守「拦住这次按下」规则的另一个行内交互元素。
