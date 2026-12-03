---
title: InfiniteTail 无限列表尾
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail 无限列表尾

`HkInfiniteTail` 是无限列表脚手架里 DOM 的那一半：把它直接挂在列表表体之后（放在你页面已有的那个滚动视口之内——它自己从不创建视口），列表就有一个底部，它会说「下一个窗口正在路上」、「还有更多，滚动去取」或「就这些了」。它按状态与模式渲染四种能力之一：骨架占位行、页面可观察的隐形哨兵、显式的加载更多按钮，或带计数的结束注释。

- 本组件只是尾巴。页面状态机——哪个页在途中、遍历是否耗尽、失败如何重试——是你的。组件的契约是：你用下面记录的确切规则从自己的标志推导出 `state`。
- 它在手动模式与结束状态下委托的那条条带是 [LoadMore](./load-more.md)：按钮、旋转图标的变形、`shown / total` 计数器与结束句都属于那个组件。本页描述围绕它的状态机；那一页描述它内部的装饰。
- 占位行是 [SkeletonList](./skeleton-list.md)，由 [Skeleton](./skeleton.md) 原子构成。让 `skeletonItemHeight` 与真实的行高一致，否则真实行落地时列表会跳动。
- 当数据是窗口化而不是追加的——一种保持固定滚动长度、不断换入换出行的虚拟列表——条目包装器是 [WindowedItem](./windowed-item.md)，而且根本没有尾巴：决定画什么的是滚动位置，不是一次取数。
- **快照是一帧静止画面。** 两种形态都只渲染四个分支之一，别无他物；哨兵的观察器、自动填充的复查以及 `loadMore` 的发出都是静态渲染不会执行的运行时行为。详见下面关于这一点的那一节。

## 导入

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `InfiniteTail(InfiniteTailProps { … })`；在 `rsx!` 里元素形式是 `InfiniteTail { … }`，每个 prop 都可以省略。Vue 的 `state` 字符串在那里是 `InfiniteTailState` 枚举——`Idle`（默认）、`Loading`、`End`——Vue 的 `loadMore` 事件是 `on_load_more`。请用 `infinite_tail_state(exhausted, loading, loading_more)` 构造状态，而不是手工拼：那个函数就是被记录下来的推导，逐字移植。

## 推导状态

严格按这个顺序绑定：

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` 胜过任何在途标志。`loading` 是第一页，`loadingMore` 是之后每一页；两者都必须落到 `loading`，因为上报 `idle` 的第一页会在空列表上方渲染一个哨兵，而短的首页永远自动填不满。镜像以 `infinite_tail_state` 导出同一条规则，所以自己组合页面状态机的宿主不会偏离尾巴的分支。

镜像还把「状态到能力」的矩阵导出为 `infinite_tail_affordance(state, auto)`——与 Vue 渲染函数所取的同样四个分支——外加 `infinite_tail_should_load(state, in_view)`，即 Vue 的 `maybeLoad` 守卫。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

这四张卡片就是整个矩阵。第一张是自动 + 加载：占位行，没有控件，没有文字。第二张是手动 + 加载：加载更多按钮已经戴上旋转图标，所以能力在请求途中不会消失。第三张是手动 + idle：那颗按钮。第四张是结束注释，两种模式下都一样。

## 自动模式：哨兵、它的前瞻与它的复查

在 `auto`（默认）且 `idle` 时，尾巴渲染一个不可见、`aria-hidden` 的哨兵——一条 1px 的布局细条，矩形稳定——并由一个 `IntersectionObserver` 在浏览器视口内观察它，而不是在任何特定滚动元素内。这正是它能在嵌套滚动器下工作、却不必知道哪个祖先在滚动的原因。

`lookahead` 以像素设定哨兵进入视口之前的路程：观察器的 `rootMargin` 变成 `lookahead px 0px lookahead px 0px`，所以该区域向视口的**上**方**和**下方延伸——快速向上甩回该区域也算数。默认 480，约半屏。运行时改动它会以新的边距重新观察。

只靠相交会漏掉一种情况：一个页在尾巴仍在屏幕上时就到达了——没有几何变化，观察器不会重新触发。所以每一次**进入** `idle` 的转换都会在下一个动画帧复查哨兵的矩形，并持续询问，直到尾巴真的离开视口。这就是短首屏的自动填充契约，也是空列表上一条全新的尾巴无需用户滚动就能自我填满的原因。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` 是诊断挂钩，不是可访问名：它作为 `data-label` 打在哨兵上，供测试与 DOM 检查使用，而哨兵保持 `aria-hidden`，因为它是一块不可见的几何。镜像还加了第二个这类属性 `data-lookahead`，好让宿主或 DOM 测试读到它本该据以观察的阈值——**[D]** 这个属性在 Vue 没有对应物。

