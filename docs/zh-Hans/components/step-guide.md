---
title: StepGuide 步骤引导
icon: book-open
component:
  layer: layer3
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide 步骤引导

`HStepGuide` 是大插图式的图解步骤列表——面向贴近硬件的流程时那句「我现在手上该做什么？」的表面。每个步骤是一张圆角卡片：卡片正面放着一幅大插图，底下一行简短的祈使句标题和一行描述，序号钉在卡片外侧的角上。在 `doneIds` 里传进某一步的 id，它的序号就换成一个勾，卡片也随之带上一条成功色的边，于是这份引导在流程推进的同时兼作清单。

- 当某一步需要一张*图*时用它：插一根线缆、按住一个按钮、指向一个端口。没有插图的流程，用 `HkSteps` 与 `HkStepper` 这些更小的表面。
- 方向跟随的是**可用宽度**，而不是视口：这份引导自己是容器查询的根，所以宽宿主会把卡片并排铺开、用雪佛龙连接相邻步骤，只有宽度不够时才堆叠。`layout="grid"` 则把它们包成一个自动填充的网格。
- 这里记录的步骤是数据，不是向导：没有东西会自己前进，也没有东西被焦点陷阱困住。

## 导入

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

Rust 形态是普通函数 `StepGuide(StepGuideProps { … })`。注意 Vue 一侧的拼写：barrel 把这个组件导出为 **`HStepGuide`**，而不是 `HkStepGuide`——今天 `import { HkStepGuide }` 会报 `TS2724`，而它背后的文件是 `HStepGuide.tsx`。两边的 `items` 列表为空时都**什么都不渲染**——Vue 返回 `null`，镜像返回一个空 vnode——所以一份还没准备好的引导不会在页面上留下缺口。在 `rsx!` 里每个 prop 都可以省略，并按 Vue 的默认值来。

## 步骤、插图与序号

一个步骤是 `{ id, title, description?, icon?, image?, alt? }`。`id` 是稳定的键；`title` 是那行祈使句；`description` 是可选的，而且**空字符串在两边都完全不渲染那一行**（JS 真值判断，刻意镜像）。`icon` 与 `image` 同时给出时，`icon` 胜出。

插图泳道刻意是宽松的：`icon` 是一个组件（一个 lucide 字形或你自己的 SVG 组件），`image` 是一张位图或截图 URL，两者都没有时插图框是 `aria-hidden` 的。一份纯文字步骤的引导是合法的——它读起来就是一组带编号的卡片。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** Rust 的 `title` 是 `Option<String>`，镜像也拒绝空标题，所以 `title: Some("")` 与 `None` 画出的是同一样东西——Vue 那句 `props.title &&` 守卫被忠实照搬。`alt` 遵循同样的规则：`None` 回落到该步骤的标题，而 `Some("")` 保持空 alt。

## 完成状态与清单式读法

`doneIds` 是一串 id，而不是逐步骤的布尔标志：某一步的 id 在其中的时候它就算完成，而那个勾字形在两边是逐字节相同的 `<svg>`。已完成的卡片保留它的描述与插图——只有序号变化、卡片再加一条成功色的边——所以一个走完的流程读起来仍然是一份「做过什么」的记录。

这里没有进度计数器，也没有「当前步骤」状态：这份引导是对一个列表的呈现，加上一组已完成的 id。需要「你在这里」样式的流程，由宿主给当前步骤的 `description` 换一段文字，或者利用引导自己的 `title` 来实现。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## 布局，以及镜像留给宿主的东西

`layout` 是 `list`（默认：随宽度自适应的卡片，相邻步骤之间一个雪佛龙）或 `grid`（自动填充网格，用于速查表而不是序列）。这个选择被写进 `data-layout`，关于它的一切视觉表现都是 CSS，所以两种形态携带同一个属性，剩下的事交给样式表。

唯一的结构差异是插图插槽。Vue 调用的是 `h(item.icon, { class: "hk-step-guide-art-svg" })`，所以任何作为 `icon` 传入的组件都免费拿到样式表那个 68% 尺寸的类。Rust 在 `item.icon: Option<Element>` 里收一个**预构造的 vnode**，而 vnode 无法被注入类——想要那份尺寸的 Rust 宿主得自己带着这个类来构造字形（`Icon` 或者一个 inner-html 宿主是预期的形态）。`.hk-step-guide-art-svg` 这个钩子保持纯 CSS；镜像不会加上任何 Vue 没有的外层框。

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

Rust 卡片刻意不带任何字形：`MdiIcon` 的集合里没有 download 或 cable 条目，而凭空造一个会与上面那三个 lucide 图完全不同。`data-layout` 的差异不用插图也完全看得见——列表带着雪佛龙换行，网格填满行。

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**Props** — `StepGuide`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## 无障碍

- 这些步骤是真正的 `<ol>`，所以屏幕阅读器会播报「3 个条目」以及每张卡片的位置。序号之所以说是纯视觉的，是因为它重复了列表位置；`data-done` 的勾用 `aria-hidden` 字形把它替换掉，所以仅凭标记，一个已完成的步骤**不会**被播报为完成。
- 勾字形在两边都是 `aria-hidden="true"`。如果「已完成」必须被传达，请在该步骤自己的文字里说出来，或在旁边放一个状态词。
- 只有当步骤完全没有插图时，插图框才是 `aria-hidden="true"`；`<img>` 携带 `alt`（默认 `alt ?? title`），而组件图标按原样渲染，所以它应当要么是装饰性的，要么自己带名字。
- `title` 这个标题是 `h4`，这假定引导位于某个已经有 `h1`–`h3` 的页面之内。处在页面顶部的引导，在它之前想要一个自己的标题。
- 引导里没有任何东西可交互，也没有任何东西取得焦点，所以「标记完成」这种可供性得用宿主的按钮（见第二节）——卡片不是它。

## 相关组件

- [UserGuide (legacy)](./user-guide.md)——Rust crate 里更早的那个导览浮层；是另一个组件、干另一件事，为了迁移页面而保留。
