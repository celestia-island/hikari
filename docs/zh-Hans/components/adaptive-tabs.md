---
title: AdaptiveTabs 自适应标签组
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs 自适应标签组

`HkAdaptiveTabs` 是同一份标签列表的两种渲染。在宽视口上它*就是*一条标签条：带着滑动指示器、方向键导航以及逐键图标插槽的规范药丸组。低于 768px 时同一份列表收拢成一个选择框式的触发器，显示活动标签的图标、标签和一个插入符，它的弹层把各选项列成行——在手机上这个弹层会升起为一张底部面板。

- 值的契约从不改变形态：`modelValue` 加 `update:modelValue` 驱动两种形态，所以一个 `?tab=` 深链或一个绑定到 store 的值在跨越断点时都能照常工作。
- 当页面外壳把按钮组锚在页头或页脚的居中槽位、而手机上被挤扁的十标签条会把空间用得很糟时，就用它。必须保持为标签条、并要带滚动行为与端部动作的，是 `HkTabs` 本身；普通的下拉字段是 `HkSelect`。
- 它是组合，不是重新实现：宽的一支是 `HkTabs`，窄的一支是 `HkButton` 加 `HkSelectPanel`，本组件只掌管分支与选项行。

## 导入

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

组件以 `HkAdaptiveTabs` 导出，另有短别名 `HAdaptiveTabs`。本页仅限 Vue：没有 Rust 镜像，而 crate 里的标签表面是 `SegmentedTabs`，它只镜像桌面端的 `HkTabs` 标签条——没有断点、没有触发器、也没有面板。

`tabs` 是 `TabItem` 的数组（`{ key, label, icon?, badge?, disabled? }`，与 `HkTabs` 接收的是同一个类型）。重复的键被丢弃（第一次出现的胜出），而不是渲染出重复的行；`ariaLabel` 缺失、以及一颗没有可访问 `label` 的徽标，都会触发仅开发环境的控制台警告——面板的行与标签条共用这些规则。

示例写成块级默认导出（`export default { setup() { return () => … } }`），因为它们持有 `ref`；无状态的示例写成箭头函数。两种形式都满足文档外壳的模块契约。

## 一份列表，两个分支

分支依据是 `useBreakpoint().isMobile`，即视口宽度低于 768px——与本库的面板家族用的同一个阈值，所以窄形态正好在本该用面板的时候到来。两个分支在值、图标和徽标上没有一处不同：

- 宽的一支渲染 `<HkTabs>`，把 `variant`、`block`、`renderPanels` 和 `ariaLabel` 透传下去，并转发每一个插槽——包括逐键的 `icon-<key>` 插槽；
- 窄的一支渲染一个 `HkButton`（ghost、小号），携带活动标签的图标、它的标签，以及一个在选择器打开时旋转的 `ChevronDown` 插入符；按钮是 `aria-haspopup="dialog"`，`aria-expanded` 跟随打开状态；
- 窄的一支的行是按钮，当前选项带 `data-checked`，被禁用的标签带 `disabled`；按下其中一个会关闭选择器并发出 `update:modelValue`，除非该标签被禁用或本来就是当前项。

`variant` 是宽的一支的工作模式——`pill`（默认，`tablist` / `tab` / `aria-selected` 语义）或 `segmented`（`radiogroup` / `radio` / `aria-checked`）。窄的一支忽略它：一条收起的标签条无论如何都是一个选择器。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## 图标与徽标在两种形态上都有

一个标签的字形来自你提供的 `icon-<key>` 插槽，没有时来自 `TabItem.icon`——两个分支里优先级相同，所以列表收起时标签永远不会丢掉图标。命名插槽胜过条目里的 vnode，这才让宿主能换掉一个字形而不必重建数组。

`TabItem.badge` 在两个分支里都搭载 [CornerBadge](./corner-badge.md)：宽标签条上在标签旁，选择器里在行标签旁。组件把标签条自己的规则套用到行上，两种形态因此无法漂移——计数为零仍然渲染（`showZero`：标签的计数是存在性信息，而不是通知噪音），偏移默认值跟随摆放方位（侧边标记贴齐，角标保留 4px 间隙），而没有标签的标签得不到徽标，因为徽标是锚在标签上的。务必传 `badge.label`（例如 "3 active" 这样的可访问名），否则这个标记就是 `aria-hidden` 的装饰，计数哪里都不会被播报。

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## 选择变体，以及被刻意省掉的 prop

