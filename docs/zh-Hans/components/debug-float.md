---
title: DebugFloat 调试浮窗
icon: wrench
component:
  layer: layer3
  order: 470
  vue: HkDebugFloat
---

# DebugFloat 调试浮窗

`HkDebugFloat` 是调试读数（FPS、tick 计数、缓存统计）在上游、与面板无关的家——否则这些读数会漏进产品外壳里。它是一个视口固定的窗口，宿主挂载**一次**，经默认插槽喂任意内容，并直接传送到 `<body>`。

这个传送目标是刻意的：窗口去 `document.body`，**而不是**进 `#hk-overlay-root`。调试浮层不是功能性弹层——它不得加入 popup manager 的分带、滚动锁与围栏式层叠空间——所以它画在 `--hk-z-debug-float`（默认 80000）上，高过每一级内容外壳、又严格低于 90000 的浮层根。用户打开的每一个模态、提示条与提示泡泡都仍然压过它。

- **DebugFloat 仅限 Vue。** 没有 Rust 孪生：`packages/components/src` 不带 `DebugFloat` 的 `#[component]`，prelude 里也没有 `DebugFloatProps`。想要调试 HUD 的 wasip2 宿主自己搭一个固定面板——这个组件的全部意义在于指针与视口行为（拖拽、悬停让位、点击穿透），那是服务端快照表达不了的。
- 一个**功能性**弹层，应当带角色、面包屑与滚动锁的，是 `Popover` / `Modal`；那些属于 `#hk-overlay-root`。
- 停靠在页面或画布上、属于产品外壳的条是 `DockBar`；调试读数必须能够完全消失。
- 长篇日志归 [LogWindow](./log-window.md)；这个窗口是给为数不多的几个实时数字的。

## 导入

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

barrel 以 `HkDebugFloat` 导出这个组件，外加它消费的三个类型：`HkDebugFloatCorner`（锚定角）、`HkDebugFloatSection`（`{ key, label }`）与 `HkDebugFloatPersisted`（localStorage 记录）。本页没有 `rust` 行，因为 Rust 一侧没有东西可导入。

## 外壳、角与宽度

`chrome` 选定窗口的皮肤。`"header"`（默认）是经典标题栏：一个拖拽手柄配一个标题 span，并且除非 `closable={false}`，还有一个关闭 ×。`"none"` 是裸 HUD——完全没有标题栏，整个体就是拖拽手柄，而关闭控件与各个分区 chip 移进钉在窗口角落的一块悬停才显的浮层里。

`position` 把窗口锚到视口的一个角（默认 `bottom-right`），`offset` 是留白 px 数，而 `width` 要么是 px 数（默认 280），要么是字符串 `"auto"`——后者用 `max-content` 把窗口调到内容尺寸，并带一道视口守卫，好让长等宽行（GPU 适配器字符串、完整百分位列表）绝不被座位裁掉。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

窗口传送到 `<body>`，所以预览里它钉在*预览框*视口的角上、而不是内联在卡片里——这是组件按设计工作，不是布局坏了。把它关掉它就消失，如果设了 `persistKey`，它的持久记录也一并消失。

## 悬停让位、拖拽与点击穿透锁

悬停在窗口上会把它淡到 `hoverOpacity`（默认 0.45，一次约 150ms 的纯透明度过渡），好让它下面的页面保持可读；移开则恢复完全不透明。拖拽期间它保持不透明——抓到一半变淡会藏起手里握着的东西。淡出发生在内层 `[data-el="fade"]` 卡片上、而不是根上，所以那棵子树之外的悬停外壳在内容变暗时仍然可读。

拖拽是指针捕获的，并被夹到视口内（`clampDebugFloatPosition`），按在 `button`、`a`、`input`、`select` 或 `textarea` 上从不开始拖拽。抓取到的位置持久化进窗口自己的 style，并完全压过角落锚点。

`interactive={false}` 是点击穿透锁：窗口暂停**它自己的**全部指针可供性——悬停让位、拖拽、关闭、浮层显现——并画出 `pointer-events: none`，于是指针落到它所度量的页面上。宿主标了 `data-hk-debug-float-pointer` 的子树保持 `pointer-events: auto`，这就是在一个锁定的 HUD 里恰好有一个解锁控件仍然生效的方式。

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

