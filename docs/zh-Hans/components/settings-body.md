---
title: 设置内容
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody 设置内容

`HkSettingsBody` 是没有窗口的分区设置外壳：左侧一列分区条目，右侧显示活动分区的面板，宿主可以在自己的页面、路由或抽屉里挂载它。它就是 `HkSettingsDialog` 包进 [Modal](./modal.md) 的那一块，所以页面内嵌的表面与对话框共享同一份实现——宿主团队过去逐应用手搓的那些形状（"经典设置窗口"的解剖）现在是一个组件。

- 设置值得拥有自己的页面或路由时——一个手机设置屏、一个工作区偏好页——而对话框会是错误容器时用它。在窗口里，改挂载对话框；不要把这个主体自己塞进一个模态框。
- 手机解剖是它自己的东西：在家族断点以下，侧轨移到顶部变成可水平滚动的条带，面板跟在它后面，所以嵌在页面里的主体得到与对话框相同的响应式外壳。
- 它对内容只作呈现——一个面板，没有逐分区的存储。面板里装什么的词汇是 `SettingsGroup` / `SettingsSub` / `SettingsHint`。

## 导入

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody` 以那个名字、也以 `HSettingsBody` 从 Vue barrel 发出，连同 `HkSettingsSection` 形状。Rust 镜像是一个 **`theme::` 成员**：`SettingsBodyProps` 与 `SettingsSection` 由 prelude 公布，`SettingsBody` 不是。失败的拼法，对本树编译：

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`，因为组件块是对着 prelude 的 props 集合解析的。
- `rsx! { theme::SettingsBody { … } }`，以及给模块起别名（`use hikari_components::theme as th;` + `th::SettingsBody`）→ 在 `::` 处 `error: unexpected token`；块要的是裸标识符。

能编译的形式——本页每个围栏都用的那个——是函数调用：`hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })` 放在一个返回 `VNode` 的辅助函数里，作为手建元素的 `{expr}` 子节点嵌入。每个示例开头那句通配的 `use hikari_components::*;` 赢不了后写的 `use`，所以任何别名都修不好那两种失败形式。

## 侧轨、分区与选中

`sections` 必填且有序：每个条目是 `{ key, label, icon?, disabled? }`。Vue 的 `icon` 是一个组件，在侧轨里以 16px 渲染；镜像的 `icon` 是一个 `Option<Element>`——宿主构建的 vnode——因为 tairitsu 里的插槽是一个元素，不是渲染函数。被禁用的条目渲染但不能被激活。

选中是一条受控通道。Vue 里 `section` 是 `v-model:section`：绑定它，宿主每次按下都听到 `update:section`；不绑定，组件在内部保留状态。落地默认是**第一个可用**分区——绝不是被禁用的那个——而 Vue 的 watcher 是立即的，所以一开始就深链到 `section="network"` 的打开方压过那个默认值。被禁用或未知的 key 永远不会激活：指向它的深链落在第一个可用分区，而不是一个锁定的面板。

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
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
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

两张卡片走同一扇门：绑定的 key 点名面板。Vue 为每个分区 key 提供一个渲染器，由主体挑 `slots[active]`；镜像收单个 `children` 元素，所以 Rust 宿主自己切换面板内容——它在那边已经持有这个 key，因为 key 是受控 prop。

## 面板与滚动契约

面板是主体唯一的滚动器，而桌面侧轨独立滚动。Vue 把两者都实现为 `HkScrollContainer`：浮层滚动条装饰取代原生条，侧轨加入一个选中提示（滚出侧轨可见带的活动条目会点亮一条模糊的主色边缘），而切换分区把面板重置到顶部——落到一个半滚动的面板上读起来像坏掉的页面。在对话框里，模态框主体自己的滚动器被宿主传的高度规则从数学上变成闲置，于是恰好只有一条滚动条。

