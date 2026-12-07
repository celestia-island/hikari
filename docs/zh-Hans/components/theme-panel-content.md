---
title: 主题面板内容
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent 主题面板内容

`HkThemePanelContent` 是主题菜单的主体，从 [ThemeToggle](./theme-toggle.md) 的弹出层里拆出来：颜色模式条、带宿主插槽的预设与自定义主题行、自定义入口，以及它之后的额外插槽。它属于 theme-toggle 组合件，因为切换器的弹出层与每个宿主设置面渲染的都是这一份实现。

在 Vue 里它自己与主题引擎说话——`useTheme()` 是单例——所以拥有它的表面只提供插槽并响应两个事件：`request-close`（应用了某个主题，或按了自定义入口；弹出层宿主关掉它的层，内联宿主忽略它）与 `open-customize`（设了 `externalCustomize` 时按下）。

### 何时使用

- 宿主拥有自己的设置页、想把主题控件内联而不是藏在按钮后面时，直接挂载它；一个页头按钮就够时挂载 [ThemeToggle](./theme-toggle.md)。
- 它驱动的两个模态框各有页面：[ColorSchemeDialog](./color-scheme-dialog.md)（内含 [ColorSchemeEditor](./color-scheme-editor.md)）与 [SolarLocationEditor](./solar-location-editor.md)。过去住在面板里的日照卡片是 [SolarLocationSetting](./solar-location-setting.md)。
- 因为对话框会传送，把它托管在任何表面里——抽屉、设置标签页、弹出层——都是安全的。

## 导入

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

Rust 组件住在 `hikari_components::theme` 下。crate 根只重新导出主题提供者的名字，所以 crate 的 glob 与 prelude 都不能把组件或它的值类型带入作用域；只有 `ThemePanelContentProps` 在 prelude 里。上面那句块级 `use` 是 `rsx!` 里**唯一**能编译的拼写：

- 在引擎默认导入下裸写 `ThemePanelContent { … }` 是 `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope`；
- `hikari_components::theme::ThemePanelContent { … }` 与 `theme::ThemePanelContent { … }` 都是 `error: unexpected token`，因为 `rsx!` 里的组件标签必须是裸标识符；
- 具名导入可行，而且它还必须点名**值类型**：`current_mode: ThemeMode` 而 `use` 列表里没有 `ThemeMode`，就是 `error[E0425]: ... not found in this scope`。

## 颜色模式条

模式组是本库 `HkTabs` 的分段模式——一个由 "Auto"、"Light" 与 "Dark" 组成的 `radiogroup`——按下其一即调用 `setMode`。**自动**模式下 Light 与 Dark 两半塌进组的合并单元格：一条看起来被动的太阳高度条，显示太阳或月亮字形，以及格式如 `+32.5°` 的当前高度。按下那条会落到自动当前解析到的那一侧的手动模式（白天 → 浅色，夜间 → 深色），所以永远没有单独的"解析"步骤。Light 与 Dark 选项在自动模式下**刻意保持启用**：在合并单元格无法渲染的降级路径上，一次按下必须仍能退出自动模式。

尾部读数是 Rust 侧的纯函数。`altitude_deg` 以 prop 抵达，`format_solar_altitude` 做 ECMAScript 的 `toFixed(1)` 舍入——就近到十分位，平局向更大的十分位——它明确**不是** Rust 自己的 `{:.1}`。60 秒重计时定时器与 700 ms 按下防抖是宿主运行时的事；无状态镜像两样都不持有。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent onRequest-close={() => {}} />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::System, altitude_deg: 32.46 }
    }
}
```

## 主题行、自定义入口与额外内容

每个主题是一行标准列表行（`role="listitem"`、`tabindex="0"`、活动项带 `aria-current`），不是按钮：选中就是这一行的底色加它的点击/Enter 契约。自定义行在标准动作道上带内置删除；`rows` 列表包在一个 `role="list"` 容器里，好让行解剖结构被辅助技术正确读出。自定义入口是列表末尾标准紧凑的添加块，而 `menu-extra` 渲染在面板之后。

三个作用域插槽定制行的解剖：`item-leading` 渲染在每个行固定的图标单元格里，`item-name-suffix` 紧跟在（目录解析后的）名字后面内联渲染，`item-trailing` 渲染安静的尾部内容。显示名先经主题自己的 `nameI18n` 映射解析，再经 `t()`，后者对任何不是消息键的东西回退到原始字符串。

`[D]` 插槽载荷差一个字段：Vue 的 `ThemeItemScope` 带 `preset`（解析后的预设或自定义配色方案）；Rust 的 `ThemeItemScope` 只带 `id` / `name` / `is_custom`，理由是每次渲染为每一行克隆一整套配色方案并没有消费者。`itemActions` 在两侧都是回调 prop 而不是插槽——插槽返回值会被规范成 vnode，那些普通动作对象会在路上被毁掉。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      v-slots={{
        "item-name-suffix": () => <Plus size={12} />,
        "menu-extra": () => <p>Display scale lives here.</p>,
      }}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemeListItem, ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent {
            current_mode: ThemeMode::System,
            themes: vec![
                ThemeListItem { id: "default".to_string(), name: "Default".to_string(), is_custom: false },
                ThemeListItem { id: "custom-1".to_string(), name: "Dusk".to_string(), is_custom: true },
            ],
            current_theme: "default".to_string(),
            altitude_deg: 32.46,
        }
    }
}
```

