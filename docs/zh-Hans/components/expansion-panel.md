---
title: 展开面板
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel 展开面板

`HkExpansionPanel` 是一个可折叠的分区：一整行满宽的头部——标题、可选副标题、可选尾部动作、插入符——作为一个带 `aria-expanded` 的按钮，下面是一个用 `grid-template-rows: 0fr → 1fr` 技法动画展开的正文。正因为用了这个技法，正文装什么都无需测量：它在任何内容高度下都能平滑收起，动画过程中从不被裁切，也绝不会像猜出来的 `max-height` 那样在半途卡死。

- 当用户要在一个本来就很长的列里按需展开一组设置或详情时用它。带卡片正文的带标题分区是 `HkSectionCard`；交换窗格的标签条是 `HkAdaptiveTabs`。
- 动作插槽是「编辑这一组」该待的地方：它渲染在头部尾部、插入符之前，并吞掉自己的点击，所以一个内联动作永远不会翻转面板。
- 面板关闭时正文仍然挂载——样式表把它收成零高度的网格轨道，并让它退出命中测试与焦点——所以下面的快照把关闭状态显示成一个真面板，而不是空壳。

## 导入

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `ExpansionPanel(ExpansionPanelProps { … })`，该结构体在 prelude 里。每个字段都有默认值，所以在 `rsx!` 里每个 prop 都可以省略。到 Vue 的映射是直白的，只有三处改名：`modelValue` 是 `open`，`#title` / `#subtitle` 插槽是 `title_slot` / `subtitle_slot`（`Some(rsx! { … })`），`#action` 插槽是 `action`，默认插槽是 `children`。

镜像**只支持受控**——`open` 加 `on_open_change`——因为 Rust 框架没有逐实例的组件状态，所以 Vue 里那个非受控的 `defaultOpen` 种子在那里没有对应物。Vue 形态的两个事件 emit（先 `update:modelValue`，再 `toggle`）合并成单个 `on_open_change` 回调，它带着面板*将会*取的值（`!open`）触发，而不是它当前持有的值。折叠本身是**原生**的（W289）：Rust 形态渲染 `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>`，标题落在 `<summary class="hk-expansion-panel-header">` 上，所以静态 `render_to_html()` 内嵌——文档页也在内——无需运行时即可折叠，含键盘。`summary` 自带的 `onclick` 与原生折叠并存、从不阻止它：运行时宿主仍收到 `on_open_change(!open)` 并重渲染它的受控帧（顺带重新同步 `open` / `data-open` / `aria-expanded`），而静态内嵌丢掉处理器、让浏览器去折。

## 头部：标题、副标题与动作

`title` 是纯字符串，i18n 由调用方自行解析；`subtitle` 是它下面可选的一行（一个计数、一个状态、一个单位——"9 colors"）。两者都有插槽覆盖（Vue 里是 `#title` / `#subtitle`，Rust 里是 `title_slot` / `subtitle_slot`），插槽胜过 prop。

`#action` 插槽位于文字与插入符之间。它的包装层阻止点击冒泡，所以放在那里的按钮按下时不会折叠面板——Vue 里是在包装层自己的 `onClick` 上 `stopPropagation`，Rust 里是在包装层的 `onclick` 里做同样的调用。插入符是 `aria-hidden`，面板打开时旋转 180°；旋转只是视觉的，因为头部上的 `aria-expanded` 已经承载了状态。

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

Rust 快照止于关闭状态：头部渲染出来，插入符停在静止的旋转角，正文在 DOM 里处于零高度轨道。快照从不执行*处理器*——但因为折叠是原生 `<details>`，在浏览器里按下 summary 确实会打开它（正文经样式表的 `details[open]` 规则走同一条 `0fr → 1fr` 轨道）。打开状态仍作为单独的示例渲染（下一节），好让静态读者看到两帧。

## 受控打开：两种状态

在 Vue 里，打开状态有两个来源。传 `modelValue`，面板就监听它：每次值变化都会把它拷进面板自己的内部展开标志，头部渲染的正是这个标志。省略 `modelValue`，面板就转为非受控——`defaultOpen` 给内部展开标志灌一次初值，之后由头部翻转它。

按下做什么在两种模式下相同，且有一步值得了解：头部先翻转*内部*标志，然后带着新值发出 `update:modelValue` 与 `toggle`。绑定 `v-model`（或这里的两个 prop）的宿主，会随着绑定写回 `modelValue` 而让标志重新一致；只听事件却从不写 `modelValue` 的宿主，仍然会得到一个看得见地打开的面板，因为组件内部没有任何东西阻止内部展开标志移动。传*常量* `modelValue`（从不写回）的宿主，会得到一个内部展开标志在动、prop 却永不变化的面板：watcher 只在值变化时运行，所以可见状态会与你以为自己掌控的那个 prop 越走越远。一旦面板必须跟随宿主，就绑定值，而不是字面量。