手机分支由家族断点驱动：在其之下侧轨变成一条带边缘渐隐、可水平滚动的标签条带，保持活动标签可见，并渲染同样的禁用状态，而面板带一点间隙坐在它下面。根只在那条分支上带 `data-phone`，而样式表的列布局依据该属性的有无。

**[D]** 镜像里，侧轨与面板内联携带样式表的视口节奏而不是通过 `HkScrollContainer`（这一批没有这样的镜像），并用原生条滚动；面板切换是硬切而不是变形，面板也不在切换时重置自己的滚动；手机分支由宿主通过 `phone` prop 决定（`settings_phone_layout(viewport_width)` 是纯规则）而不是实时测量；手机条是一条朴素的居中按钮带，因为 `HTabs` 没有镜像。这四处差异是 Rust 宿主必须应对的；其余一切——活动分区的解析、侧轨的类、`aria-current` / `aria-disabled` 属性——逐一镜像。

```hikari rust
fn settings_body_phone() -> VNode {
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
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

这张卡片问纯辅助函数 390px 视口是不是手机，所以宿主在打开或改变大小时会做的同一个决定在示例里可见；未绑定的 `section` 于是解析到 `general`，第一个可用的 key。

## 独立嵌入与对话框

主体刻意可以没有窗口地使用。在页面上它不拥有自身之外的任何东西——没有浮层、没有高度契约——所以宿主自己的布局决定它最多能长多高；`style` 在镜像里是根上的自由字符串（在 Vue 里是属性落穿，对话框就是靠它传 `--hk-settings-height`）。对话框的贡献恰好就是那一个高度：一个默认 `calc(70vh - 6.5rem)` 的稳定外框，为标题栏与内边距留出空间，所以模态框主体永不滚动，而面板总是滚动。

嵌入之前还有一处 Vue 侧机制值得知道：主体把落定的面板替换作为家族的样式表协议事件（`hk-stepflow-swap`）转发出去，`HkModal` 把它变成一次外框重测。在页面上，没有模态框祖先监听，事件也不冒泡到任何地方——无害，但它解释了为什么短分区打开一个高分区时对话框的样式表能正确长高，也解释了为什么在这个主体周围自建外框的宿主必须自己重测。

`nav_label` 是桌面侧轨的无障碍名称——传它，既为了地标，也为了手机上那条平行条带，后者用同一个字符串。

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

嵌入的卡片通过 `style:` 而不是对话框的 `--hk-settings-height` 钉住自己的高度，这就是页面内嵌主体采取的形状：宿主拥有盒子，主体拥有侧轨与面板。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:section` | `string` |

### Rust

**属性** — `SettingsBody`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## 无障碍

- 桌面侧轨是由 `nav_label` 命名的 `<nav>`；没有这个 prop 时它仍是导航地标但没有名字，所以一个页面上有多处导航的设置面会变得含糊。手机上条带用同一个名称。
- 条目是真正的 `<button type="button">` 元素：活动项带 `aria-current="true"`，被禁用的项带 `disabled` 加 `aria-disabled="true"`，而它的处理函数在发出之前就返回。侧轨图标坐在 `aria-hidden` 的 span 里，所以标签就是名称。
- 活动分区被解析到第一个*可用*条目，所以键盘或读屏用户落进去的面板永远不是锁定的那个，而指向被禁用或未知 key 的深链也解析到同一个可用条目，而不是奉上一个死的面板。
- 面板本身不带 role、不带名称；宿主在它里面渲染的任何东西都应以一个标题开头（`SettingsGroup` 的 `h3` 就是预期那个），好让内容有自己的结构。
- Vue 在分区切换时重置面板滚动，并让活动的手机标签保持可见；镜像两样都不做，所以在 Rust 表面上切换面板的宿主应重置自己的滚动位置。
- 主体里除了按钮上 `aria-current` 的移动之外，没有任何东西宣告分区变化；想让这个变化被说出来的宿主应把焦点移进新面板的标题。

## 相关组件

- [SettingsDialog](./settings-dialog.md) — 包住这个主体的窗口，也是稳定外框高度与模态框关闭契约所在的地方。
