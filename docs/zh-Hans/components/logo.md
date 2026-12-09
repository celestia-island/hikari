---
title: 标志
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo 标志

`HkLogo` 是品牌标志：一个方形、带圆角的槽位，要么显示图片（`src`），要么显示占位面——`alt` 的首字符，或者当 `alt` 为空时是一块带色调填充、画着 crate 的图层字形的方块。尺寸只接受命名档位（`xs` … `xl`），从不接受像素数，所以页头、启动画面和页脚可以用同一个标志在三种尺度上出现，而不必准备三份图片资产。

- 工具栏或菜单里的第 N 个字形是 [HkIcon](./icon.md)；标志是代表产品本体的那唯一一枚。
- 点回首页的标志用 `href`：根元素变成 `<a>`，盒子不变。
- Rust 页面里有**两个**叫 `Logo` 的组件。本页是 Vue 标志的镜像，路径为 `theme::logo::Logo`，下方示例用命名 import 写明了这一点。crate 根的 `Logo` 是一个更早、互不相干的图片组件，见 [Logo 标志（Rust 版）](./logo-rust.md)；两者**互不镜像**。

## 导入

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

Rust 镜像在本页无法 import，理由值得直说，而不是糊过去。

镜像是 `theme::logo::Logo`。`theme` 对它做的是**隐式**再导出（`theme/mod.rs` 里的 `pub use logo::*;`），所以只要某个文件对 crate 根做了 glob import，`Logo` 与 `LogoProps` 就都在作用域里。rsx 宏会把一个组件块展开成 `LogoProps { … }`，而 crate 根**也**再导出了一个更早的 `LogoProps`，它属于 [Logo 标志（Rust 版）](./logo-rust.md)：在文档门禁动用的两条 glob import（`use hikari_components::*;` 加 `use hikari_components::prelude::*;`）之下，rustc 报的是 `` error[E0659]: `LogoProps` is ambiguous ``。

三条出路都对真实门禁包装做过编译验证：`theme::Logo { … }` 与 `basic::image::Logo { … }` 因宏只接受裸标识符而失败；命名 import `use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};` 能消歧 `LogoProps`，但宏随后会在组件**本地**名字旁边找 `LogoProps`，而别名 import（`Logo as ThemeLogo`）把这个期望一起改了名——于是唯一能到达镜像的写法就是普通的 `Logo`，而它正好是消歧所捕获的那个标识符。在两个 `LogoProps` 再导出之一退役之前，本页不提供 Rust 示例；镜像的渲染契约直接引自 `packages/components/src/theme/logo.rs`，真正经过编译的是 [Kbd](./kbd.md) 与 [Label](./label.md) 两页，它们的 props 结构体没有歧义。

对不做 crate 根 glob import 的应用程序，组件路径是：

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

Rust 形式是普通函数 `Logo(LogoProps { … })`；`LogoSize` 承载五档尺寸，且不在 prelude 里。

## 尺寸

五档映射到 `sizeMap` 记录：`xs` = 1.25rem，`sm` = 1.625rem，`md` = 2rem（默认），`lg` = 3.5rem，`xl` = 5rem。档位同时决定内层盒子的宽**和**高；占位面保持同样的正方形，所以把图片换成首字母面的模板不会跳动。

Vue 的解析步骤是 `sizeMap[size] ?? sizeMap.md`，未知档位（含空字符串）解析成 `md`，而不是一个缺失的长度。Rust 镜像把同一张记录写成 `LOGO_SIZE_MAP`，`logo_size_from_str` 里是同一个 `??` 守卫，另外还提供一个类型化的 `LogoSize` 枚举（`Xs`、`Sm`、`Md`、`Lg`、`Xl`）给偏好编译期形式的调用方。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## 图片或占位面

给了 `src` 时标志是 `<img class="hk-logo-img">`，尺寸由 `size` 决定，`alt` 原样写入。没给时——空字符串的 `src` 也算没给，与 Vue 的真值判断完全一致——标志是 `<div class="hk-logo-placeholder">`，用调色板的 primary 色填充：它显示 `alt` 首字符的大写形式，没有 `alt` 时显示图层字形。

Rust 镜像逐字节复现了这个分支（`has_src` 即 `src` 非空，所以 `None` 与 `Some("")` 都走占位面），包括那段行内 JSX 字形——它通过 `display:contents` 宿主上的 `dangerous_inner_html` 注入，这样 SVG 不会多出一层盒子。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

