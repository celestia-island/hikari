---
title: 关于对话框
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal 关于对话框

`HkAboutModal` 是本库的版本 /「关于此构建」窗口：一个 30rem 居中的对话框，全部内容就是那张品牌卡片——一块徽标块或一张图、应用名与版本、致谢句、一张列出各组件版本的规格卡、许可证与站点链接行、法律备案信息与版权行。那张卡片是 `AboutBody`，而这个对话框不过是一个挂载它的 [Modal](./modal.md)，所以关于对话框与桌面设置面板渲染同一个主体，而不是两份会各自漂移的拷贝。

- 从菜单的「About」行、页脚的版本小片，或者每个控制台最终都会长出来的帮助按钮打开它。这个面是只读的：没有表单，只有一条出口。
- 宿主已经有自己的外框时——一个设置面板、一个 kiosk 浮层、一个抽屉——直接组合 `AboutBody`。窗口装饰、关闭路径与宽度都归 [Modal](./modal.md)；本页记录对话框自己的 props 以及那张卡片的契约。
- 打开这个窗口的版本小片不是本组件：它是页头或条带里的一个按钮，例如 [StatusBar](./status-bar.md) 的版本格。

## 导入

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal` 以全名和 `HAboutModal` 别名出现在 Vue barrel 里。Rust 镜像是一个 `theme::` 成员：它既不在 crate 根也不在 prelude 里，而围栏检查器把这一点钉得够狠，值得写出来。拿三种显而易见的大概拼法对本树编译：

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`，并提示最近的名字是 `AboutModalProps`。`rsx!` 通过 prelude 的 props 集合解析组件块，而只有 `*Props` 类型进了 prelude。
- `rsx! { theme::AboutModal { … } }`，以及 `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token`，指向 `::`。组件块接受裸**标识符**，从不接受路径。
- 晚一点的 `use hikari_components::theme::AboutBody;`（或 `AboutModal`）也赶不走 prelude：每个示例都以通配的 `use hikari_components::*;` 开头，`rsx!` 宏仍然查询 prelude 的 props 集合，而同一叶子名的第二次 `use` 会被它遮蔽。

所以围栏里的拼法是带完整路径的函数调用——`hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })`——放在一个返回 `VNode` 的辅助函数里，由 `tairitsu_vdom::VElement` 构建任何包裹，并把该辅助函数作为 `{expr}` 子节点嵌进真实元素里。`AboutModalProps` 本身*确实*在 prelude 里，所以裸写的 `AboutModalProps { … }` 形状可用；需要路径的是点名组件。

## 默认关闭，以及关闭意味着什么

`open` 是一个受控标志，默认 `false`，关闭的对话框返回空 vnode——宿主挂载一次，再翻转这个标志。内部没有任何东西管理自己的可见性，也没有命令式的 `show()`。

唯一的出口通道是 `on_open_change`：标题栏里的 ✕ 与在浮层上的按下都会以 `false` 调用它，然后宿主把 `open` 写回去。主体里什么都不发事件，而卡片里的每个链接都在新标签页打开（`target="_blank"`、`rel="noopener noreferrer"`）而不是让窗口导航——所以读一个链接永远不会有意外关掉卡片的风险。Escape 与浮层按下属于镜像的 `Modal`；完整的关闭与焦点契约见 [Modal](./modal.md)。

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

上面那张卡片是静止状态——`open` 未设，所以片段为空，屏幕上只有页面本身。接下来的 Rust 卡片传 `open: true`，展示宿主把标志写回去之后渲染出来的东西。

## 身份、致谢与规格卡

页头是固定且有顺序的：徽标标记（`logoSrc` 时为带 `alt=""` 的 `img`，否则是带应用名首字母大写的方块）、作为 `h2` 的应用名，然后是由本地化的 "Version" 一词加 `version` 拼成的版本行。`tagline` 在 `aria-hidden` 的 `·` 分隔符之后接进那一行。

