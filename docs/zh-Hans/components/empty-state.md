---
title: 空状态
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState 空状态

`HkEmptyState` 是「这里还什么都没有」的面板：一个字形、可选的标题、一行辅助文案和一个动作插槽，既可以是带边界的页面卡片，也可以是撑满宿主的区域。同一个组件还负责这个面板的加载变体。

- 列表在内容里添加下一项时，用 [HkAddTile](./add-tile.md)：一块虚线磁贴指明新东西会落在哪，而不是一个解释「没有」的大面板。
- 形状已经知道的区域，加载时用 [HkSkeleton](./skeleton.md) 更合适；空状态是给「加载回来什么都没有」用的。
- 占据整个界面的等待用 [HkLoadingVeil](./loading-veil.md)，而不是把空状态设成 `loading`。

## 导入

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## 标题、描述与动作

`title` 与 `description` 是两行文案；两者都可不传，传空字符串则不渲染，所以宿主可以原样透传自己没算过的值。动作插槽固定排在它们下方、独占一个盒子——一个 [Button](./button.md)、一个链接、一对按钮。Rust 镜像里插槽是 `action` 元素属性，盒子在插槽为空时也照样渲染，与 Vue 一致。`description` 里自带的换行会被保留为换行（面板文案标准把破折号并列写成换行），因此宿主可以直接传多行补充说明，不会被折叠成一行。

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## 适配与表面

`fit` 选择画框：`page`（默认）是给桌面阅读面的带边界居中卡片，`fill` 则撑满宿主容器——表格主体或标签面板要的就是后者。`overlay` 是第三种画框：以 `position: absolute; inset: 0` 覆盖最近的有定位祖先，页面根无需自备包装层就能把空状态置中——外壳保证每个子页面的空状态都以此落位居中。这一层对指针透明，底下的内容照常命中；卡片子树则被抬回 `pointer-events: auto`，动作插槽的按钮照样可点。行内留白沿用家族度量（24px 下限、56rem 列上限，手机 12px）。`boxed` 画出组件自己的表面——背景、边框、模糊——默认关闭，因为多数宿主本就自带表面；卡片里再套一个 boxed 空状态，读起来像是第二层嵌套的占位。 overlay 相对最近的定位祖先居中（`position: absolute; inset: 0` 的页面根，或有确定尺寸的 `relative` 容器），宽度规则与 page 变体一致（手机上为全宽减 12px 边距，桌面端用同一上限），因此 `boxed` + `overlay` 画出的是居中的卡片；若没有定位祖先，它会铺满视口——忘了给页面根定位的宿主会把提示画到页面外壳之上。

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## 图标与加载变体

图标插槽替换默认的 48px 包裹字形；Vue 一侧插槽里是图标组件或任意可渲染节点，Rust 一侧是 `icon` 元素属性。给 `loading` 后面板整个丢掉字形、文案与动作，只显示居中的指示器，自身变成一块忙碌的 `status` 区域——宿主重取同一份列表时正是这个形状。

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## 无障碍

- 加载变体是一块 `status` 区域，带 `aria-busy="true"` 和一行仅屏读可见的文字（"Loading"），因为没有文字的实时区域在指示器出现时什么都不会播报。
- 其余变体就是普通内容：标题是段落而不是标题元素，所以如果面板需要进入页面的大纲，就在周边页面里给它一个真正的标题。
- 动作插槽是普通的可聚焦内容；里面只放一个主动作，让面板读作单一的下一步。
- 默认字形是装饰性的、不带标签——需要解释「为什么空」时，把话说在 `title` / `description` 里，不要指望图标。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**属性** — `EmptyState`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## 相关组件

- [HkSkeleton](./skeleton.md)——仍在加载的区域的占位形状。
- [HkSpinner](./spinner.md)——加载变体所基于的忙碌指示。
- [HkAddTile](./add-tile.md)——列表内容区的「添加」入口。
- [HkLoadingVeil](./loading-veil.md)——整屏等待用的阻塞遮罩。
- [Button](./button.md)——动作插槽的常见占用者。
- [HkAlert](./alert.md)——表达某种状况、而不是「没有」的消息条。