上面那个无标题 HUD 展示了这套锁的两个半边：窗口本身就是一个裸的体（没有标题栏，哪儿都能拖），而唯一一个标了 `data-hk-debug-float-pointer` 的 `<button>` 就是那个在宿主之后从自己的状态把 `interactive` 翻成 false 时依然可点的控件。`width="auto"` 把座位调成最长那一行的尺寸。

## 分区、持久化与关闭

传入 `sections`（`{ key, label }[]`）会把体从默认插槽切换成每个分区一个同名插槽，并给每个分区在悬停外壳里配一个带 `aria-pressed` 的开关 chip。插槽缺席的分区什么都不渲染——连空外层都没有——所以 chip 列表与已渲染列表可能不同。可见性可以通过 `visibleSections`（**可见**键的列表）加 `update:visibleSections` 控制；非受控时，内部状态以**隐藏**键的形式追踪，切换时会按分区顺序重写它，好让持久化保持确定。

带 `persistKey` 时，打开状态、拖拽后的位置与隐藏的分区都在 `localStorage` 里以 `hk-debug-float:<persistKey>` 往返，并在重挂载时恢复。持久记录刻意存的是隐藏键，这样之后加进 `sections` 的分区默认可见。`open` 可以 `v-model:open`；用了 `defaultOpen` 时持久值胜出。

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

这里的 `visibleSections` 是受控的、初始为 `["perf"]`，所以只有 Perf chip 处于按下态、只有它的插槽在画；按 "Cache" 发出的是推导出的下一个列表，而不是改这个 prop。去掉 `v-model`，同样的开关会改为持久到 `hk-debug-float:docs-example` 下。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## 无障碍

- 窗口是由 `aria-label` 命名的 `role="group"`，`aria-label` 取 `title` prop 或本地化的 "DEBUG" 回落。守卫在 `aria-label` 上、而不在角色上：空的 `title` 仍然会在元素上留下 `role="group"`，于是窗口变成一个**无名分组**。分组不是地标、也不增加 Tab 停靠点，所以实际代价很小——但无论如何请传一个标题；"DEBUG" 是个不错的默认值，而空名字永远更差。
- 分区 chip 是真正的 `<button type="button">` 元素，带 `aria-pressed={on}`；按下状态*不*会同时写进文字里，所以辅助技术播报「Perf，切换按钮，已按下」，宿主不需要在标签里重复这个状态。
- 关闭控件是一个 `HIconButton`，它唯一的名字来自 i18n 键 `hikari::alert.close`（"Close"）的 `aria-label`，字形是 `aria-hidden`。有标题与无标题的关闭共用这个名字，所以两个关闭绝不同时出现、也绝不冲突。
- 悬停外壳——分区 chip 与无标题形态的关闭——在悬停、拖拽中，以及**键盘焦点进入（focus-within）**时显现。最后这一种正是让无标题 HUD 不需要指针也能到达的机制：Tab 进窗口，浮层就浮上来，里面的控件随之可见、可聚焦。
- 卡片本身不是滚动区域、不是地标、也不是活动区域。一个会变的数字（比如 tick 计数）只有宿主主动标记才会被播报；组件任何地方都不加 `aria-live`。
- 拖拽仅限指针。窗口不提供键盘移动或缩放，而持久化的位置意味着键盘用户从最后一次指针拖拽停下的地方开始——把一个调试 HUD 当作一等表面发布出去的宿主，还应当在体里提供一个重置或「吸附到角落」控件。
- `interactive={false}` 时整个窗口离开指针的触及范围，但不离开键盘的：标了 `data-hk-debug-float-pointer` 的子树仍然可 Tab。那正是预期的解锁路径，也是那把锁的标记应当放在一个真正的控件上、而不是外层包裹上的原因。

## 相关组件

- [LogWindow](./log-window.md)——带标签页的日志查看器，用于调试数据从几个实时数字长成不断追加的行的时候。
