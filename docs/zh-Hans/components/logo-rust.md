---
title: 标志（Rust 版）
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo 标志（Rust 版）

`Logo` 是Rust crate 原生组件（镜像之前的原件）：Rust crate 里最早的标志，一个普通的 `<img class="hk-logo">`，带固定高度、最大宽度与 `object-fit: contain`。它把图片地址当作唯一必填的 prop，并在外面套一个 `contain` 盒子，让宽幅文字标志和方形图标能放进同一个槽位。它让已有的 Rust 页面继续能构建；新代码应优先用 Vue 标志的镜像 `theme::logo::Logo`，见 [Logo 标志](./logo.md)。

- 尽管同名，两者**互不镜像**。本组件占着 crate 根的 `Logo` 名，只渲染一个 `<img>`；被镜像的标志是 `theme::logo::Logo`，它在锚点或 div 里渲染图片**或**占位面，带命名尺寸、点击事件和占位字形。同一个名字在两个模块里指的是两个不同的组件——而且与本 crate 的惯例相反：**旧**的那个才拿到了短名字。
- 迁移一个已经在渲染这种形状的 Rust 页面时用它；当那个页面需要页头 / 启动画面标志（命名尺寸、首字或字形占位面、`href` 链接）时，换到 `theme::logo::Logo`。
- Vue 面里的标志是 [HkLogo](./logo.md)——本组件没有自己的 Vue 形态。

## 导入

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

Rust 形式是普通函数 `Logo(LogoProps { … })`。那段 import 里有两件事是关键，且都经过编译验证：

- `use hikari_components::*;` 本来就把本组件的 `Logo` 带进来了。但围栏还会 glob import prelude，而**主题镜像**的 `LogoProps` 通过 prelude 的主题再导出一起进来，于是普通的 `Logo { … }` 块会报 `` error[E0659]: `LogoProps` is ambiguous ``。显式的 `LogoProps as LegacyLogoProps` 可以消歧。
- rsx 宏按组件标签的拼写拼出 props 名（`LegacyLogo` → `LegacyLogoProps`），并不会顺着别名找回原名——所以示例把**两个**名字一起别名，并写 `LegacyLogo { … }`。

## 高度与最大宽度

`height` 是盒子高度（像素，默认 40），`max_width` 是它的上限（默认 160）；图片被设为 `width: auto` 配 `object-fit: contain`，于是宽幅文字标志受宽度约束、竖高的标志受高度约束。两者都是数字而不是 CSS 长度——需要 2rem 盒子的宿主得传 `32`。

两个字段都会被无条件写进行内样式，所以省略它们的块得到的是 40×0（`max-width: 0`）的盒子，什么都画不出来，而不是原尺寸图片。下面的示例里每个块都写明了自己要的两个值。

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

示例用内联 `data:` 图片，页面因而不需要任何外部资产；这也是围栏自成一体的原因：每个块里出现的是同一个 URL 字面量。

## Alt 文本与宿主类

`alt` 原样写进图片。它声明的 `#[props(default = "Logo")]` 到不了调用点：`#[component]` 宏会把 `String` 参数改写成 `Option<String>` 字段，所以省略 `alt` 渲染出来的是 `alt=""`，标志等于什么都没被念出来——空 alt 的图片是装饰性的。只要标志本身有意义，就显式传名字。`class` 追加在组件自身类之后，是加一次性外边距或挂宿主钩子的出口；样式全是行内写死的，所以宿主无法用自己的类给盒子改色。

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `Logo`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**两个 `Logo` 名之间的差异。** 这张表描述的是 crate 根的组件，也就是 `component.rust: Logo` 页解析到的那个。主题镜像的字段集不同——`src: Option<String>`、`alt`、`size: LogoSize`、`href`、`onclick`——列在 [Logo 标志](./logo.md) 上。

## 注意事项

- `height` 与 `max_width` 是 `u32` 像素而不是 `Option`，所以没有「原尺寸」这种说法：最小的可用值取决于所在行高。传 `0` 合法，但那会把盒子压塌。
- `src` 是必填且不做协议检查——这一点与主题镜像不同，后者会把 `href` 过一遍库内白名单。来自服务端载荷的 `src` 由宿主自己校验。
- 盒子是行内样式（`height`、`max-width`、`width:auto`、`object-fit:contain`），想换 `fit` 方式的宿主样式表得压过行内样式，而不是改一条规则。
- 新表面优先用 Vue 标志 [HkLogo](./logo.md)：命名尺寸而不是像素、图片缺失时的占位面、带白名单的 `href` 链接，以及 `click` 事件。
- 主题镜像是 [`theme::logo::Logo`](./logo.md)；需要标志长得跟 Vue 库一样时选它。

## 无障碍

- 标志就是一个 `<img>`，名字来自 `alt`。声明里的默认值 `"Logo"` 过不了组件宏（见上面关于 `alt` 的说明），所以省略 `alt` 时渲染成空值，标志从无障碍树里消失。只要标志是告诉用户「现在看的是哪家产品」的唯一来源，就请传产品名。
- 图片地址加载失败时，浏览器会以盒子尺寸显示破图占位；这里没有任何回落面，那也是主题镜像存在的理由之一。
- 元素不可聚焦，除了图片自带的角色没有别的角色——对装饰性品牌标志这是对的，但也意味着可点击的标志必须由宿主用真正的链接或按钮包起来。

## 相关组件

- [Logo 标志](./logo.md)——Vue 标志的镜像；新页面优先使用的标志，路径 `theme::logo::Logo`。
- [HkIcon](./icon.md)——按名字取单个字形，用于非品牌的标记。
- [HkAvatar](./avatar.md)——真正带占位面的图片槽位。
