---
title: ModelCard 模型卡片
icon: bot
component:
  layer: layer3
  order: 330
  vue: HkModelCard
---

# ModelCard 模型卡片

`HkModelCard` 是按能力层级分组的模型网格里用的高密度模型卡片。它是一个呈现外壳，共四条泳道：打头的身份泳道（`title` 插槽）、可选的动作泳道（`actions`）、可选的说明文字（`caption`，通常标明一张合并卡片来自哪个提供方）与可选的页脚（`footer`，用量与能力提示）。能力层级以一条内嵌的起始侧色条随卡片携带，共三种颜色；这是卡片唯一会去解释的东西。

- 当一组模型以网格展示、每个条目又自带控件时用它——服务开关是最典型的那个。卡片保持让路：它管外框、色标与悬停，不管内容。
- `disabled` 会压暗卡片并去掉色标，却**刻意让其中的控件保持可操作**，因为卡片里的服务开关恰恰就是把它重新启用的东西。它不是 `pointer-events: none`。
- 一个模型若有自己的整页详情，那是 [PageHeader](./page-header.md) 加上那一页自己的主体；单个模型占总用量的份额是 [GaugeRing](./gauge-ring.md)。

## 导入

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard` **没有 Rust 对应物**——在 crate 里搜一个 `ModelCard` 函数，没有——所以下面三节只有 TSX 围栏。

## 层级色条与四条泳道

`tier` 取 `deep`、`normal`、`basic` 之一，并且只驱动 `--hk-model-card-accent`，即起始侧那条内嵌的 2px 色条：primary、success，以及一个 45% 的中性淡色。省略它则完全不画色条——一张不分类的卡片是一个合法状态，而不是缺了值。名册一侧的验收标准归宿主（例如 `HkUsageFlow` 的名册就是完全不同的形状）。

四条泳道都是插槽，每一个在渲染为空时都会消失：`actions` 在标题右侧，`caption` 在顶行之下，`footer` 在底部。只有标题的卡片就只是只有标题的卡片——没有空色带。

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## disabled、hoverable 与 interactive

三个标志改变卡片的*外观*，一个改变它*声称*的东西：

- `hoverable`（默认 `true`）只是悬停时改边框颜色。卡片从不做变换，所以悬停永远不会挪动邻卡片、也不会让网格重排——这是已记录的产品决定，不是疏忽。
- `disabled` 压暗卡片（`opacity: 0.5`）、去掉色标，并清掉 `data-hoverable` 与 `data-interactive`——但不动指针行为。
- `interactive` 加上可点击的呈现：`cursor: pointer`、`user-select: none` 与一个 `:focus-visible` 轮廓。它**不**加角色、不加 tabindex、也不处理键盘——卡片仍然是一个 `div`，所以只有当宿主自己接线时，一张 interactive 卡片才可达、才可操作。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## click 事件，以及 `interactive` 为什么只是呈现

`HkModelCard` 只声明一个 emit，即 `click`，而且它在**每一次**按下时都会触发，无论有没有设 `interactive`——这个标志只改变光标、选中行为与焦点环。事件携带原始的 `MouseEvent`，所以靠点击循环状态的宿主，语义（以及无障碍接线）仍然留在自己那一侧。

这一点写在 prop 自己的文档里，值得照字面理解：一张没有角色的 `interactive` 卡片不是按钮。安全的形态有两种：(a) 在 `actions` 插槽里放一个真正的控件，并且不设 `interactive`；或者 (b) 给外层宿主一个真正的按钮，让卡片就做装饰。不要把 `interactive` 当作这两者中任何一个的替代品。

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

上面被按的卡片与那个按钮设置同一个 `ref`；只有按钮能用键盘操作。这是对这个标志诚实的演示：`interactive` 给你光标和焦点环，真正的控件才给你交互。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 无障碍

- 卡片在任何模式下都渲染成一个没有角色、没有名字、没有 tabindex 的 `div`，`interactive` 也不例外。除了它各插槽里的文字，关于它没有任何东西被播报。
- `data-interactive` 附带一个 `:focus-visible` 轮廓，但没有任何代码路径会去聚焦卡片——只有宿主自己让这个元素可聚焦，轮廓才会出现。
- `disabled` 是一个视觉状态（`data-disabled`、透明度、无颜色强调），它没有给任何东西加 `aria-disabled`，所以辅助技术并不知道这个模型已被关掉。同样的理由，可见的说明文字应当用文字说出来（"paused"）。
- 层级色条是 `deep`、`normal` 与 `basic` 之间唯一的差别——一条只有颜色的通道。当这个区分是承重的时候，请在一个插槽里以文本形式给出层级。
- 卡片的点击处理器作用于整个表面，所以在 `actions` 插槽里放了真 `<button>` 的宿主会拿到两个重叠的命中区域；请在按钮里阻止冒泡，或者干脆不设 `interactive`。

## 相关组件

- [GaugeRing](./gauge-ring.md)——该摆在这样一组卡片旁边、逐模型的数字，用于「配额用了多少」正是卡片页脚所暗示的那个问题时。
