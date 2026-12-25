---
title: 标签页
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs 标签页

`HkTabs` 是本库唯一的药丸条，它有两种工作模式。`variant="pill"`（默认）是标签条：`tablist` / `tab` / `aria-selected` 语义、条下方可选的面板、滑动指示器，以及单选条里的完整方向键导航。`variant="segmented"` 是同一套外壳当作互斥的选项选择器使用——`radiogroup` / `radio` / `aria-checked`、没有面板，外加让条铺满其所在行的 `block` 附加项。

- 当各个选项是同一块内容区的平级选项、且屏幕上只有一个区域时用 `pill`；当这个选择是一个表单值（一个筛选、一个单位、一个密度）且它下面什么都不会展开时用 `segmented`。
- Rust 形态 `SegmentedTabs` **只镜像 segmented 变体**——它是渲染子集，而不是药丸条的第二套实现。这一差异是下面第二节的主题。
- 已废弃的 Rust `Tabs` 与本页同名，却完全是另一个组件：见 [Tabs 标签页（Rust 版）](./tabs-rust.md)。在窄屏上折成一行的标签条是 [AdaptiveTabs](./adaptive-tabs.md)。

## 导入

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

Rust 一侧是普通函数 `SegmentedTabs(SegmentedTabsProps { … })`；Vue 的 `tabs` 数组在那里叫 `items`（一个 `key` / `label` / `attrs` / `disabled` 的 `Vec<SegmentedTabOption>`），`modelValue` 是 `active_key`。在 `rsx!` 里每个 prop 都可以省略：`active_key` 默认为 `""`（它匹配不到任何选项），`aria_label` / `class` 默认为空字符串。

## 选项、选中状态与两种模式

一个选项是 `{ key, label }` 加上可选的装饰：`icon`（标签前的 vnode）、`badge`（一个计数标记，下面会讲）、`disabled`、`span`（仅 block 条）、`actions`（附着在选项上、悬停才显示的按钮）与 `contextMenu`（一个右键 / 长按绑定）。

键必须唯一，且不能是 `$indicator` 或 `$merged`。重复的键，`HkTabs` 保留第一次出现的那一个、丢弃其余的，从而让每一项由索引派生的功能——指示器、键盘遍历、合并段——都与同一份选项列表保持一致。

选中状态由 `modelValue` 控制：按下会带着被按下的键发出 `update:modelValue`，组件自己从不改变选中状态，因此由宿主把值写回去。重新按下已经处于活动状态的选项不会发出任何事件（除非该选项带有 `actions`——见「附着的动作」）。`variant="pill"` 渲染面板，`variant="segmented"` 永远不渲染，不管 `renderPanels` 怎么说。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

上面这两种写法**不是**同一件事的两种渲染。Vue 一侧会画出面板区（`renderPanels` 默认开启），而 Rust 一侧只画标签条，所以第一张卡片的 Rust 预览里只有一条分段条，而 TSX 预览里是标签条加它的面板。

## Rust 子集，以及它留给宿主的东西

`SegmentedTabs` 发出的 DOM，正是 `HkTabs` 在 segmented 模式下**在它那趟测量之前**渲染的那一份：根节点 `.hk-tabs[data-variant="segmented"]`（外加 Vue 渲染时打上的字面量 `data-tauri-drag-region="false"`）、一条 `.hk-tabs-list[role="radiogroup"]` 轨道、它的滑动指示器节点（不带 `data-ready`，所以样式表在运行时测量它之前保持它透明），以及带 `role="radio"`、`aria-checked`、`data-active`、`data-key` 和游走 tabindex 的触发器。

它**故意**不带的东西：

