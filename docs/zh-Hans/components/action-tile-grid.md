---
title: 动作磁贴网格
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` 是动作磁贴网格：可按下的按钮，图标在上、标签在下，并带可选描述，用于“切换横屏”“显示所有窗口”“显示桌面”等一次性远程动作。它不持有选中状态——每次按下都会发出 `action(item)`，由宿主执行具体动作。

- 用于远程表面上的一组一次性命令，以固定或自适应的 CSS 网格排列。
- 它不是选择网格：没有磁贴会保持选中，也不绘制勾选格。要从一组值中挑选请使用 `HkSelectionGrid`；添加或拖放项目请用 [AddTile](./add-tile.md)。
- 该组件**仅 Vue 版**——没有 Rust 镜像。

## 导入

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` 接收 `items`（必填）、`label`（必填）、`columns`（`2`、`3` 或 `4`，默认 `2`）、`minItemWidth` 和 `dense`（默认 `false`），并发出 `action(item)`。

## 实际示例

每个磁贴在按下时上报自己的项；宿主决定它意味着方向锁定、节点动作还是其他任何事。

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

禁用的 **Lock screen** 磁贴可见但不可按下，而 danger 色调的 **Show desktop** 磁贴仍像其他磁贴一样发出事件。

## 布局与行为

每个磁贴都是全宽的 `button.hk-action-tile`，图标在标签上方，可选描述在下方。`columns` 设置 `2`、`3` 或 `4` 个等宽轨道的固定 CSS 网格；设置 `minItemWidth` 会切换到自适应轨道，每条轨道至少这么宽（上限为容器宽度），并优先于 `columns`。`dense` 收紧内边距与间距。在 640px 以下，固定的 3 列与 4 列网格折叠为两列；在 420px 以下，每个固定网格都折叠为单列。

项的 `disabled` 透传到原生按钮属性并抑制 `action`。`tone: "danger"` 用现有 danger token 绘制磁贴，不新增颜色；`icon` 字段接受组件或 Vue VNode，并以 `aria-hidden` 渲染。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## 无障碍

- 根节点是 `role="group"`，由必填的 `label` 命名；该字符串由宿主本地化。
- 每个磁贴都是原生 `<button type="button">`，其无障碍名称为标签，因此焦点、Tab 顺序和 Enter/空格激活都来自平台。
- 图标包装是 `aria-hidden`，因此辅助技术只读一次标签，不会重复读出图标名。
- 网格不暴露 `aria-pressed` 或选中状态：这些是动作而非开关。禁用磁贴使用原生 `disabled` 属性且不发出 `action`。

## 相关组件

- [ShortcutBar](./shortcut-bar.md) — 远程键盘上方的快捷键 chip 条。
- [AddTile](./add-tile.md) — 用于增长列表的虚线添加/拖放磁贴。
- [SectionCard](./section-card.md) — 通常用来包住一排动作磁贴的卡片容器。