`block` 让宽的标签条铺满它所在的行（表单行的布局），`placement` 决定窄弹层相对触发器从哪里打开——默认 `bottom-start`（向下打开），`bottom-center`、`bottom-end`，或对应 `top-*` 的一侧，用于固定在视口底部的触发器，比如页脚居中的组。所选那一侧放不下时弹层会自动翻转。

`renderPanels` 在这里默认是 `false`，而不是 `HkTabs` 的 `true`：本组件渲染触发器，面板插槽不在这里管理——只有当宿主为宽的一支提供面板插槽时才传 `true`。只属于 `HkTabs` 的表面控件则完全不转发：`disabled`（整条）、`scrollable`、`scrollbar`、`startAction` / `endAction` 与 `mergeKeys`。页面外壳里的组不会整体把自己禁用，也不带标签条的装饰；如果需要那些，你要的直接就是 `HkTabs`。

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## 断点以下

窄的一支才是这个组件的意义所在，而桌面视口下的静态截图展示不出来：分支读的是 `window.innerWidth`，所以只有窗口真的变窄时形态才会变。把窗口调整到 768px 以下，标签条就会收拢成触发器；按下它，选项列表就作为面板打开。

有两处细节让这个切换安全。任一方向**跨越断点都会重置打开标志**，因为分支切换会在同一次刷新里卸载面板，而面板自己的移动端关闭 watcher 无法穿过自己的卸载运行——没有这次重置，回到窄视口时面板会擅自重新打开，而这次重开本身又会压入一条多余的历史条目。而没有任何标签匹配触发器的值时，触发器的标签会回退到原始的 `modelValue`，所以一个来自过期深链的值仍会显示点什么，而不是一个空按钮。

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
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 无障碍

- `ariaLabel` 一次性给窄支的三个表面命名——触发器按钮、面板的头部标题，以及（经由宽支的 `HkTabs`）标签条本身。省掉它会触发开发警告，而触发器和面板都会无名。
- 宽的一支保留 `HkTabs` 的语义：`pill` 模式下是 `role="tablist"` 配 `role="tab"` 与 `aria-selected`，`segmented` 模式下是 `role="radiogroup"` 配 `role="radio"` 与 `aria-checked`，方向键／Home／End 导航配游走 tabindex，被禁用的标签被跳过。
- 窄触发器是一个带 `aria-haspopup="dialog"` 和实时 `aria-expanded` 的按钮，所以即便插入符的旋转只是视觉的，打开状态也会被播报；插入符本身是 `aria-hidden`。
- 窄的行是按钮，不是 `role="option"` 项：当前项带 `data-checked`（一个类钩子），而不是 `aria-checked`。选择器是一个由按钮组成的对话框而不是列表框，所以当前选项是通过它的位置与标签被播报的，而不是通过选中状态——请让各标签足够区分，好分辨。
- 没有 `label` 的徽标是 `aria-hidden`，并会触发一条开发警告：计数在视觉上存在，却在无障碍树里无处可寻。请传带计数的 `badge.label`（"12 unread"）。
- 重复的键在生产环境里被静默丢弃（开发警告会点名它们）；丢弃比渲染两行共享同一身份更安全，但键冲突始终是宿主的 bug。

## 相关组件

- [CornerBadge](./corner-badge.md)——`TabItem.badge` 在两种形态里搭载的计数标记。
- [NavSidebar](./nav-sidebar.md)——现成的导航带，用于这个切换选择的是一个页面而不是一个标签的时候。
- [NavItem](./nav-item.md)——单行导航行，用于这个切换是一个侧栏目的地的时候。
- `HkTabs`——本组件在宽视口上包裹的那条标签条，以及它刻意不转发的滚动与装饰选项。
- `HkSelect`——普通的下拉字段，用于根本没有标签条可收起的时候。
