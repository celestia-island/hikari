---
title: StatCard 统计卡片
icon: chart-column
component:
  layer: layer3
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard 统计卡片

`HkStatCard` 是后台统计网格里的一个 KPI 格子：一个标签、一个主数字和一条可选的详情行，裹在全家共用的卡片表面里。它是仪表盘某一行的最小单元，所以它保持安静——`plain` 卡片用标签旁边的一颗彩色圆点陈述它的健康状况，从不给文字重新上色。

四种形状共用那张表面，只在数字如何呈现上不同：`plain`（默认，文字优先）、`chip`（数值与标签旁边一个着色的图标 chip）、`ring`（一个利用率环，数值放在环里）与 `bar`（标签 + 数值行下面一根着色进度条）。计数用 `plain`，当数字是某个已知上限的份额时用 `ring` 或 `bar`，当一排图标需要一眼可读时用 `chip`。

- 时间序列是图表，不是统计格：`BarChart` / `TrendChart` 画出数据的形状，而统计卡片只陈述一个数字。
- 没有数字的状态灯是 `StatusPill`；带标题、主体与页脚的卡片是 `SectionCard`。
- Rust 形态 `StatCard` 是同一个组件：同样的类、同样的样式表、同样的色调调色板。它已记录的差异列在「两种形态的差异」之下。

## 导入

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard` 是一个 `defineComponent`，它的模块同时导出 `statToneColor` 辅助函数与 `StatTone` / `StatVariant` 两个别名；barrel 以 `HkStatCard` 与旧别名 `HStatCard` 两个名字重新导出这个组件，并把两个类型别名导出为 `StatTone` / `StatVariant`。Rust 形态是普通函数 `StatCard(StatCardProps { … })`；`StatTone` 与 `StatVariant` 住在 crate 根、**不在** prelude 里，所以要指名使用它们的宿主从 `hikari_components::*` 导入（上面那个代码块就是这么做的）。

## 四种形状

`variant` 选定形状；卡片其他任何东西都不变。`plain` 渲染一行 `.hk-stat-card-head`（标签 + 圆点），然后是数值，然后是提示。`chip` 渲染 `.hk-stat-card-chip-body`，里面装一个可选的图标 chip、一摞数值 + 标签，以及一个可选的 `aside` 插槽。`ring` 渲染一个固定在 104px、描边 7px 的 `HkGaugeRing`，数值（外加 `unit`）居中放在里面，后面跟一行可以带 13px 图标的标签。`bar` 渲染一行标签 + 数值的头，下面是一根尺寸为 `xs` 的 `HkProgressBar`，占一段。

`tone` 被四者共用，默认 `muted`。调色板以 `statToneColor(tone)` 导出，好让相邻的外壳精确匹配卡片、而不必重复声明那张映射表；Rust 的对应物是 `StatTone::color()`，六个取值完全相同。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

两张卡片是同样的四种形状，但**图标正是两个运行时分道扬镳的地方**：Vue 收一个组件引用（`icon={Server}`，在 `chip` 上按 16px 渲染、在 `ring` 上按 13px），镜像收一个带类型的 `Option<MdiIcon>`。两套图标集合交集不大——极简的 MDI 集合里没有 server 或 disk 字形，所以上面那些 Rust 卡片在 TSX 卡片戴 server 与 CPU 的地方戴一个对勾。请从 MDI 名字表里挑 Rust 图标，而不是拿你在 Vue 一侧用过的 lucide 名字去对。

## 数值、百分比与提示行

`value` 在 Vue 一侧是 `String | Number`，在镜像里是普通 `String`；卡片从不格式化它，所以想要千分位或单位的宿主自己把它写进字符串。`pct` 只喂给 `ring` 与 `bar`，并由 `clampPct`（镜像里是 `stat_clamp_pct`）**夹进 0–100**——`null` / `undefined` 夹到 0，所以一根没有 `pct` 的条渲染的是空轨道，而不是消失。

`hint` 是数值下面那条详情行。它渲染成 `.hk-stat-card-hint`，并成为该元素的 `title`，两边都遵守同一个例外：在 `chip` 上提示**不带** `title` 属性（免得浏览器的原生提示重复可见的那一行），而 `ring` 与 `bar` 会追加各自的详情修饰类（`hk-stat-card-ring-detail`、`hk-stat-card-bar-detail`）。`hint` 缺席时根本不渲染提示节点。

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

第三根条是夹取的可视化：`pct: 140` 画出一条满轨，正如 `-5` 会画出一条空轨。注意这里的 `hint` 是*自由文本*——它并不从 `pct` 推出来，所以一张提示写着 "72%"、而 `pct` 是 40 的卡片，画的是 40% 的条。请在宿主一侧让两者保持一致；卡片不会。

## 插槽、下钻与可点击卡片

三个 Vue 插槽装饰卡片，镜像把同样三个当作 `Option<Element>` prop：`aside`（仅 chip——数值那摞旁边的一个尾部元素，用于层级徽标或变化量）、`footer`（提示下面的一行自由内容，四种变体都有）与 `action`（钉在提示行尾缘的角落可供性——通常是卡片右下角的一个图标按钮）。`action` 插槽被包在 `.hk-stat-card-action` 里，它的点击处理器调用 `stopPropagation`，所以一个动作按钮绝不会让 `clickable` 卡片的点击重复触发。

`clickable` 把整张卡片变成按钮：根拿到 `role="button"` 与 `tabindex="0"`，点击发出 `click`，在卡片自身上按回车 / 空格会在 `preventDefault` 之后发出同一个事件。从卡片**内部**可聚焦元素冒泡上来的按键事件被忽略（`e.target !== e.currentTarget`），所以激活一个 `aside` 按钮时不会连带下钻。

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

Rust 卡片**被渲染成 `role="button"`、`tabindex="0"` 且没有 `aria-label`**，这是缺陷而不是设计选择：那个按钮的可访问名就是最终落在卡片里的任何文字，所以屏幕阅读器把标签、数值与提示连在一起播报，却对卡片*做什么*只字未提。Vue 有同样的缺口——它也没设 `aria-label` 与 `aria-labelledby`——所以请把「可点击卡片」当作一个需要宿主提供名字的控件，并参看「无障碍」一节。

本页还有两处较小的差异：

- `padding` 在卡片上写一个 `--hk-pad` 自定义属性，好让共用的内缩可以按卡片覆盖（Vue：`none` / `xs` / `sm` / `md` / `lg`；不设则保留历史内缩）。镜像有同样的 prop，但它的类型是 `HkPad`——`hikari_components::utils` 里的那个枚举，**不**由 crate 根或 prelude 重新导出，所以镜像的 `padding` 只有写出 `let` 级导入、或者依赖自己那份类型副本的宿主才够得着。
- **[D]** Vue 的 `action` 插槽只在宿主传入时存在；没有 `action` 时提示裸着渲染。镜像只在 `action` 是 `Some` 时才把提示包进 `.hk-stat-card-foot[data-has-action]`，而且——与 Vue 不同——在 `action` 存在但 `hint` 缺席时仍然输出那层包裹。因此两边的 DOM 在两个插槽都有内容或都为空时一致，只在那一个边界情形下不同。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Props** — `StatCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## 无障碍

