---
title: 设置子项
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub 设置子项

`HkSettingsSub` 是设置卡片内有标题的子块：一个 `div`，带可选的 `h4` 标题，后面跟着属于那个子主题的控件。它比 `HkSettingsGroup` 低一级——卡片承载分区的主题，子块承载它的一个侧面（网络下的代理、通知下的声音提示）——它与控件下方低饱和行的 `SettingsHint` 属于同一套词汇。

- 当一张卡片确实装着两组标签不同的控件时用它。如果两段之间没有任何东西可区分，卡片里的普通段落就够了，多一个标题只会拉长大纲。
- 它不是卡片：它在设置样式表里不画自己的框，所以嵌在卡片里的子块读作那张卡片的一块，而不是第二个盒子。
- 凑齐一套的另外两件是卡片的 `SettingsGroup` 与解释行的 `SettingsHint`；它们的 slug 页面不在本批里，用短名。

## 导入

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` 以自身名字与 `HSettingsSub` 出现在 Vue barrel 里。Rust 侧 `SettingsSub` 是一个 **`theme::` 成员**：只有 `SettingsSubProps` 在 prelude 里。对本树编译，自然的拼法会失败：

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`；组件块是对着 prelude 的 props 集合解析的。
- `rsx! { theme::SettingsSub { … } }`，或给模块起别名再加 `th::SettingsSub` → 在 `::` 处 `error: unexpected token`；块只接受裸标识符。

可行的形式是带完整路径的调用：`hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })`，放在一个返回 `VNode` 的辅助函数里，作为元素的 `{expr}` 子节点嵌入。而且因为每个示例都以通配的 `use hikari_components::*;` 开头，后写的同名 `use` 会被遮蔽，所以两种失败形式都无法靠重新导入修好。

## 一个有标题的子块

`title` 可选，块总是渲染。标题非空时组件发出一个 `h4.hk-settings-sub-title`，然后是子节点；标题未设或为空时没有标题，块从第一个子节点开始。Vue 测的是真值，镜像是非空检查——对宿主实际能传的每个输入结果相同。

标题层级是这个组件的重点。由 `SettingsGroup`（`h3`）→ `SettingsSub`（`h4`）组成的设置面板，在对话框自己的标题之下给辅助技术一套两级大纲，这正是让长面板可以按标题而不是按 Tab 导航的东西。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

Rust 卡片把两段放进一个 `VNode::Fragment`，因为 `children` 是单个 `Element`，不是列表。Vue 卡片把它们当普通子节点传。

## 嵌在卡片里

通常的用法是分组里的一个子块，而这个组合才是真实设置卡片的样子：一句引导、通用控件，然后每个侧面一个有标题的段落，各带自己的提示行。没有任何东西强制这种嵌套——子块是普通 `div`——但留在卡片里才能让面板间距规律，因为样式表的规则就是为那种嵌套写的。

子块也可以单独用在非设置表面上，因为它只是一个 `div` 加可选 `h4`。这就是嵌在别的页面里的偏好面板仍能拿到有标题的细分而不必拉进整个对话框的方式。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

一个主题下的两个侧面，其中一个带提示——大纲里的 h3/h4 这一对正是读者跳转的地方。Rust 侧为了可读性自下而上构建；渲染出的树是同样的嵌套。

## 裸块与镜像的差异

没有标题时子块仍然发出它的 `div.hk-settings-sub` 包裹，宿主想要样式表的子块间距却不想要可见标签时就该用它——一段属于一起、但没有值得印出来的名字的字段。那种情况下 Vue 只跳过 `h4`，从不跳过包裹，镜像也一样，所以盒子模型在给段落命名的宿主与不给的宿主之间保持稳定。

**[D]** 镜像把 `settings_sub_node(title, children)` 作为纯渲染器暴露在组件旁边，好让宿主在树外构建出一模一样的块。它同样不自带样式表：`.hk-settings-sub*` 规则随对话框与主体注册的设置样式表到来，所以在从不挂载这两者的页面上渲染的子块看起来像一个带 `h4` 的没有样式的 `div`。那是家族的打包事实，不是这个组件的缺陷，但它是唯一会让单独嵌入这套词汇碎片的宿主意外的事。

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

两张卡片都表明"未设"与"空字符串"塌缩成同一种渲染，这对从变量插值标题的宿主很重要：它永远不必特判 `""`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**属性** — `SettingsSub`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 有标题时块渲染真正的 `h4`，比卡片的 `h3` 低一级，所以面板有一套真正的两级大纲。没有标题时根本没有标题——块于是对大纲毫无贡献，只能作为内容被触及，那正是无名段落该有的用法。
- 标题文本逐字就是 `title` 字符串；没有任何东西本地化它，所以翻译过的 UI 必须在宿主里翻译。
- 组件不添加 role、地标或 Tab 停靠点。里面可获焦的一切都来自子节点，而块自己从不获焦、从不宣告忙碌状态、也不干扰周围的表单语义。
- 因为包裹是 `div`，子块不是地标：读屏无法把它当作区域跳过去。标题是唯一的导航把手，这就是当段落有名字时应当设一个的理由。
- `.hk-settings-sub*` 样式随设置样式表发布而不是随这个组件，所以设置表面之外的子块渲染为裸标记——结构优先，衣服只在设置面板里有。

## 相关组件

- [SettingsDialog](./settings-dialog.md) — 这些块填充其面板的窗口，也是带来块那些类所依赖的设置样式表的组件。
