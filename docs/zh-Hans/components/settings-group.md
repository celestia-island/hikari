---
title: 设置分组
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup 设置分组

`HkSettingsGroup` 是设置面板里一组控件所住的卡片：一个 `section` 元素，带可选的 `h3` 标题，然后是调用方放进去的任何东西。它是设置表面三个内容基元之一——另外两个是卡片内有标题的块 `SettingsSub` 与控件下方低饱和行的 `SettingsHint`——[SettingsDialog](./settings-dialog.md) 以及任何直接挂载设置主体的页面都用它。

- 配置面板、偏好面板或逐分区页体里的带标题卡片。一个主题一张卡（"Network"、"Appearance"、"Notifications"），控件放在它下面。
- 卡片内有标签的子块——"Network" 下的 "Proxy"——用 `SettingsSub`；解释某个控件的那句话用 `SettingsHint`。那两页不在本批里，保留短名。
- 分组是纯呈现件：它不存任何东西、不读 context、不自带样式，可以嵌进任何接受 `div` 级块的容器里。

## 导入

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` 以全名与 `HSettingsGroup` 别名从 Vue barrel 导出。Rust 侧 `SettingsGroup` 是一个 **`theme::` 成员**：prelude 只公布 `SettingsGroupProps`，从不公布组件。对本树编译，看起来最显然的那种拼法恰恰是失败的那种：

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope`——块通过 prelude 解析，而 prelude 只有 props 类型。
- `rsx! { theme::SettingsGroup { … } }`（或 `theme as th` 别名后跟 `th::SettingsGroup`）→ 在 `::` 处 `error: unexpected token`；块接受裸标识符，不是路径。

能编译的形式是调用路径：`hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`，在一个返回 `VNode` 的辅助函数里调用，再把该辅助函数作为元素的 `{expr}` 子节点嵌入。注意每个示例顶部通配的 `use hikari_components::*;` 赢不了后写的 `use`，所以没有别的东西能修好那两种失败拼法。

## 一张带标题的卡片

`title` 是可选的。设为**非空**字符串时卡片渲染一个 `h3.hk-settings-group-title`，然后是子节点；未设或为空时根本没有标题节点——盒子仍然渲染，只是从它的第一个子节点开始。这就是整个 prop 面，而且是刻意的：组件给你卡片与标题层级，不给你里面东西的布局。

因为标题是一个 `h3`，由分组组成的设置面板在第三级有一套真实的标题大纲，这正是让读屏用户能在主题之间跳转、而不是一路 Tab 过每个控件的东西。`SettingsSub` 在 `h4` 上延续那套大纲。

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

两张卡片是同一个 `section`、同一个 `h3`，里面一段话。Rust 侧把子节点写成 `children:`，因为 tairitsu 的插槽是一个 `Element`，不是一列子节点。

## 一张无标题卡片

不设 `title`（或传空字符串）会去掉标题、保留外框。当周围的面板已经带着分区标题时——一个活动分区是 "Network" 的对话框不需要它下面每张卡片都重复那个词——或者当卡片只是一排行的归组手段而不是一个有标题的主题时，用这个形状。

空字符串与未设两种情况在两种实现里结果相同：Vue 在决定是否渲染 `h3` 时测标题的真值，而镜像按 `!text.is_empty()` 过滤。所以从变量传 `Some("")` 的宿主得到的是没有标题，而不是一个空标题，那是两种可能契约里更可预测的那个。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

这个嵌套展示了预期的层级：一张无标题卡片装着正文，外加一个有标题的子块。片段包裹是镜像堆两个兄弟节点的方式，因为 `children` 是单个 `Element`。

## 面板里的组合与镜像的差异

分组就是设置面板的构成单元。一个实用的面板读起来是：每个主题一张卡，各带一句简短引导、控件，以及控件下方需要解释的 `SettingsHint` 行；当一个主题有两拨读者时（比如代理设置与证书设置），卡片里再分子块。对话框不强制这些——它的面板插槽渲染宿主产出的任何东西——但这套词汇正是防止宿主用内联样式重新发明同样那些盒子的东西。

**[D]** 镜像在三处小地方与 Vue 不同，都有记录。有一个纯渲染器 `settings_group_node(title, children)`，导出在组件旁边，好让宿主在树外（比如给一个虚拟化列表）构建出一模一样的卡片，而不只能通过挂载。标题闸门是显式的空字符串检查而不是真值测试，所以把空字符串插进 prop 的宿主在两种语言里都得不到标题。而这个组件在两种语言里都不自带样式表；`.hk-settings-group*` 规则来自与对话框一起打包的设置样式表，这意味着一个挂了分组、却**从不**挂 `SettingsBody` 或 `SettingsDialog` 的页面拿到的是标记，不是那身衣服。

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

两张卡片按侧轨会呈现的顺序排列，第一张带一个子块与一条提示。去掉 `SettingsSub` 与 `SettingsHint` 调用，你仍然有两张有效卡片——这套词汇是可组合的，不是必需的。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**属性** — `SettingsGroup`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 卡片是带 `<h3>` 标题的真正 `<section>`，所以由分组搭建的设置面板有可导航的结构，而不是一堵行墙。无标题卡片没有标题，这也意味着它对大纲毫无贡献——只有周围标题已经点名主题时才该这样用。
- 标题文本逐字来自 `title`，section 上没有别的无障碍名称，所以标题就是读屏为这个区域宣告的东西。翻译它是宿主的事；组件里没有任何东西本地化字符串。
- 组件自己不添加 role、地标或 Tab 停靠点：它是普通块，里面可触及的一切都来自子节点（`SettingsSub` 在 `h4` 上延续大纲，提示是一个 `p`）。
- 因为卡片不带可交互表面，没有什么可获焦、也没有什么可宣告为忙碌、展开或禁用——需要那些状态的宿主放控件，不放卡片。
- `.hk-settings-group*` 样式随设置样式表到来，所以挂在设置表面之外的分组看起来像一个没有样式的 `section`——在评判一个示例的外观而不是标记之前值得知道。

## 相关组件

- [SettingsDialog](./settings-dialog.md) — 承载这些卡片的窗口与侧轨，也是发出卡片那些类所依赖的设置样式表的组件。
