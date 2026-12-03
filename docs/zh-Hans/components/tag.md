---
title: Tag 标签
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag 标签

`HkTag` 是 Vue 一侧的芯片：给令牌、筛选或已选项用的紧凑、按色调编码的标签，可带一个前置字形，也可带一个关掉它的 × 关闭按钮。关闭按钮是库内标准图标按钮的 16px 档，于是芯片与其余 chrome 共用同一套按钮语法。当用户能看到——或能移除——附着在某物上的一个实体时用它。

- 仅 Vue：crate 根没有本页的镜像。有一个同名的 Rust 组件 `Tag`，那是另一套标记的旧件，文档在 [Tag（旧件）](./tag-legacy.md)，两者**互为非镜像**。
- 不能被移除的静态状态用 [Badge](./badge.md)。
- 把多个标签收集成一个数组值的字段是 [HkTagInput](./tag-input.md)：它在字段内部组合的正是这种芯片。

## 导入

```tsx
import { HkTag } from "@celestia-island/hikari";
```

Vue 名同时以 `HkTag` 和短别名 `HTag` 导出；示例统一用 `HkTag`。元素是 `<span>`，所以「标签同时还是按钮或链接」是宿主自己组合出来的，不是某个 prop。

## 色调

六种色调：`default`、`primary`、`success`、`warning`、`danger` 与 `info`。每一种都从主题调色板设定芯片的底色、文字色与边框色。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## 尺寸与前置字形

`size` 两档，`sm` 与 `md`（默认）。`#icon` 插槽在文字之前渲染进 `span.hk-tag-icon`，透明度略低，尺寸由你放进去的字形决定——芯片本身没有图标 prop。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## 可关闭

`closable` 追加关闭按钮，按下时发出 `close`，除此之外它自己什么都不做——芯片不会把自己从页面上移除，列表归宿主所有，由宿主删掉那一项。`closeLabel` 会成为该按钮的 `aria-label`；不设它时渲染与加入该 prop 之前的标记逐字节一致，这一点很重要，因为否则这个按钮就是无名按钮。

下面的示例自带列表，好让移除过程看得见：按下某个 × 就删掉那个标签，重新加载示例即可让标签回来。

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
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
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 无障碍

- 芯片是一个没有 role 的 `<span>`：不可聚焦，也不进入 Tab 顺序。唯一可达的是关闭按钮，它就是那个图标按钮，因此与其余 chrome 一样按标准方式获得焦点。
- 关闭按钮没有可见文字，所以它的名称必须来自 `closeLabel`。不设它时该按钮会被朗读成无名按钮，屏幕阅读器用户分不出「移除 release」和「移除 widgets」。
- 除了关闭按钮，不要往标签里塞其它交互内容：非交互芯片里嵌链接或按钮，读起来就是一枚莫名其妙的控件。
- 文字就是标签内容；色调从来不承载信息，所以请把含义写进文字。

## 相关组件

- [Tag（旧件）](./tag-legacy.md)——同名的 Rust 迁移期组件，与这个芯片不是镜像关系。
- [Badge](./badge.md)——没有关闭按钮的静态按色调编码标签。
- [HkTagInput](./tag-input.md)——把标签列表变成数组值的字段。
- [HkCornerBadge](./corner-badge.md)——锚定在别的元素角落上的标记。