在 Rust 里只有一个来源——`open`——完全没有内部展开标志。忽略 `on_open_change` 的宿主会得到一个永不动弹的面板，这也正是镜像对「状态住在宿主里」这件事诚实的表示。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Vue 那段刻意展示三种形态，Rust 那段刻意不展示：`defaultOpen` 与「面板拥有这个标志」是镜像没有的状态，所以第二个 Rust 面板用另一个标题重复了受控打开的形状，而不是假装自己是一个非受控面板。

## 正文内边距，以及它为什么不在裁切层上

正文的缩进住在一个内层包装（`hk-expansion-panel-content-inner`）上，而不是在被网格轨道裁切的那个元素上。这不是为了好看：带内边距的网格项无法收拢到零，所以它的纵向内边距会在 `0fr` 轨道下残留成每个关闭面板头部下方的一条带——也就是这个结构修掉的那种「收起的卡片下面奇怪的空白」。内联内边距与头部的一致（12px），所以正文文字与标题对齐，而裁切层本身始终保持无内边距。

关闭的正文还会在收起动画结束时翻成 `visibility: hidden`，这正是让收起的面板不再把焦点停靠点与指针命中泄漏进没人看得见的内容里的原因。在 `prefers-reduced-motion: reduce` 下，插入符、正文与内容完全去掉各自的过渡，所以面板是瞬时开关而不是动画。

`disabled` 把整个面板变暗到 55%，写 `data-disabled`，并把 `aria-disabled` 和原生 `disabled` 放到头部上——正文保持它当时的状态，而按下在能发出任何东西之前就被忽略。

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**属性** — `ExpansionPanel`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 整行头部是一个 `<button type="button">`，所以标题、副标题和任何动作插槽都作为一个整体被按下：在行上按 Enter 或空格会翻转面板，而行的可访问名就是它的文字内容——标题在前，副标题在后。
- `aria-expanded` 在头部上，两种形态里都跟随状态（`"true"` / `"false"`）；插入符是 `aria-hidden`，所以旋转是装饰，状态只被播报一次，来自那个属性。Rust 里头部是原生 `<summary>`，所以浏览器*还*会从 `<details>` 元素自身的语义播报打开状态；静态内嵌在用户折叠时不会重新同步 `aria-expanded` 属性（原生 disclosure 的播报才是权威的），而运行时宿主会重渲染并重新同步它。
- 关闭时正文仍留在 DOM 里，只被 CSS 隐藏（`grid-template-rows: 0fr` 与 `visibility: hidden`，作用在裁切层和一个内层包装上）。它不是 `display: none`，也没有被移除，所以内容可能落在「被跳过」与「被播报」之间的任何位置，取决于阅读模式怎么遍历隐藏但仍存在的盒子。请把关闭的面板视为视觉隐藏，而不是不存在：不要指望折叠能把正文挡在无障碍树之外。
- `disabled` 在头部按钮上同时写 `aria-disabled="true"` 和原生 `disabled`，后者还会把头部移出 Tab 顺序——禁用面板是不可到达的，而不是用户能去尝试触发的一个错误。Rust 里 `<summary>` 没有 `disabled` 属性：镜像写 `aria-disabled="true"`、在包装层写 `data-disabled`、用 `tabindex="-1"` 把头部移出 Tab 顺序（无法聚焦的 summary 就无法用 Enter / Space 折叠——只靠 `pointer-events: none` 从来拦不住键盘），样式表同时也挡掉指针按下。
- 动作插槽的包装层阻止点击冒泡，但不加任何角色：它里面的交互控件必须自己是真正的按钮（如同 `HkButton`），否则它对辅助技术来说无名，也无法用键盘到达。
- Rust 镜像发出同样的绘制标记——包装层上的 `data-open` / `data-disabled`，头部上的 `aria-expanded` 与禁用属性——因为两者渲染同一份样式表；区别在于标志来自宿主，以及元素是原生 `<details>/<summary>` 而不是 `<div>/<button>`。

## 相关组件

- [MenuSection](./menu-section.md)——带标题的一组行，用于菜单内部分组而不是把正文折开。
- [MenuActionItem](./menu-action-item.md)——面板正文里常常包含的那些菜单行。
- [AdaptiveTabs](./adaptive-tabs.md)——用交换窗格、而不是堆叠可折叠面板的标签条。
- `HkSectionCard`——带着卡片正文的带标题分区，用于没有任何折叠的时候。
- `HkTabs`——`HkAdaptiveTabs` 在窄视口上收拢成的标签条。