- **没有 pill 变体。** Rust 侧没有 `tablist` / `tabpanel` 语义、没有 `renderPanels`、没有面板插槽、也没有 `mergeKeys` / `#merged` 格子。需要一个带面板的标签条的 Rust 页面，要么自己搭展开逻辑，要么改用 Vue 组件。
- **没有条级控件。** `disabled`（整条标志）、`block`（`data-block` / 槽位单位分配）、`startAction` / `endAction`、`scrollable`、`scrollbar` 以及逐选项的 `icon` / `badge` / `span` / `actions` / `contextMenu` 都没有对应物。禁用选项是按选项表达的（`SegmentedTabOption::disabled`），镜像会照做。
- **没有键盘。** Vue 的条掌管方向键、Home 和 End，因为 `role="radio"` 按钮没有原生行为；静态节点不附带任何这些行为。不过 **tabindex 契约**被镜像了：活动选项不带 `tabindex`（它加入页面的 Tab 顺序），其余每个触发器都是 `-1`，于是这一组只是页面上的一个 Tab 停靠点，它的方向键得由宿主实现。

**受控选中是被承载的。** 每个触发器绑定了 `on_change`——即 Vue `update:modelValue` 的座位。激活一个可导航（未禁用）的选项会发布它的 `key`，而 `active_key` 归宿主所有：写回它即可移动选中。重按当前选中项不发布（Vue 无条件抑制重按 emit；本镜像照做——受控写回同值无害但无意义）。禁用的选项不发布任何东西；未绑定处理器时，节点的渲染与之前逐字相同。

透传属性是上面最后一点的逃生口：`SegmentedTabOption::attrs` 把 `("name", "value")` 对原样写到该触发器上，且写在镜像自身属性**之后**，所以宿主的 `data-pane`、`aria-controls` 或 `hx-*` 钩子绝不会被悄悄覆盖掉。

**[D]** tabindex 契约内有一处行为差异：当 `active_key` 匹配不到任何**可导航**选项（完全没匹配上，或匹配上的那个被禁用）时，Vue 把第一个可导航触发器标为 Tab 停靠点，镜像也这么做——radiogroup 绝不会仅仅因为选中值过期就变得无法用键盘到达。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` 仅限 Vue：TSX 的条铺满 320px 的框，而 Rust 的条在同一个框里按内容取宽。过期值的那第二条在两种形态里完全一样——那个兜底的 Tab 停靠点是镜像里唯一一块键盘**状态**，它作为属性写进了快照。

## 徽标、附着的动作与端部动作

`badge` 在触发器标签上挂一颗 `HkCornerBadge`：`{ count, max?, placement?, variant?, offset?, label? }`。零也保持可见——标签的计数是存在性信息，而不是通知噪音——并且 `placement` 默认是 `right`（挨着标签、垂直居中），而不是角标覆盖，因为标签是按钮组的成员。给这个标记一个 `label`（"3 changes"）；没有的话它就是 `aria-hidden` 的装饰，计数哪里都不会被播报。

`actions` 把按钮摆在触发器旁边：它们作为触发器的**兄弟节点**，放在一个 `.hk-tabs-cell` 包装里渲染（按钮不能嵌套按钮），悬停或聚焦于内部时才显示，且从不影响选中状态。每个动作都需要 `key` 和 `label`；按下会调用它的 `onSelect`。触摸设备上没有悬停，所以要把它们与选项的 `contextMenu` 绑定配成一对——重新按下活动选项会让它的补充内容开合，这就是轻触路径。选项被合并进 `#merged` 格子期间，它的动作被忽略。

`startAction` / `endAction` 是位于两端行内边缘、滚动视口之外的两个凸出的图标按钮，悬停或轻触显示；按下会带着 `"start"` 或 `"end"` 发出 `action`。它们的默认字形是加号，标签回退为 "Add tab"。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

两个带标签的触发器上的徽标，以及端部动作，都是 Vue 独有的状态（`HkCornerBadge`、`HkHoverRevealAction`）；Rust 镜像两样都没有，所以同一条标签条在那里渲染成三个裸标签。

## 面板、滚动与交互面

