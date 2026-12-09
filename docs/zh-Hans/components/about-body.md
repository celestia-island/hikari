---
title: 关于内容
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody 关于内容

`HkAboutBody` 是 [AboutModal](./about-modal.md) 里的那张品牌卡片：徽标标记、应用名与版本行、致谢句、组件版本行、许可证与链接组、法律备案信息与版权页脚。它之所以单独导出，是因为已经有外框的宿主——桌面设置面板就是常设的例子——直接挂载这个主体而不是开一扇窗口；于是那个模态框与那个面板渲染的是同一份实现，而不是会各自漂移的两份。

- 表面已经是一个面板、一个抽屉或一个 kiosk 浮层，只想要*内容*时挂载它。宿主也需要居中窗口与它的关闭机构时挂载 [AboutModal](./about-modal.md)。
- 主体不带打开状态：给它什么就画什么，它住在哪里、什么时候消失是调用方的事。
- 只想用来打开对话框的版本小片，见 [StatusBar](./status-bar.md) 的 `footer` 带——本页是卡片本身。

## 导入

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` 以这个名字、也以 `HAboutBody` 出现在 Vue barrel 里，连同它的数组所接受的 `HAbout*` 接口。Rust 侧 `AboutBody` 是一个 **`theme::` 成员**，而那个位置就是整个导入故事：prelude 公布 props 类型，而且只公布 props 类型。拿几种看似合理的大概拼法对本树编译：

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`，编译器把 `AboutModalProps` 指为最近的名字，因为 `rsx!` 块通过 prelude 解析，而 prelude 里只有 `AboutBodyProps`。
- `rsx! { theme::AboutBody { … } }` 以及 `use hikari_components::theme as th;` + `th::AboutBody` → 在 `::` 上报 `error: unexpected token`：组件块接受裸标识符，不是路径。
- 写在通配 `use hikari_components::*;` 之后的 `use` 会被遮蔽，所以晚到的导入修不好任何一种拼写。

能编译、也是这里每个围栏所用的，是**带完全限定路径的函数调用**：`hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` 放在一个返回 `VNode` 的辅助函数里，再把该辅助函数作为 `{expr}` 子节点嵌进由 `tairitsu_vdom::VElement` 构建的真实元素里。`AboutBodyProps` 类型本身在 prelude 里，所以只点名类型的宿主不需要路径。

## 身份块

卡片总是从页头开始：徽标标记——`logoSrc` 渲染带 `src` 与 `alt=""` 的 `img`，否则是一块装着 `app_name` 首字符大写形式的方块，而空名字让方块空着——然后是作为 `h2` 的应用名与版本行。版本行是本地化的 "Version" 一词加 `version`，而 `tagline` 在设置且非空时，在 `aria-hidden` 的 `·` 之后接进去。

`app_name` 与 `version` 在镜像里都默认空字符串，尽管 Vue 标它们必填，所以健忘的 Rust 宿主得到的是一个空标题而不是编译错误——两个都传。`description` 是致谢块下方居中的第二行，与页头无关。

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

只给 `description` 也能展开致谢块，即便一颗致谢都没有——闸门是 `credits.len() > 0 || description is non-empty`，所以空的 description 字符串什么都不贡献，而非空的那个自己就能渲染这个块。

## 致谢、规格行与链接

致谢行是由若干部分拼成的一句话，好让宿主逐语言措辞与排序：一部分要么是一段字面的 `text`，要么是一个 `name`，带 `href` 的 `name` 变成带该部分自己 `face` 的真实链接，不带 `href` 的 `name` 渲染为 `.s-about-modal-credit-name` 普通文本。两个字段都没有的部分在拼行之前被丢弃，而不剩任何部分的行根本不渲染。

规格卡是 `component_versions`：每个组件一行，一个标签加一个取值格。取值格装等宽的 `value`，并在设置时加一个 `meta` 调性药丸；**空的 `value` 会去掉等宽单元格**，这是给没有版本可报的组件刻意留下的形状——那一行于是读作单独一个调性药丸标签。`meta_tone` 是 `neutral`（默认）、`positive`、`caution` 或 `danger`，从不从文本推断。

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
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
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