示例用内联 `data:` 图片，页面因而不需要任何外部资产。后两个展示承载名字的那个分支：首字母取 `alt` 第一个字符再大写（`"celestia"` → `C`），而完全没有 `alt` 时，占位面的可访问名回落到本地化的「Logo」一词。

## 链接

`href` 会让外层元素变成 `<a class="hk-logo">` 而不是 `<div class="hk-logo">`；两种情况下的盒子、标志与点击事件完全相同，于是「页头标志点回首页」只是一行改动。`href` 走的是库内统一的白名单（`safeHref`）：`http(s)`、`mailto`、`tel`、根相对路径、片段以及 `./` / `../` 原样通过，其余——尤其是 `javascript:`——被中和成 `#`，链接仍然可点但什么也不做。Rust 镜像复用的是同一份白名单的审计过移植（`layout::nav_item::safe_href`），而不是第二份规则副本。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## 交互

标志在盒子上任意位置被按下时抛出 `click`，带不带链接都一样。带 `href` 时按下还会跟随链接，所以拦截它的宿主必须对抛出来的事件调用 `preventDefault`。Rust 镜像通过 `onclick` 报同一个按下事件，自身不保留任何状态。这一节刻意没有 Rust 围栏——计数器是交互，静态快照无法执行它。

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

示例压住了跳转，好让计数留在页面上：按下标志是让数字加一，而不是离开当前文档。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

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

**两种写法之间的差异。** 请先读这一段，再决定信不信上面那张 Rust 表。`Logo` 是 crate 里唯一重名的名字，而 `component_api` 会把本页的 `component.rust: Logo` 解析到 crate 根 `basic/image.rs` 里的那个——也就是更早的 [Logo 标志（Rust 版）](./logo-rust.md)。所以表里列的是那个组件的字段（`src: String`、`alt`、`height`、`max_width`、`class`），不是镜像的字段。

本页所讲的 `theme::logo` 镜像吃的是另一个结构体：

| 属性 | 类型 | 默认值 |
| --- | --- | --- |
| `src` | `Option<String>` | `None`——`None` 或空串渲染占位面 |
| `alt` | `String` | `""`——图片 `alt`、占位面标签与首字母来源 |
| `size` | `LogoSize` | `LogoSize::Md`——`Xs`、`Sm`、`Md`、`Lg`、`Xl` |
| `href` | `Option<String>` | `None`——走 `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None`——原样转出宿主的按下 |

这五个字段就是镜像自身文件头所记、也是它单元测试所构造的字段；本页围栏无法真正跑它们（见[导入](#导入)），所以这张表引自 `packages/components/src/theme/logo.rs`，而不是生成物。上面那张生成表归属 [Logo 标志（Rust 版）](./logo-rust.md)。

## 无障碍

- 有图片时，标志的名字就是 `alt`。请写短——产品名或站点名，而不是一句话——因为包着它的链接会把这段文字继承成自己的链接名。
- 没有图片时，占位面带 `role="img"` 与 `aria-label`：给了 `alt` 就是 `alt`，否则是本地化的「Logo」回落。所以空 `alt` 只是触发回落，并没有让标志变成装饰；要让模板里的标志从无障碍树里消失，请干脆不渲染它。
- 首字面只显示一个大写字符，而名字仍是完整的 `alt`——屏幕阅读器读到的是「Celestia」，永远不是「C」。
- 带链接的形式是 `<a>`，因此可被 Tab 到达，样式表给它的是双环 `:focus-visible` 外框。`<div>` 形式不可聚焦；不链接的标志不该做成可点的家具，所以不要给它挂 `click` 处理当按钮用。非要它是个按钮，就用真正的 `<button>` 包起来并给按钮写名字。
- `href` 失败时会收口到 `#`——敌意或拼错的协议把标志变成一个哪也不去的惰性链接，这正是组件对不可信取值应有的失败方式。

## 相关组件

- [Logo 标志（Rust 版）](./logo-rust.md)——crate 根的 `Logo`：一个更早的图片组件，与本页的 Rust 名相同，不是它的镜像。
- [HkIcon](./icon.md)——所有非品牌标志的字形原语。
- [HkAvatar](./avatar.md)——同样有占位面思路的身份头像，尺寸按人物来。
- [EmptyState](./empty-state.md)——标志通常就坐在邀请文案上方。