`pill` 在 `.hk-tabs-panels` 区域里按活动键渲染活动标签的面板：退出的面板在同一个网格格子里交叉淡出，同时容器高度随进入面板的自然尺寸变化。选项的面板是它的**以键命名的插槽**（`slots[tab.key]`），所以 `v-slots={{ preview: () => … }}` 才是能通过类型检查的写法。`segmented` 条完全不渲染面板，而当活动键被合并时，整个面板区都会消失。

标签条默认被包在一个横向滚动容器里（`scrollable`）：选项放得下时它们保持居中（在 `block` 下则铺满一行），一旦宽度不够，标签条就带上页面条那套溢出行为——边缘渐隐提示还有隐藏选项，滑动或滚轮可以够到它们，选中状态变化时活动选项会被滚入视野。`scrollbar` 让宿主选择启用覆盖式滚动条，以便获得可拖拽的操作方式。

键盘导航属于轨道：方向键右／下与左／上以环绕方式移动选中项，Home 和 End 跳到第一个和最后一个可导航选项，禁用与被合并掉的选项被跳过，并且**选中跟随焦点**。在 `#merged` 格子自身交互内容里按下的键不会被接管。`ariaLabel` 给轨道命名（tablist 或 radiogroup 的 `aria-label`）。

下面这个例子是交互式的那个：它把选中状态存进一个 `ref` 并展示两个面板，所以在预览里切换标签会同时改变指示器和面板区。Rust 形态没有与之对应的快照——Rust 例子是声明式的，而这条标签条是由按下驱动的。

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**属性** — `SegmentedTabs`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 两种模式在语义上播报的东西不同，这是有意为之。`pill` 是一个 `tablist`，它的触发器是带 `aria-selected` 的 `tab`，下面的面板是 `tabpanel`；`segmented` 是一个 `radiogroup`，它的触发器是带 `aria-checked` 的 `radio`。两条轨道都从 `ariaLabel` 取可访问名——一个命名浮层里的无名 radiogroup 正是这个标签存在的意义所要防的情况，所以当标签条单独出现时请务必传一个。
- 轨道带有游走 tabindex：活动选项是这一组唯一的 Tab 停靠点，其余都是 `-1`，用方向键可达。当选中值匹配不到任何可导航选项时，由第一个可导航选项接管这个停靠点，所以这一组从不会变得无法用键盘到达。被禁用的选项带 `aria-disabled` 和 `disabled`（被 Tab 顺序与方向键导航跳过），而对整条设成 `disabled` 会让每个触发器都处于该状态。
- 滑动指示器是装饰：选中状态已经由 `aria-selected` / `aria-checked` 说明，所以没有任何东西依赖看见这颗药丸在移动。`data-ready` 的淡入只是为了避免挂载时突兀地出现。
- 不带 `label` 的 `badge` 渲染为 `aria-hidden`，所以计数哪里都不会被播报。传 `label`（"4 unread"）把计数放进可访问名；触发器插槽（`trigger-<key>`）会整体替换图标与徽标，所以它必须自带可访问名。
- 附着的 `actions` 是真正的按钮，带 `aria-label` 与原生 `title`，但它们只在悬停或聚焦于内部时显示；触摸设备上可达的路径是选项的 `contextMenu` 绑定，或者重新按下活动选项。
- `SegmentedTabs` 提供同样的角色、名称与 tabindex 契约，但不提供任何行为：焦点只随页面的 Tab 键移动，它在 `role="radio"` 语义里宣称的方向键需要宿主自己实现。

## 相关组件

- [Tabs 标签页（Rust 版）](./tabs-rust.md)——已废弃的 Rust `Tabs` / `TabPane`：同名，却是另一个组件，没有 Vue 对应物。
- [AdaptiveTabs](./adaptive-tabs.md)——把溢出选项折进一行菜单、而不是滚动它们的标签栏。
- [PillToggleGroup](./pill-toggle-group.md)——同样的药丸外壳，用于多选开关而不是单选。
- [MenuPanel](./menu-panel.md)——菜单列表容器，用于标签条的选项打开菜单而不是面板的时候。
