---
title: 设置对话框
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog 设置对话框

`HkSettingsDialog` 是经典的设置窗口：一个 [Modal](./modal.md)，主体左侧是各分区条目的侧轨，右侧显示活动分区的内容，外框高度固定，好让模态框自己的滚动条永远不与面板的滚动条抢位置。它是 `SettingsBody` 上的一层薄包裹——主体可以在页面里挂载，对话框是同一个主体放进一扇窗口——而放进面板的两个内容基元是 `SettingsGroup` 与 `SettingsSub`，控件下方的低饱和解释行用 `SettingsHint`。

- 配置有不止一个分区、用户需要在它们之间移动又不想丢掉下面的页面时用它。单个表单是普通模态框；设置*面*是这个。
- 768px 以下，同一副外壳会翻转成面板上方的一条分区标签条；想在手机上做设置**页**的宿主，在自己的路由里渲染 `SettingsBody`，在那里永远不挂载这个对话框。
- Rust 镜像是一个 `theme::` 组件：`SettingsDialog`、`SettingsBody`、`SettingsGroup`、`SettingsSub` 与 `SettingsHint` 都是 `hikari_components::theme` 的成员，导入一节会讲清这在围栏里到底要付什么代价。

## 导入

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Vue barrel 导出整个家族以及 `HkSettingsSection` 形状。Rust 一侧才是拼写要紧的地方：进了 prelude 的名字是**props** 类型（`SettingsDialogProps`、`SettingsBodyProps`、`SettingsGroupProps`……），而组件本身住在 `theme::` 里，只能通过完全限定路径抵达。拿几种替代写法对本树编译：

- 先 `use hikari_components::theme::SettingsDialog;` 再 `rsx! { SettingsDialog { … } }` → `error: could not find SettingsDialog in this scope`；宏通过 prelude 解析组件块，而 prelude 公布的是 `SettingsDialogProps`，没有任何叫 `SettingsDialog` 的东西。
- `rsx! { theme::SettingsDialog { … } }` 以及 `use hikari_components::theme as th;` + `th::SettingsDialog` → 在 `::` 处报 `error: unexpected token`；块接受裸标识符。
- 后写的 `use` 赢不过每个示例开头那句通配的 `use hikari_components::*;`，所以任何别名或重新导入都修不好。

能编译的形式是调用：`hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`，在一个返回 `VNode` 的辅助函数里调用，再把该辅助函数作为元素的 `{expr}` 子节点嵌入。`SettingsSection` 是 crate 根再导出的普通数据结构，不需要路径。

## 窗口、侧轨与外框高度

`open` 受控、默认 `false`，关闭时渲染空 vnode；✕ 与浮层按下经由 `on_open_change(false)` 回来。`width` 默认是设置标准的 `58rem`，而 `height` 描述面板在其内部滚动的**稳定外壳**——它的默认值 `calc(70vh - 6.5rem)` 已经把标题栏与各处内边距算进去，对话框把它写为主体根上的 `--hk-settings-height` 自定义属性。因为外框高度稳定，模态框主体的滚动容器保持闲置，面板是唯一的滚动条。

`sections` 就是侧轨，按顺序：每个条目有一个 `key`（也是追踪活动分区所用的身份）、一个 `label`、一个可选 `icon` 与一个 `disabled` 标志。落地默认是**第一个可用**的分区，绝不是被禁用的那个，而被禁用或未知的 key 永远不会被激活——指向锁定面板的深链会落在第一个可用分区，而不是打开一个死的。面板内容只有一个插槽：Vue 渲染 `slots[activeKey]`，所以宿主为每个分区 key 提供一个渲染器；Rust 镜像接受单个 `children` 元素、由宿主切换，因为那边活动 key 是受控 prop。

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

没有绑定 `section` 时，镜像每次渲染都解析活动 key：这里是 `appearance`，因为 `tokens` 被禁用，而 `network` 只是排在第二。被禁用的条目仍然渲染在侧轨里，带 `disabled` 与 `aria-disabled`，而按它是个空操作。

## 分区状态、手机条与差异

选中在镜像里经 `section` + `on_section_change` 受控，在 Vue 里是 `v-model:section`。按下侧轨发出 key，宿主把它写回去；守卫在两侧都生效，所以即便有一次按下溜过了按钮，被禁用的条目也无法被选中。在 Vue 里，不绑定 key 就是"内部状态"模式；在镜像里，未绑定的 `section` 只是每次渲染重新解析到第一个可用 key。

