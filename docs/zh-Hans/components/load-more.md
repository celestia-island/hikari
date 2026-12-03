---
title: LoadMore 加载更多
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore 加载更多

`HkLoadMore` 是动态加载列表统一的底部指示：一条带两侧横线的条带，中间只有一个控件，三种状态共用一个高度。`idle` 是一颗 ghost 的「Load more」按钮；`loading` 是同一颗按钮戴上它自己的旋转图标；`end` 则把它换成一句固定的弱化句子（不含计数），计数器留在它旁边。它之所以存在，是为了让巡览面板、表格与信息流不再各自发明自己的「还有更多」那行字，也让这个能力在用户手指下状态变化时不跳动。

- 这是**指示器**，不是加载器。它渲染一个控件并发出 `loadMore`；页面状态、请求与条目列表都是你的。
- 把这个指示器变成一整条无限列表尾巴的组件——页在途中时显示骨架行，滚动决定（而不是按钮）时显示一个隐形哨兵——是 [InfiniteTail](./infinite-tail.md)。那条尾在手动模式与 `end` 状态下组合的就是本组件，所以两页从两个侧面描述同一条条带。
- 等待的不是「同一列表的更多条」时——比如尚无任何行的首次加载——改用 [SkeletonList](./skeleton-list.md)；尾巴已经替你在这两者之间做了选择。
- 按钮旁的计数器读作 `shown / total`。没有权威总数时就把它省掉：一个分母靠猜的等宽计数器比没有计数器更糟。

## 导入

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `LoadMore(LoadMoreProps { … })`；在 `rsx!` 里元素形式是 `LoadMore { … }`，每个 prop 都可以省略。Vue 的 `loadMore` 事件在那里叫 `on_load_more`，而 `state` 字符串是 `LoadMoreState` 枚举——`Idle`（默认）、`Loading`、`End`。

## 三种状态

状态是一个 prop，而不是内部的：组件从不自行决定离开 `idle`。`idle` 渲染一颗带下雪佛龙字形的 ghost `sm` 尺寸按钮，并在按下时发出 `loadMore`。`loading` 渲染**同一颗**按钮戴上它内置的旋转图标——不会换入第二个旋转图标，能力就地变形，条带保持稳定高度。`end` 完全不渲染按钮，只渲染那条结束注释，而注释是一个 `role="status"` 区域，所以变化会被播报而不抢焦点。

`shown` 与 `total` 是已交付与完整条目数。两者必须同时在场计数器才渲染——只给一个会被忽略，而不是打印成 `3 / undefined`。在 `end` 状态下计数器仍在：镜像的结束句是固定字符串，所以 `19 / 19` 会并排渲染。Vue 则把总数折进句子（`[D]`——见最后一节）。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

镜像里的 Rust `Button` 在 `loading` 期间强制 `disabled`（即 Vue 的 `disabled || loading`），所以加载状态不可能被按两次：请求已在途中，再按一次只会要同一个窗口。

## 结束注释与计数器

结束注释的文字取决于调用方知道什么。计数大于零时是本地化的「All {n} items listed」句子；完全没有计数时降级为朴素的「All items listed」。`total` 缺席时 Vue 回退到 `shown`，所以只统计已交付数量的列表仍然得到一个数字——而它把 `0` 当作「没有计数」透传，因为「All 0 items listed」读起来像报错而不是完成。

计数器刻意不与结束注释成双：它只在 `idle` 与 `loading` 下渲染，那时它是进度（「3 / 19」），而且它是普通文本而不是第二个状态区域，所以它是在按钮名字之外被读到的，而不是替代按钮名字。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** Rust 镜像没有 `useI18n` 的回退链：`load_more_label` 读取同样的 `components.hk.loadMore.*` 键，也带着与 Vue 相同的英文回退，但它的结束注释没有 `{n}` 替换——镜像的 `end` 标签是固定的，所以 Rust 的 `end` 状态会把「已到末尾」那句话与它的计数器文本（`19 / 19`）分开播报，而不是把总数折进句子里。想要 Vue 那句话的 Rust 宿主可以用 `load_more_count_text` 构造它，并在自己的节点里渲染。

## 把它接到页面上

在手动模式下，按钮*就是*触发器：页面没有滚动哨兵，由用户显式索要下一个窗口。当列表很短、请求很贵，或周围的页面已有不能被劫持的滚动所有者时，这是正确的形状。

两种机制是彼此的替代，而不是分层——在列表下挂一个 `HkLoadMore`**或**一条自动尾巴，而不要两个都挂，否则一个滚到底部的页面会既触发哨兵又为同一个下一页显示按钮。这里一对标志就够了：下面的示例在全部到齐时读 `end`，在计时器冒充请求期间读 `loading`，其余情况读 `idle`——与 [InfiniteTail](./infinite-tail.md) 记录的推导相同，其中 `exhausted` 胜过 `busy`，且一个 busy 标志同时覆盖第一页与之后每一页。

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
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
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

Rust 示例携带同样两行已交付的行，条带读作 `2 / 5`；按钮的按下属于宿主，所以快照展示的是 Vue 示例起始的那个状态。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `loadMore` | — |

### Rust

**属性** — `LoadMore`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## 无障碍

- idle 与 loading 的控件是同一颗真正的 `<button>`，其 `aria-label` 跟随状态——「Load more」或「Loading…」——所以已经取代标签的旋转图标仍然被描述。加载期间按钮同时是 `disabled` 与 `aria-busy`，所以它不可能被按两次，且忙碌状态会被播报。
- 结束注释是一个 `role="status"` 元素：它出现时会被播报，且不移动焦点，对「列表已结束」来说再合适不过。其余时候它是普通的弱化文本——没有按钮，没有 Tab 停靠点。
- 条带两侧的两条规则线是 `aria-hidden`，所以条带的可访问内容只有控件与计数器。
- 计数器是普通文本（「3 / 19」）；屏幕阅读器在按钮之后读它。不要把唯一的数字放在那里——看不见条带的用户需要结束注释携带总数，而它确实如此。
- 组件在 idle 状态下不添加自己的实时区域，所以在 `loadMore` 之后追加行的页面应当在列表区域上播报到达（在拥有它的容器上加 `aria-busy`），而不是在这里。

## 相关组件

- [InfiniteTail](./infinite-tail.md)——在手动模式与结束状态下渲染本组件的无限列表尾巴。
- [SkeletonList](./skeleton-list.md)——尾巴在页于途中时绘制的占位行。
- [CardList](./card-list.md)——这些条带通常所在其下的列表表面。
- [Table](./table.md)——另一个常见的宿主：数据窗口化的表格把这条条带放在最后一行之下。
- [Spinner](./spinner.md)——裸的忙碌指示器，用于不是「更多行」的等待。