致谢块在 `credits` 非空或 `description` 非空时展开，否则收起。一条致谢要么是一段字面的 `text`，要么是一个 `name`；带 `href` 的 `name` 是真正的链接，不带的则是普通的 `.s-about-modal-credit-name` span，两者都没有的部分被丢弃。规格卡每个组件一行标签/取值：`value` 渲染在等宽单元格里，`meta` 是单独一个调性药丸，而**空的 `value` 会整块去掉等宽单元格**——这就是一个没什么可报的组件读起来是一个红色的 `danger` 标签、而不是一个 `unknown` 版本字符串的方式。

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
            hikari_components::theme::AboutComponentVersion {
                label: "WebUI".to_string(),
                value: "0.12.3".to_string(),
                meta: Some("production".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
            },
            hikari_components::theme::AboutComponentVersion {
                label: "Node engine".to_string(),
                value: String::new(),
                meta: Some("not wired up".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
            },
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
那里能看到行契约的两个分支：一个版本带正向的环境药丸，一个未接好的引擎其空值去掉了等宽单元格。调性是受控值（`meta_tone`），从不从文本推断——传进 `"unknown"` 这个词的宿主会在等宽字面里得到那个词，而不是仅有标签的形状。

## 链接、备案信息与外框的差异

许可证与外部链接共用一套渲染器。每个非空列表变成一个药丸组（`data-slot="licenses"` / `"links"`），既没有 `label` 也没有 `icon` 的条目被过滤掉——这个过滤器存在的意义恰恰在于不让一个以裸 URL 为唯一名称、不可见却可获焦的锚点发布出去——而 `face` 选择呈现方式：`chip`（默认的幽灵标签）、`plain`（裸文本）或 `accent`（主色的裸文本）。无障碍名称按一个顺序解析：显式的 `aria_label`，然后是标签，然后是仅图标条目的品牌名，最后是裸 `href`。

`filings_as_chips` 把法律链接（`footer_links`）从裸的页脚文本行里挪进它们自己的 `data-slot="filings"` 药丸组；桌面面的既定方向是药丸，模态框的默认是普通行。版权页脚总是渲染为一个低饱和的 `Badge`，内容为 `© {year} {holder}`，其中持有人回退到应用名。

**[D]** Vue 对话框与 Rust 镜像之间的四处差异，都是刻意的：

- **没有品牌字形。** 打包的 lucide 集里没有 GitHub 标记，所以前导图标永远不渲染，`s-about-modal-link-has-icon` 也永不发出。仅图标的链接那时会不可见却可获焦，所以镜像把品牌*名*（"GitHub"）印成它的可见文本——与 Vue 用作无障碍名称的是同一个字符串。
- **`backdrop` 是 `Element`，不是工厂。** Vue 接受 `() => unknown`，好让这一层能重建活子树；镜像直接接受子树本身，仍然只管裁剪与指针惰性。
- **年份是经时钟转换的。** Vue 读 `new Date().getFullYear()`；镜像把 `platform::now_timestamp()` 过一个纯公历转换器，所以该值在测试下是确定性的，而在浏览器里仍然是活的。
- **标题回退来自 i18n 包。** 镜像通过 `hikari-i18n` 读 `components.hk.aboutModal.title`，而不是 Vue 的 context；外框本身是镜像的 `Modal`，这就是 `content_class`、页头插槽与窗口级材质插槽在这里缺席的原因。

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

仅图标条目把 "GitHub" 印成它的链接文本（即上面的镜像差异），同时携带 `aria-label="Project home"`；有标签的条目保留自己的文本作为无障碍名称，与 Vue 解析它们的方式完全一致。备案信息以 `filings` 药丸组出现，因为设了 `filings_as_chips`，而致谢行读起来是一整句，因为 `text` 段与名字拼在一起。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**属性** — `AboutModal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 无障碍

- 窗口是镜像的 `Modal`：`role="dialog"`、`aria-modal="true"`，以及取自标题的 `aria-label`（`title`，或本地化的 "About" 回退）。因此没有标题的对话框就没有无障碍名称——保留回退，或者传一个。
- 卡片以携带应用名的 `h2` 开头，版权在含徽标的 `footer` 元素里收尾。读屏可以跳到标题，而不必把致谢文字一路走一遍。
- 每个链接都是真正的 `<a href>`，带 `target="_blank"` 与 `rel="noopener noreferrer"`。有标签的链接由标签命名；仅图标的链接取显式的 `aria_label`，否则取品牌名；既无标签又无图标的条目在渲染前被移除，所以永远不存在可获焦的匿名目标。
- 规格卡是行标记（若干 `span`），不是表格也不是定义列表，所以没有任何东西把它宣告为一个组。需要把这些版本作为一个集合引入的宿主，应在窗口内容上方放自己的带标题的标题。
- `tagline` 分隔符是 `aria-hidden` 的，所以版本行读作 "Version 0.12.3, The island console"，而不是把那个点拼出来；徽标 `img` 带 `alt=""`，字母回退是无标签的正文文本。
- 镜像外框带 `role`、`aria-modal` 与 `tabindex="-1"`，但**没有焦点陷阱、没有焦点归还**：Rust 宿主在窗口打开时放置焦点，并在 `on_open_change(false)` 触发时把它交还给打开者。

## 相关组件

- [Modal](./modal.md) — 这个对话框包裹的窗口，也是宽度、✕、浮层按下、Escape 以及对话框所委托的焦点机构的持有者。
