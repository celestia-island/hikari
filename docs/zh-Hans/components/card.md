---
title: Card 卡片
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card 卡片

`HkCard` 是标准表面：一块带边框、背衬模糊的面板，把相关内容归拢在可选的标题区与可选的底栏之下。它持有本库的容器内边距令牌；开启 `scrollable` 后，卡片正文成为卡片唯一的滚动区域，宿主不必再自己套一层滚动。

- 标注一行的短状态或计数用 [Badge](./badge.md)，不用卡片。
- 邀请放入第一项的虚线空位，是一块「添加」磁贴而不是卡片。
- 卡片只负责呈现；要不要让整块表面可点，是宿主的决定，见本页的交互说明。

## 导入

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust 一侧是普通函数 `Card(CardProps { … })`。在 `rsx!` 里每个 prop 都可以省略，省略即取默认值，组件的子节点填入正文插槽。

## 标题区、正文与底栏

`title` 在标题区里渲染 `h3.hk-card-title`；`#header` 插槽整体替换标题区内容，并且优先于 `title`。默认插槽是正文。`#footer` 插槽只在给出时才渲染，并由自己的上边框与正文分隔。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## 内边距

正文的内边距读取共用的 `--hk-pad` 令牌，默认仍是卡片历史上的 16px。`padding` prop 把一个具名档位映射到该令牌——`none`、`xs`、`sm`、`md`、`lg`——而 `padded={false}` 直接去掉内边距（`hk-card-body-unpadded` 类）。`padded` 为 false 时显式给出的 `padding` 仍然生效，因为无内边距规则读的是同一个令牌，只是以 `0` 作回退值。

Rust 一侧用同一套刻度，类型是 `Option<HkPad>`；`None` 保留历史外观，与 Vue 未设该 prop 时一致。`HkPad` 在 crate 的 `utils` 模块里、不在 prelude 里，所以示例把它写成完整的 `hikari_components::utils::HkPad`。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## 可滚动正文与悬停

开启 `scrollable` 后卡片变成纵向布局：标题区与底栏保持自然高度，正文填满剩余空间并滚动，内容内边距移到滚动区域内部，于是滚动条紧贴卡片边缘。卡片需要一个来自上下文的尺寸——栅格拉伸、max-height 或 flex 父级——否则就没有可滚动的东西。Rust 一侧这个盒子必须是外层容器：`CardProps` 没有声明 `style` 字段，卡片自己不渲染任何高度，所以示例把高度交给外层 `div`。

`hoverable` 加上指针光标与边框强调：边框先变亮，按下时再转淡；可聚焦时卡片会显示清晰的焦点环。这里不涉及任何 transform，所以悬停不会挤动相邻元素。

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## 交互

卡片在表面任意位置被按下时发出 `click`，这正是把悬停卡片做成整块可点目标的方式。该处理器并不涉及可聚焦性，而组件也没有 `tabindex` prop——属性确实会透传到根 `<div>`，但 Vue 的 JSX 类型只接受组件声明过的 prop，所以要让卡片进入 Tab 顺序，可移植的做法是在外面套一层可聚焦的包装元素。`hoverable` 的样式是这份契约的视觉部分。

Rust 一侧通过 `onclick` 报告同一次按下。快照从不执行事件处理器，所以下面只有 Vue 示例可交互。

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**属性** — `Card`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## 无障碍

- 卡片是普通 `<div>`：没有 landmark 角色，也没有可访问名。`title` 是真正的 `h3`，因此会进入标题大纲——请让它相对页面自身的标题层级合理，若卡片的标题不应成为标题，就用 `#header` 插槽。
- `hoverable` 的卡片看起来可点，所以也必须能用键盘操作。卡片没有声明 `tabindex` prop，所以可移植的形状是：在卡片外再包一层可聚焦包装（`role="button"` 加 `tabindex="0"`，并处理 Enter / Space），或者在卡片里放一个负责真实动作的按钮。卡片自身可聚焦时组件会给焦点环，但不提供按键处理。
- 可滚动正文就是滚动容器；只有可聚焦时键盘用户才够得着它，因此当内容必须不用指针也能滚动时，请给它 `tabindex="0"`。

## 相关组件

- [Badge](./badge.md)——通常放在卡片标题区里的按色调编码的小标签。
- [Tag](./tag.md)——可移除的芯片，用于卡片内的筛选与已选项。
- [HkAvatar](./avatar.md)——卡片归属人那一行的身份标签。