## 它驱动的两个模态框

`externalCustomize` 在自定义入口上切换内置的 [ColorSchemeDialog](./color-scheme-dialog.md) 与宿主自己的表面：设上时，入口发出 `request-close` 然后 `open-customize`，内部对话框根本不渲染。清掉时，按入口打开对话框；确认它时在 Vue 里调用 `addCustomTheme` 与 `setTheme` 并发出 `update:scheme`（Rust：`on_scheme_update`）——应用主题仍归宿主。

`solarEditor` 是太阳时钟入口的"自带电池"形态：**自动**选项获得一个悬停才露出的 "⋯" 动作加一个右键菜单项，两者都打开 [SolarLocationEditor](./solar-location-editor.md)，而面板在编辑器应用了策略之后发出 `solar-applied`。自动模式之外，这个入口被直接隐藏而不是置灰——太阳时钟只在自动模式下驱动主题，所以一个永久死掉的可供性比没有更糟。

`[D]` Vue 把两个打开标志留作本地 ref（`schemeDialogOpen`、`solarEditorOpen`），并在每次打开时从引擎重新播种草稿；镜像受控，所以对话框的打开状态、草稿、编辑中的模式、深浅两套 token 表、名字与展开的选择器都以 `scheme_*` props 抵达，并经对应的 `on_scheme_*` 通道离开。因此重新播种属于拥有那些 props 的宿主。

```hikari tsx
import { HkThemePanelContent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { width: "320px" };

export default () => (
  <div style={panel}>
    <HkThemePanelContent
      solarEditor
      externalCustomize
      onOpen-customize={() => {}}
      onSolar-applied={() => {}}
      onRequest-close={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ThemePanelContent, ThemeMode};
rsx! {
    div { style: "width:320px",
        ThemePanelContent { current_mode: ThemeMode::Light, altitude_deg: -12.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**属性** — `ThemePanelContent`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `current_mode` | `ThemeMode` | `ThemeMode::System` | The stored color mode (Vue: `useTheme().currentMode`). |
| `effective_mode` | `SchemeMode` | `SchemeMode::Dark` | The side auto currently resolves to (Vue: `effectiveMode`). |
| `altitude_deg` | `f64` | `0.0` | The solar altitude in degrees, live from the host clock (the readout itself is pure — see `format_solar_altitude`). |
| `themes` | `Vec<ThemeListItem>` | `Vec::new()` | The full theme list (Vue: `allThemeList`). |
| `current_theme` | `String` | `""` | The applied theme id (Vue: `currentTheme`). |
| `external_customize` | `bool` | `false` | The host owns the customization surface (Vue: `externalCustomize`). |
| `scheme_dialog_open` | `bool` | `false` | The built-in dialog's open state (Vue: the internal `schemeDialogOpen` ref, externalized — see the header delta). |
| `scheme_draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload the dialog confirms with. |
| `scheme_mode` | `SchemeMode` | `SchemeMode::Dark` | The dialog's editor pass-through (see the dialog file). |
| `scheme_dark` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_light` | `SchemeTokens` | `SchemeTokens::default()` | — |
| `scheme_name` | `String` | `""` | — |
| `scheme_open_picker` | `Option<SchemeEditKey>` | `None` | — |
| `mode_extra` | `Option<Element>` | `None` | Host strip directly under the mode group (Vue: `mode-extra`). |
| `item_leading` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row leading cell (Vue: `item-leading`); renders for EVERY row. |
| `item_name_suffix` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row inline mark right after the name (Vue: `item-name-suffix`). |
| `item_trailing` | `Option<Callback<ThemeItemScope, Element>>` | `None` | Per-row trailing column (Vue: `item-trailing`); quiet CONTENT — suppresses the built-in delete lane, and clicks inside stop at the column. |
| `item_actions` | `Option<Callback<ThemeItemScope, Vec<ThemeRowAction>>>` | `None` | Per-row option-control builder (Vue: the `itemActions` callback prop — 2026-11-13 the rows ride the standard list row and the host owns the affordances on its lane). |
| `menu_extra` | `Option<Element>` | `None` | Extra menu content after the panel (Vue: `menu-extra`). |
| `solar_editor` | `Option<SolarLocationEditorProps>` | `None` | The solar editor's props (Vue: the `solarEditor` Boolean prop plus the built-in `solarEditorOpen` ref — externalized, see the header). |
| `on_open_solar` | `Option<EventHandler<()>>` | `None` | The auto option's solar entry was pressed (Vue: `solarEditorOpen = true` — the host flips `ThemePanelContentProps::solar_editor`'s `open`). |
| `on_solar_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy tab was picked in the editor. |
| `on_solar_time_zone_change` | `Option<EventHandler<String>>` | `None` | The globe picker moved the drafted zone. |
| `on_solar_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | The hemisphere strip picked a side. |
| `on_solar_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_solar_applied` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | The editor applied a strategy (Vue: the `solar-applied` emit). |
| `on_solar_open_change` | `Option<EventHandler<bool>>` | `None` | The editor's own close channel, forwarded (Vue: the editor's `update:modelValue(false)` — the host rewrites its `solar_editor`). |
| `children` | `Element` | `(empty)` | Extension-group panels forwarded into the dialog's editor. |
| `on_mode_change` | `Option<EventHandler<ThemeMode>>` | `None` | A mode option was pressed (Vue: `setMode`). |
| `on_select_theme` | `Option<EventHandler<String>>` | `None` | A theme row was pressed (Vue: `setTheme` + `request-close` — the mirror fires `ThemePanelContentProps::on_request_close` right after this channel). |
| `on_delete_theme` | `Option<EventHandler<String>>` | `None` | A custom theme's delete was pressed (Vue: `removeCustomTheme`). |
| `on_row_action` | `Option<EventHandler<(String, String)>>` | `None` | A host action from `ThemePanelContentProps::item_actions` was pressed — `(theme_id, action_name)` (names are unique per row). |
| `on_request_close` | `Option<EventHandler<()>>` | `None` | The panel asks its surface to close (theme applied or customize pressed; a popover host closes, an inline host ignores it). |
| `on_open_customize` | `Option<EventHandler<()>>` | `None` | Customize pressed while `external_customize` (Vue: `open-customize`). |
| `on_scheme_update` | `Option<EventHandler<CustomTheme>>` | `None` | The dialog confirmed a scheme (Vue: `update:scheme` — applying it stays with the host). |
| `on_scheme_dialog_open_change` | `Option<EventHandler<bool>>` | `None` | The dialog's desired open state (Vue: the internal ref writer). |
| `on_scheme_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | The dialog editor's picker-edit channel, forwarded. |
| `on_scheme_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | The dialog editor's mode channel, forwarded. |
| `on_scheme_name_change` | `Option<EventHandler<String>>` | `None` | The dialog editor's name channel, forwarded. |
| `on_scheme_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | The dialog editor's disclosure channel, forwarded. |

