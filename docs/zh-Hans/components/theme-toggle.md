---
title: 主题切换
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle 主题切换

`HkThemeToggle` 是页头的主题控件：一个调色板按钮，打开主题菜单。菜单主体是共享的 [ThemePanelContent](./theme-panel-content.md)——宿主在自己的设置面里内联渲染的是同一个组件——而本页只掌管触发器以及它周围弹出层的装饰。

这个切换器是一个**组合件**。它的五个子件各有自己的页面：

- [ThemePanelContent](./theme-panel-content.md) — 菜单主体：颜色模式条、主题行与自定义入口。
- [ColorSchemeDialog](./color-scheme-dialog.md) — 面板打开的"新建自定义配色方案"模态框。
- [ColorSchemeEditor](./color-scheme-editor.md) — 那个模态框里的 token 表单。
- [SolarLocationSetting](./solar-location-setting.md) — 自动模式的日照位置卡片。
- [SolarLocationEditor](./solar-location-editor.md) — 卡片与面板自动选项都会打开的策略模态框。

### 何时使用

- 页面需要一个按钮就能抵达每一个主题决策时用它：亮/暗/自动模式、预设与自定义主题，以及新建配色方案。
- 已经有自己的设置页的宿主直接取 [ThemePanelContent](./theme-panel-content.md) 并跳过这层装饰；面板在两处是同一个组件，所以弹出层与内联挂载永远不会漂移成两个样。
- 一次没有主题列表的亮/暗翻转不是这个组件——它背后有一整套主题引擎。

## 导入

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

Rust 组件是一个普通函数 `ThemeToggle(ThemeToggleProps { … })`，它的 props 类型 `ThemeToggleProps` **确实**在 prelude 里。拿不到的是组件本身：`ThemeToggle` 声明在 `hikari_components::theme` 里，而 crate 根只重新导出了主题**提供者**的名字（`ThemeProvider`、`use_theme`……）——不包括主题组件。crate 的 glob 与 prelude 都不能把它带进作用域。在那里有两种拼写不工作，而且都是错误而不是警告：

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

这是引擎自带导入下裸写的 `ThemeToggle { … }`，以及

```text
error: unexpected token
```

这是 `hikari_components::theme::ThemeToggle { … }` 与 `theme::ThemeToggle { … }`——`rsx!` 宏接受裸标识符作为组件标签，从不接受路径。唯一能编译的拼写是**围栏内的块级 `use`**，也就是下面每个 Rust 示例都带着的那句。

## 一个触发器，以及它打开什么

触发器是标准的幽灵图标按钮（`HkIconButton`，尺寸取自装饰阶梯），带调色板字形；它唯一的职责就是打开菜单——模式切换住在菜单里。它携带 `aria-haspopup="menu"`、反映菜单状态的 `aria-expanded`、来自 i18n 键 `hikari::theme.themes` 的无障碍名称（"Themes"），以及同样字符串的原生 `title`。类 `s-theme-toggle-btn` 是稳定的消费方/测试钩子，自身不带任何 CSS。

菜单是锚定到触发器的 `HPopover`：`popoverPlacement` 默认 `bottom-end`，`sheetOnMobile` 让它在移动断点以下变成带同一标题的底部抽屉。里面坐着 `HkThemePanelContent`，`externalCustomize` 与 `itemActions` 被转发，面板的 `mode-extra`、`item-leading`、`item-name-suffix`、`item-trailing` 与 `menu-extra` 插槽直接透传——切换器自己不渲染任何主题行。

`[D]` 两侧的差别在于打开状态存在哪里。Vue 保留私有的 `menuOpen` ref 并暴露 `closeMenu()`；Rust 镜像则是**受控**的：`open` 是 prop，而每个意图——触发器按下、弹出层自己的背景/Escape 关闭，以及面板的 `request-close`（应用了某个主题，或按了"Customize"）——都汇入 `on_open_change(bool)`。Rust 九件套还从触发器上去掉了 `aria-haspopup` / `aria-expanded` / `title`，因为镜像的 `IconButton` 没有属性透传；只有它的 `aria-label` 幸存。这是对 Vue 无障碍契约的一处缺陷，不是设计选择，下面「无障碍」一节会再列一次。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle />
    <span>A single palette trigger; the menu holds the mode strip and the theme list.</span>
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true }
        span { "A single palette trigger; the menu holds the mode strip and the theme list." }
    }
}
```

## 受控菜单与宿主的通道

因为 Rust 的打开状态是 prop，快照在两个方向上都是诚实的：`open: false` 时触发器单独渲染，菜单主体不在树里；`open: true` 时弹出层、面板与内置配色方案对话框都会渲染。`is_desktop` 挑选触发器在装饰阶梯上的档位（宽屏 `ghost/32`，以下 `ghost/28`）——crate 没有实时断点，所以传哪个值由宿主决定。

`anchor` 是触发器量得的矩形，类型 `PopoverAnchorRect`。Vue 把活元素 ref 交给 `HPopover`；镜像做不到，因为镜像的 `IconButton` 不带元素 id 通道，所以宿主自己测量并通过 `feedback::popover::anchor_rect_from_element_id` 传进来。没有锚点，弹出层无处指引。

每个面板意图都以更扁平的名字重新发出：`on_mode_change`、`on_select_theme`、`on_delete_theme`、`on_scheme_update`（Vue 的 `update:scheme`，在对话框自己的 Save 已经请求关闭之后触发）、`on_open_customize`，以及四个对话框编辑器通道（`on_scheme_dialog_open_change`、`on_scheme_token_change`、`on_scheme_mode_change`、`on_scheme_name_change`、`on_scheme_picker_open_change`）。应用一个主题——在 Vue 里是 `addCustomTheme` + `setTheme`——两侧都是宿主那一步。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle popoverPlacement="bottom-start" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ThemeToggle;
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle { open: false, is_desktop: true, popover_placement: PopoverPlacement::BottomStart }
    }
}
```