- 每张卡片都是**一组文字**，不是地标：标签是 `<span>`，数值是 `<div>`，任何地方都没有标题层级。所以十张卡片的网格不增加任何大纲条目；如果网格需要作为一个区域可导航，宿主把它包进一个具名的 `section`。
- 健康信号是一颗带 `aria-hidden="true"` 的彩色圆点——色调（`success` / `warning` / `error` …）**哪里都没有被播报**。色调承载含义的卡片，需要在标签或提示里带上那个含义（"Hub health — degraded"），否则屏幕阅读器用户读到的是一句中性的 "2/2"。
- chip 与 ring 的图标在两边都是装饰（外层 span 上 `aria-hidden="true"`），所以图标永远不是任何东西的可访问名。
- `clickable` 把根变成带 `tabindex="0"` 的 `role="button"`。回车与空格能激活它，而在嵌套可聚焦元素内部按下的键留给那个元素。**两个实现都没有给这个按钮命名**：根上没有 `aria-label`、没有 `aria-labelledby`、也没有 `aria-describedby`，所以计算出来的名字是卡片全部文字拼接的结果。如果卡片的标签与数值连起来读不成一个动作（"Deploys today 17 last 12:04"），请传一个能把句子补完整的 `footer` 或 `hint`——库从内部修不了这件事。
- `action` 插槽的外层阻止点击冒泡，但它自己不是焦点目标；宿主放进去的按钮自带名字，而那个按钮是可点击卡片里唯一不兼任卡片激活的部分。
- `hint` 兼作 `title`，所以它可以用指针悬停到达、却不能用键盘焦点到达——在 `plain` / `ring` / `bar` 上同样的文字也是可见的，这保住了它对所有人可用。在 `chip` 上提示不带 `title`；这是有意的，而且没有代价，因为文字就在屏上。

## 相关组件

- [Tabs](./tabs.md)——统计网格通常靠它来筛选的那条条带；也是仪表盘头部里与这些格子搭配的药丸外壳。