<!-- api:end -->

## 无障碍

- 模式组是 `radiogroup`，`role="radio"` 触发器带 `aria-checked`；Rust 镜像多给了一个无障碍名称（**"Color mode"**），Vue 没有，理由是未命名的 radiogroup 恰恰是 tabs 契约要防的东西。需要与 Vue 逐字节相同 DOM 的宿主会失去那个名称。
- 这条模式条带轮转 tabindex：活动触发器是组的唯一 Tab 停靠点，其余为 `-1`，用方向键可达。合并的高度单元格是真正的 `<button>`，带 `aria-label` 与 `title`（"Auto follows the sun altitude. Press to switch to manual"），所以即便它除了数字之外没有可见标签，也可触及且自我说明。
- 主题行是 `role="list"` 里的 `role="listitem"`，已应用主题带 `aria-current="true"`，每一行都是停靠点。它们**不是**按钮：Enter/Space 等价性住在 Vue 的列表行 keydown 处理函数里，而 `[D]` Rust 镜像渲染的是可点击 div 却没有那座键盘桥，所以仅 Rust 的宿主得自己接 Enter。
- 动作道是带名称的工具栏（Vue：`hikari::theme.rowActionsLabel`；Rust："Row actions"），每个按钮带自己的 `aria-label` 与 `title`。动作道在悬停或 focus-within 时露出；`[D]` Rust 镜像没有 `matchMedia`，所以 Vue 版本触摸用的 "⋯" 菜单没有被镜像，触摸外壳通过自己的焦点桥露出动作道。
- 自定义主题的删除标了 `data-danger`；Rust 镜像的宿主动作渲染成只有 title/aria 的按钮，因为 crate 还没有提示镜，内置删除按钮在那边渲染为空。
- 自定义入口是真正的 `<button>`（添加块），其文本就是无障碍名称，它打开的两个模态框都是带名称的对话框——见 [ColorSchemeDialog](./color-scheme-dialog.md) 与 [SolarLocationEditor](./solar-location-editor.md)。

## 相关组件

- [ThemeToggle](./theme-toggle.md) — 默认挂载这份内容的页头触发器与弹出层装饰。
