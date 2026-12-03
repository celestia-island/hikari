---
title: AddTile 虚线添加块
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile 虚线添加块

`HkAddTile` 是邀请一个动作的虚线块——列表或面板的空状态、列表末尾的「再加一个」行、文件投放区。它是同一个元素的三种形态：居中的块（默认）、纤细的 `compact` 行，以及同时接受文件拖入的 `droppable` 投放区。

- 页面的主动作用 [Button](./button.md) 或 [HkFab](./fab.md)；添加块用于扩充屏幕上已有的内容。
- 要提供多个可添加项的菜单，用带菜单的按钮；添加块只承载一个动作。

## 导入

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

这个组件只在 Vue 库里提供，没有 Rust 镜像。

## 空状态

默认的添加块是一个居中的块——图标在上、文字在下——整块都是点击目标。`disabled` 把它整个关掉。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## 列表末尾

`compact` 把添加块变成纤细的、起始对齐的一行，读起来是列表的最后一个成员，而不是漂在它下面的一个按钮。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## 交互

`click` 由整块触发。这个示例每次按下都追加一行。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## 投放区

`droppable` 接受文件拖入：文件悬在块上时它显示拖入时的底色，带上至少一个文件的投放会以 `File[]` 和原生事件触发 `drop-files`。文件以外的东西被忽略，所以这个事件总是带着至少一个文件。这些文件意味着什么由宿主决定。注意处理器的名字：事件声明为 `drop-files`，所以 TSX 里它的 prop 是 `onDrop-files`。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## 无障碍

- 添加块是真正的 `<button type="button">`：可聚焦，响应 Enter 与空格；文字就是它的无障碍名称。
- 禁用的添加块既拒绝点击也拒绝拖入——它从不取消 `dragover`，所以浏览器不允许投放。
- `icon` 接收一个组件（lucide 风格）；`icon` 插槽可以用任何可渲染节点替换默认图标。

## 相关组件

- [Button](./button.md)——不依附于某个列表的动作。
- [HkFab](./fab.md)——页面级的「创建」动作。