`phone` 是外壳的布局分支。Vue 从 `useBreakpoint` 推导（`window.innerWidth < 768`）并在改变窗口大小时实时翻转；镜像没有断点钩子，答案从宿主取——要调用的纯规则是 `settings_phone_layout(viewport_width)`。手机上桌面侧轨变成顶部条带，根上多一个 `data-phone` 属性，也就是表格列布局所依据的那个；桌面上该属性完全不存在。

**[D]** 镜像的差异，本批里全都源于"没有实例级状态、没有定时器"：没有 `HkScrollContainer` 镜像，所以侧轨与面板内联携带表格的视口节奏，用原生滚动条滚动；面板切换是硬切而不是变形（没有 `HkTransitionContainer`），而且面板在切换时不重置自己的滚动；手机条是一条朴素的居中按钮带，因为 `HTabs` 没有镜像；一个 `children` 元素取代了 Vue 的逐分区插槽通道。对话框本身保持同样的委托：标题、`width` 与 `contentClass="hk-settings-host"` 交给镜像的 `Modal`。

```hikari rust
fn settings_window_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

手机卡片把分区钉在 `network`（一个已绑定且可用的 key，所以它压过第一个可用的默认值），为辅助技术命名导航，并要求更高的外壳。对话框别的什么都不变——这个分支是宿主的决定，不是媒体查询。

## 内容基元：Group、Sub 与 Hint

这三个词汇组件刻意不做聪明事：`SettingsGroup` 是一个带可选 `h3` 标题的 `section`，是一组控件所住的卡片；`SettingsSub` 是一个带可选 `h4` 标题的 `div`，用于卡片内有标题的块；`SettingsHint` 是一个 `p`，用于控件下方那一句低饱和说明。它们的标题在文本上可选：Vue 在标题为假值时跳过标题节点，镜像在字符串为空时跳过——空字符串在两侧都渲染出*没有*标题。

它们都不存东西也不读 context，所以可以用在任何面板里、普通页面里，或者按文案需要的任意顺序互相嵌套。对话框并不要求用它们——它渲染面板插槽产出的任何东西——但用它们正是让一个设置面看起来像设置面、而不是表单倾倒场的原因。

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

这张卡片正是 `children` prop 会带进上面那扇窗口的同一份内容：一个题为 "Network" 的组、一个题为 "Proxy" 的子块，以及它下面的提示。嵌套靠 `VNode::Fragment`，因为三者都接受 `children: Element`，而镜像没有"一串兄弟节点"的插槽语法。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**属性** — `SettingsDialog`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## 无障碍

- 窗口是镜像的 `Modal`：`role="dialog"`、`aria-modal="true"`，`aria-label` 来自标题。这里 `title` 默认是空字符串，所以务必传一个——没有标题的设置窗口没有无障碍名称。
- 桌面侧轨是一个 `<nav>`，其无障碍名称取自 `nav_label`（一个 prop，不是硬编码字符串），所以读屏把它宣告为 "Settings sections"，而不是一片匿名的导航区域。没有这个标签时它仍是地标，但没有名字。
- 侧轨条目是真正的 `<button type="button">`。活动项带 `aria-current="true"`；被禁用的项带 `disabled`、`aria-disabled="true"` 与一个提前返回的按下处理函数，所以它会被宣告、存在、且无法激活。标签就是按钮的文本，图标坐在 `aria-hidden` 的 span 里。
- 落地默认是第一个*可用*的分区，所以键盘用户抵达的面板永远不是死的；指向被禁用或未知 key 的深链解析到同一个第一个可用分区，而不是显示一个锁定的面板。
- 手机上导航变成面板上方的同一批按钮组成的条带；这个分支靠位置与紧随其后的面板被宣告，而 `data-phone` 属性只用于呈现。
- 三个内容基元分别渲染 `section > h3`、`div > h4` 与 `p`。它们给面板一套标题大纲，这正是让长长的设置面板可导航的东西——保留标题，不要把它们压平成样式文本。

## 相关组件

- [Modal](./modal.md) — 这个对话框把宽度、✕、浮层按下、Escape 与焦点机构委托给它的窗口外框。