## 手动模式、结束注释与发出的 `loadMore`

`auto={false}` 完全去掉哨兵，改为渲染显式按钮——能力*就是*控件，滚动时什么也不触发。结束注释在两种模式下都渲染。

在 Vue 里 `loadMore` 从两处发出：观察器与复查调用同一个守卫，手动按钮也调用它。守卫是严格的——尾巴必须是 `idle`，且在几何路径上必须在视野内——这给你一个记录在案的非特性：**失败的页之后没有自动重试。** 失败的页会让状态机的遍历终止；哨兵重新进入视野时尾巴仍会发出 `loadMore`，而每次发出都是空操作，直到宿主调用自己的重载动词，已交付的行则留在屏幕上，下面挂着页面画的任何过期横幅。从尾巴自动重试会在固定几何上无退避地重新触发，每次往返一个请求，从而锁死一份共享的速率预算——所以它被设计拒绝，而不是留作意外。

在 Rust 镜像里观察器与复查并不存在（见下），所以 `on_load_more` 只从手动按钮的点击发出，与 [LoadMore](./load-more.md) 自己的事件完全一致。

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## 静止的那一帧，以及镜像留给宿主的东西

渲染出来的示例是状态机的一帧，而本组件的全部工作就是换帧。在上面的快照里，自动尾巴要么显示三行占位行，要么显示一条 1px 细条；没有东西观察任何东西，没有东西复查，也没有 `loadMore` 离开页面——浏览器行为只有组件被挂载进真实文档时才会到来。

Rust 镜像同样无法挂载进那个文档，理由更强：vdom 没有 DOM 生命周期钩子。所以既没有 `IntersectionObserver`，也没有动画帧复查和测量。镜像改为导出宿主运行自己的观察器并得到同样裁决所需的纯谓词：

- `infinite_tail_root_margin(lookahead)`——`rootMargin` 字符串，带同样的上下路程。
- `infinite_tail_sentinel_in_view(…)`——复查背后的矩形运算，含零面积提前返回。
- `infinite_tail_should_load(state, in_view)`——那个守卫，即「不自动重试」规则写成代码。
- `infinite_tail_lookahead_px(lookahead)`——归一化：负数或非有限的路程读作 `0`，而不是把区域翻转过来。

字符串没有重复：镜像的结束注释与按钮标签来自同一 `components.hk.loadMore.*` i18n 家族下的 `LoadMore` 镜像，所以尾巴不添加自己的 key。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `loadMore` | — |

### Rust

**属性** — `InfiniteTail`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## 无障碍

- 骨架尾巴是一个 `role="status"` 区域，带 `aria-live="polite"`，包着一个 `aria-hidden` 的列表，所以屏幕阅读器会被告知列表还在填充，而不必走过一列空的占位行。如果消息需要比「有东西在加载」更具体，请在页面上给该区域自己的忙碌文案（在列表容器上设 `aria-busy`）。
- 哨兵是 `aria-hidden` 且对指针惰性的：它没有名字、没有角色、没有停靠点。它的 `data-label` 供测试与 DOM 检查使用，从不会被播报——不要用它向用户传达任何东西。
- 结束注释与手动按钮是 [LoadMore](./load-more.md) 的可访问元素：前者是一句 `role="status"` 的话，后者是一颗具名且带 `aria-busy` 的按钮。尾巴改变的是它们之中哪个存在，两者出现时都会被播报。
- 从骨架行切到结束注释是替换实时区域的内容而不是追加，所以播报的是「已耗尽」，而不是列表的第二份拷贝。
- 自动模式下尾巴里没有 Tab 停靠点，所以通往更多行的键盘路径就是页面自己的滚动；手动模式下按钮是唯一的停靠点，这正是两种模式之间刻意的取舍。

## 相关组件

- [LoadMore](./load-more.md)——这条尾巴在手动模式与结束状态下所委托的条带，带它的计数器与结束句。
- [SkeletonList](./skeleton-list.md)——自动尾巴在页于途中时绘制的占位行。
- [CardList](./card-list.md)——尾巴所挂在其后的列表表面，以及空状态的拥有者。
- [WindowedItem](./windowed-item.md)——另一种长列表策略：为每个条目预留高度并换入换出内容，没有尾巴。
- [Table](./table.md)——当窗口化的数据是列而不是行时的表格宿主。