两张卡片从同样的部分拼出同样的句子。唯一的可见差别来自镜像：仅图标的链接把品牌名印成文本（见下面的差异），这也是为什么上面的致谢名是普通文本而不是 chip，除非 `face` 要求。

## 链接、备案信息、背景与镜像的差异

`licenses` 与 `links` 在各自的原始列表非空时都渲染成一个药丸组，可见性过滤器在每个组内部生效：既没有 `label` 也没有 `icon` 的条目被丢弃，所以不会有以裸 URL 为名称、不可见却可获焦的锚点发布出去。`face` 是呈现方式——`chip`（默认，幽灵标签）、`plain`（裸文本）或 `accent`（主色的裸文本）——而无障碍名称按 `aria_label`、然后标签、然后图标的品牌名、然后裸 `href` 的顺序解析。

`footer_links` 是法律备案信息，有两种形状：`filings_as_chips` 把它们渲染为自己那个 `data-slot="filings"` 的药丸组（桌面方向），而默认渲染裸的 `.s-about-modal-footer-links` 文本行（模态框方向）。版权是无条件的：一个低饱和的 `Badge`，内容为 `© {year} {holder}`，其中持有人是 `copyright`，否则是 `app_name`。

**[D]** 镜像刻意偏离 Vue 的地方：**没有品牌字形**——打包的 lucide 集里没有 GitHub 标记，所以仅图标的链接把 "GitHub" 显示为它的文本而不是一个标记；`backdrop` 是一个 `Element`（Vue 接受工厂）并乘在一块被裁剪、指针惰性、`aria-hidden` 的兄弟层上；年份从 `platform::now_timestamp()` 经一个纯日历转换器算出，而不是 `new Date().getFullYear()`；而可见性/aria/调性规则导出为纯函数（`about_visible_links`、`about_link_aria_label`、`about_meta_tone`……），好让宿主预先算出同样的决定。还有一处不对称值得直说：`children`（宿主尾部内容，Vue 的默认插槽）在镜像里是 `Option<Element>`，追加在版权页脚之后。

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

镜像的仅图标条目把 "GitHub" 印在 Vue 会画标记的地方；其余一切——两种 chip 字面、备案信息的药丸组、版权持有人覆盖——渲染得一模一样。`backdrop` 刻意在两卡片里都没有：它是一棵装饰性子树，而它在静态快照里什么都看不见。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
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

### Rust

**属性** — `AboutBody`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 卡片以装应用名的 `h2` 开头、以带版权徽标的 `footer` 元素收尾；版本行是一个 `p`。读者可以按标题导航到身份块，而不必先听完致谢文字。
- 每个链接都是真正的 `<a href>`，带 `target="_blank"` 与 `rel="noopener noreferrer"`。有标签的链接用它的标签作名称；仅图标的链接取显式的 `aria_label`，否则取图标的品牌名；既无标签又无图标的条目被过滤掉，所以不存在只以裸 URL 为名称的可获焦目标。
- `tagline` 前面的 `·` 是 `aria-hidden` 的，所以版本行读作 "Version 0.12.3, The island console"。徽标 `img` 带 `alt=""`，字母方块是装饰文本。
- 规格卡是 `div` 行里的 `span` 标记——不是表格也不是描述列表——所以没有任何东西把它宣告为一个集合。需要把版本行作为一个组引入的宿主，应在卡片上方放自己的带标签标题，而不是依赖这些行。
- `backdrop` 设置时在裁剪、指针惰性的层里以 `aria-hidden="true"` 渲染，所以装饰画稿永远不进入无障碍树或 Tab 顺序。
- 主体本身不带地标、role 或名称：它是内容，而包住它的任何东西（对话框、设置面板）拥有地标与无障碍名称。

## 相关组件

- [AboutModal](./about-modal.md) — 挂载这个主体的居中窗口；它拥有标题、✕、浮层按下与宽度。
