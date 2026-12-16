---
title: 主题装饰
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor 主题装饰

`HkThemeDecor` 拿一个装饰**槽位**去当前主题里解析，然后渲染那个主题——或者 `"*"` 回落项、或者 hikari 内建的地板——为它登记的东西，仅此而已。它的全部契约是*内容，绝不参与定位*：它**不渲染任何外层元素**（解析出的组件根就是你的布局看到的那个节点），也从不自己设置 `position`。

- 当页面里有一个洞、洞里装什么是主题的决定时用它——页脚里的状态托盘、一个区块占位、一层背景——这样主题就能把它填上，而不必由宿主去逐个导入每个主题的部件。
- `size` 只会转发给**声明了** `size` prop 的装饰；阶梯是契约的（`xs` / `sm` / `md` / `lg`），而默认主题的托盘只实现了 `sm` / `md` / `lg`。
- 未登记的槽位什么都不渲染——没有占位、也不抛错。「这个主题没有托盘」是一个合法状态，而且是一个安静的状态。 不过 hikari 的内置下限登记了 `placeholder.screen`、`placeholder.section`、`empty`、`divider` 和 `emergency.icon`（紧急横幅的图形——见 [EmergencyAlert](./emergency-alert.md)）。 紧急横幅还会把这个图形作为回落绘制，所以即使没有 `initTheme()` 它也在。
- 覆盖整页的壁纸是 [WallpaperBackdrop](./wallpaper-backdrop.md)，它本身就是宿主登记到 `backdrop` 槽位上的那个组件。

## 导入

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

Rust 的 `ThemeDecor` 住在 **`theme::`** 里，不在 crate 根，所以裸名字不在 prelude 的作用域内——单独写 `rsx! { ThemeDecor { … } }` 会以 ``cannot find function `ThemeDecor` in this scope``（E0425）失败。针对当前这棵树编译过四种写法：

| 写法 | 结果 |
| --- | --- |
| 只带 crate / prelude glob 的 `rsx! { ThemeDecor { … } }` | **失败**——`E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **失败**——`error: unexpected token`（`rsx!` 的标签是一个标识符，绝不是路径） |
| `use hikari_components::theme::ThemeDecor;` 再加 `rsx! { ThemeDecor { … } }` | **能编译** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` 再加裸标签 | **能编译** |

两种可行的写法都是具名导入，放在 `rsx!` 表达式**之前**、同一个块里。下面示例用的是子树那种写法（`theme::theme_decor::…`），因为这正是这两个条目实际所在的模块，而且它还会把 `ThemeDecorRecord` 一起带进来。

## 记录、解析顺序，以及 `render` 收到什么

在 Rust 一侧，一次登记就是一条 `ThemeDecorRecord`——注册表归宿主所有，作为 prop 传进来，所以组件本身是纯的：

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

解析是一条三级阶梯，而且各级保持彼此不同：先是**精确**的主题 id，然后是 `"*"` 通配，最后是 `builtin` 地板。槽位里什么都没有就解析为没有。`render` 是 `Callback<Option<String>, Element>`：它收到的是**实际生效的转发尺寸**，而属性组装（登记默认值与宿主覆盖的合并）发生在它内部——这保住了 Vue 的优先级规则：「显式的 `size` 只在目标声明了它时才落地」。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

第二个装饰就是通配那级在起作用：`theme_id: "day"` 匹配不到任何精确记录，于是解析出 `"*"` 占位项。它的 `declares_size` 是 `false`，这就是宿主被丢掉的 `size` 绝不会漏到 DOM 节点上的原因。

## 尺寸、覆盖与两条响应式轴

Vue 的 `decorProps` 是宿主覆盖，压过登记的默认值。它们与 `size` 的互动取决于目标：装饰**声明了** `size` prop 时，显式的 `size` 胜出、`decorProps.size` 被忽略；装饰**没有**声明时，显式的 `size` 被丢掉，`decorProps` 原样转发——所以 `decorProps` 里的 `size` 键会经由 Vue 的属性透传落到目标的 DOM 节点上，与那个 prop 不同。Rust 镜像保持同样的优先级，用记录上的 `declares_size` 代替 Vue 的内省（`declaresSize`）。

在 Vue 里，解析在两条轴上都响应式：切换 `useTheme().currentTheme` 会就地重新解析，首次渲染之后才落地的登记也会重新解析（`themeDecorVersion`）。只有当新主题解析出的是另一个组件时元素才会重挂载，这是 Vue 自己的 vnode 类型规则，不是本组件加的。

**[D]** Rust 镜像完全没有响应式：主题切换或迟到的登记之所以重新解析，是因为**宿主带着新 prop 重渲染**。这是已记录的差异，也正是那里注册表要作为显式 prop 传的原因。

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

第二张卡片用一行展示了空槽位契约：槽位解析为空，组件返回一个空 vnode，于是网格那一行收缩掉，而不是留下一个洞。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**属性** — `ThemeDecor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## 无障碍

- 组件不渲染自己的任何元素，所以它不贡献角色、名字或地标——解析出的装饰是什么，辅助技术看到的就是什么。需要可访问名的装饰必须自己携带它。
- 未登记的槽位什么都不渲染：没有「空托盘」占位可供播报，也没有错误可供捕获。必须显示别的内容的宿主，给 HkThemeDecor 传一个 `fallback` 组件，未登记任何东西时它就在槽位里渲染（紧急横幅用它的地板图形这么做）。
- `size` 只转发给声明了该 prop 的装饰，所以一个尺寸设错的装饰不会在 DOM 节点上多出一个 `size="md"` 属性——这是转发规则在无障碍方面顺带买到的唯一好处。
- `backdrop` 槽位是 [WallpaperBackdrop](./wallpaper-backdrop.md) 登记的地方，而那个组件把它的根标成 `aria-hidden="true"`；登记在别的槽位上的装饰，藏起来或起名字是宿主自己的责任。
- 登记在 `backdrop` 槽位上的装饰不得挂载在一个带 transform 或 filter 的祖先之内，因为它是一层视口固定的图层。

## 相关组件

- [WallpaperBackdrop](./wallpaper-backdrop.md)——已经发运的、登记在 `backdrop` 槽位上的安装器，也是 hikari 期待宿主显式登记的那一个装饰。