## 托管你自己的自定义面

`externalCustomize` 是逃生舱：设上它之后，"Customize" 入口发出 `open-customize` 并关闭菜单（就这个顺序），而不是打开内置的 [ColorSchemeDialog](./color-scheme-dialog.md)，并且内部对话框根本不渲染。Vue 组件还额外暴露 `closeMenu()`，好让活*在*菜单里的宿主内容——一个打开二级窗口的行内可供性——能收起菜单当前所处的任何形态：桌面弹出层或移动抽屉。

三个逐行插槽仍然可由宿主定制：`item-leading` 渲染在每个行固定的图标单元格里，好让名字保持对齐；`item-name-suffix` 紧跟在解析后的名字后面内联渲染；`item-trailing` 渲染安静的尾部内容（徽标、标记）。行内可供性本身住在标准动作道上；`itemActions` 是回调 **prop** 而不是插槽，因为 Vue 会把插槽返回值规范成 vnode，从而毁掉那些普通动作对象。

```hikari tsx
import { HkThemeToggle } from "@celestia-island/hikari";
import { Sun, Palette } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", width: "320px" };

export default () => (
  <div style={row}>
    <HkThemeToggle
      externalCustomize
      onOpen-customize={() => {}}
      v-slots={{
        "item-leading": () => <Palette size={14} />,
        "item-trailing": () => <Sun size={14} />,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeItemScope, ThemeToggle};

rsx! {
    div { style: "display:flex;align-items:center;gap:12px;width:320px",
        ThemeToggle {
            external_customize: true,
            item_leading: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "◆" } })),
            item_trailing: Some(Callback::new(|_scope: ThemeItemScope| rsx! { span { "☼" } })),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**属性** — `ThemeToggle`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the internal `menuOpen` ref — see the header delta). |
| `popover_placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Popover placement (Vue: `popoverPlacement`, default bottom-end). |
| `is_desktop` | `bool` | `false` | Wide-screen rung of the chrome size ladder (Vue: `useChromeActionSize`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger's measured rect, host-supplied (see the header delta). |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | — |
| `effective_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `altitude_deg` | `f64` | `0.0` | — |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | — |
| `current_theme` | `String` | `""` | — |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`) — the toggle forwards it and re-emits `open-customize`. |
| `scheme_dialog_open` | `bool` | `false` | — |
| `scheme_draft` | `crate::theme::color_scheme_editor::CustomTheme` | `crate::theme::color_scheme_editor::CustomTheme::default()` | — |
| `scheme_mode` | `crate::theme::color_scheme_editor::SchemeMode` | `SchemeMode::Dark` | — |
| `scheme_dark` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_light` | `crate::theme::color_scheme_editor::SchemeTokens` | `crate::theme::color_scheme_editor::SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<crate::theme::color_scheme_editor::SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | — |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | — |
| `menu_extra` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `solar_editor` | `Option<crate::layout::solar_location_setting::SolarLocationEditorProps>` | `None` | The solar editor, forwarded verbatim to the panel. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | The menu asks to open/close (the trigger press, the popover's own backdrop/Esc close, and the panel's request-close all funnel here). |
| `on_scheme_update` | `Option<EventHandler<crate::theme::color_scheme_editor::CustomTheme>>` | `None` | A theme was applied (Vue: `update:scheme` — re-emitted from the panel's dialog confirm). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | Mode option pressed, forwarded to the panel. |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | Theme row pressed, forwarded. |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | Custom theme delete pressed, forwarded. |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The built-in dialog's desired open state, forwarded. |
| `on_scheme_token_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeTokenEdit>>` | `None` | The dialog editor's channels, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<crate::theme::color_scheme_editor::SchemeMode>>` | `None` | — |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<crate::theme::color_scheme_editor::SchemeEditKey>>>` | `None` | — |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (host flips `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | — |
| `on_solar_hemisphere_change` | `Option<EventHandler<crate::layout::solar_location_setting::SolarHemisphere>>` | `None` | — |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | — |
| `on_solar_applied` | `Option<EventHandler<crate::layout::solar_location_setting::SolarLocationStrategy>>` | `None` | — |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 无障碍

- 触发器从 `hikari::theme.themes` 取无障碍名称（"Themes"），并且是真正的 `<button>`，所以它是一个 Tab 停靠点，用 Enter 与 Space 激活。
- Vue 给触发器标 `aria-haspopup="menu"`，让 `aria-expanded` 与打开状态同步，并把名称镜像进原生 `title`。`[D]` Rust 镜像丢掉了这三个属性——镜像的 `IconButton` 不暴露属性透传，所以只有 `aria-label` 到达 DOM。Rust 侧的菜单被宣告为一个状态永不变化的普通按钮；`theme_toggle.rs` 的文件头把这记为一处待 `IconButton` 长出属性通道后再处理的差异。
- 菜单主体是面板自己的契约，不是切换器的：它的模式条是带名称的单选组，它的主题行是 `role="listitem"` 元素，活动项带 `aria-current`，它的动作道是带名称的工具栏。见 [ThemePanelContent](./theme-panel-content.md)。
- 手机上弹出层变成带同一标题的底部抽屉，所以这个面在各类形态间保持同一个名字；没有单独的仅移动端触发器需要命名。
- Vue 的 `closeMenu()` 是程序化可供性，不是被宣告的控件：从菜单内部收起菜单的宿主得自己移动焦点，因为切换器没有接任何焦点归还。

## 相关组件

- [ThemePanelContent](./theme-panel-content.md) — 这层装饰包裹的菜单主体，也是宿主拥有自己设置面时该内联挂载的组件。
