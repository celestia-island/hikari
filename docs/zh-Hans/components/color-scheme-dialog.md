---
title: 配色方案对话框
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog 配色方案对话框

`HColorSchemeDialog` 是"编辑配色方案"模态框：一层薄包裹，只管窗口装饰——标题、Decline / Save 页脚，以及 打开 → 重新播种 → 保存 的生命周期——包在 [ColorSchemeEditor](./color-scheme-editor.md) 外面，后者才是 token 表单本身。它属于 theme-toggle 组合件，因为面板从其自定义入口打开它。

确认时发出携带 `HCustomTheme`（结构上是一个 `CustomThemePreset`）的 `confirm`；调用方用 `useTheme().addCustomTheme()` 持久化它，并用 `setTheme()` 应用它。对话框自己从不应用主题。

### 何时使用

- [ThemePanelContent](./theme-panel-content.md) 里的自定义入口是正常入口；只有当宿主有自己的"新建配色方案"可供性时才直接挂载它。
- 想让表单住在自己抽屉或标签页里的宿主跳过这层包裹，直接挂载 [ColorSchemeEditor](./color-scheme-editor.md)。
- 窗口背后的外框是本库共享的模态框——[Modal](./modal.md)——所以焦点陷阱、Escape 处理与窗口栈是它的契约，不是本页的。

## 导入

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Rust 组件是 `ColorSchemeDialog(ColorSchemeDialogProps { … })`，声明在 `hikari_components::theme`。crate 根只重新导出主题提供者的名字、prelude 只带 props 类型，所以块级 `use` 又一次是 `rsx!` 里唯一能编译的拼写：裸标签是 `error[E0425]: cannot find function, tuple struct or tuple variant`，而 `theme::ColorSchemeDialog { … }` 与 `hikari_components::theme::ColorSchemeDialog { … }` 都是 `error: unexpected token`，因为组件标签必须是裸标识符。`ColorSchemeDialogProps` 在 prelude 里，而载荷类型 `CustomTheme` 由对话框重新导出，就像 Vue 从它那里重新导出 `HCustomTheme`。

## 生命周期：打开、重新播种、保存

打开由 `modelValue` 控制（Vue 侧必填）。每次它从关到开，Vue 都调用编辑器的 `reset()`，所以表单反映当前生效模式与当前预填值——`initialDark`、`initialLight` 与 `initialGroups`，各自回退到出厂默认预设的配色方案与注册表的组默认值。关闭**不**重置；下一次打开才重置。

保存向编辑器要它的草稿（`getDraft()`），把它作为 `confirm` 发出，然后关闭自己（`update:modelValue(false)`），按这个顺序。如果编辑器的 ref 不在，`handleConfirm` 直接返回，既不发出也不关闭——除非编辑器挂载失败，否则这只是真实存在的边缘情形。

`[D]` Rust 镜像端到端受控：没有内部草稿可读，所以 Save 载荷就是 `draft` **prop**——宿主从编辑器变更流拼装出的快照——而每个编辑器意图（`on_token_change`、`on_mode_change`、`on_name_change`、`on_picker_open_change`）都原样转发。打开时重新播种的 watch 是宿主的；纯的那一半是 `color_scheme_editor::scheme_editor_reset`，id 拼写辅助函数是 `color_scheme_editor::custom_theme_id`。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog modelValue onUpdate:modelValue={() => {}} onConfirm={() => {}} />
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog { open: true, theme_name: "Dusk".to_string() }
    }
}
```

## 外框、标题与页脚

窗口用共享模态框外框，标题是 "Edit scheme"，宽度 `36rem`；手机上这个外框像其他模态框一样停靠成底部抽屉。页脚恰好两个动作——**Decline**（次要）与 **Save**（主要），按这个顺序。Vue 里两者都从 i18n 键 `hikari::protocol.decline` 与 `hikari::theme.save` 内联构建；Rust 镜像里这一对来自纯函数 `color_scheme_dialog_footer_spec`，好让测试不去翻渲染树就能钉住顺序与变体。

`[D]` 两处改名遵循同一个模式：Vue 的 prop 是 `modelValue`，而 Rust 取 `open`；关闭在 Rust 侧是一条通道——`on_open_change(bool)`——Decline、Save、✕、浮层按下与 Escape 都汇入其中，而 Vue 从所有这些发出 `update:modelValue`，外加一个单独的 `confirm`。

Rust 外框就地渲染而不是传送，所以把它挂进被裁剪容器里的宿主会把窗口裁掉；Vue 传送到 body。那是 [Modal](./modal.md) 记录的同一处差异。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HColorSchemeDialog
      modelValue
      onUpdate:modelValue={() => {}}
      onConfirm={() => {}}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeDialog;
rsx! {
    div { style: "width:420px",
        ColorSchemeDialog {
            open: true,
            show_name: false,
            theme_name: "Dusk".to_string(),
        }
    }
}
```

## 预填值与草稿携带什么

预填值是普通 token 表（Vue 里 `ThemeSchemeTokens`，Rust 里 `SchemeTokens`）加上扩展组映射。有两类槽位刻意可选、两侧也都按可选对待：实心底上的内容色（`onSolidText`、`onSolidIcon`）与逐调性的墨色（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）。省略它们的预填值会重置为白色（内容）或回到填充色自己的判断（墨色），而不是在编辑器里留下过期的值。

一次 Save 产出的草稿携带 `id`、`name`、一个可选的逐语言 `nameI18n` 映射、深浅两套 token 表，以及——只在注册了扩展组时——一张带各组槽位的 `groups` 表。Vue 的编辑器把 id 铸成 `custom-theme-${Date.now()}`；需要稳定 id 的宿主应在确认之后覆盖它。

`[D]` 那些 `initial*` props 没有 Rust 对应物：镜像改为接受**活**的 `dark`、`light` 与 `theme_name`，外加 `show_name` 与展开中的选择器。想要 Vue 那种"每次打开都是一张白纸"的宿主，在翻转 `open` 时传新的 props。

```hikari tsx
import { HColorSchemeDialog } from "@celestia-island/hikari";

export default () => (
  <HColorSchemeDialog
    modelValue
    onUpdate:modelValue={() => {}}
    onConfirm={(theme) => { void theme.id; }}
  />
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**属性** — `ColorSchemeDialog`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required there). |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the nested editor edits. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft. |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft. |
| `theme_name` | `String` | `""` | The scheme name field value. |
| `show_name` | `bool` | `true` | Render the editor's built-in name input (Vue: `showName`). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The editor's currently disclosed picker. |
| `draft` | `CustomTheme` | `CustomTheme::default()` | The Save payload — the host-assembled draft snapshot (Vue: `getDraft()`; see the header delta). |
| `children` | `Element` | `(empty)` | Host extension-group panels for the nested editor. |
| `on_confirm` | `Option<EventHandler<CustomTheme>>` | `None` | Fired with the draft on Save, then the dialog asks to close (Vue: `confirm` + `update:modelValue(false)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state (Vue: `update:modelValue`) — Decline, Save, ✕, overlay click and Esc all funnel here as `false` through the modal's own close channel. |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit, forwarded to the editor (host-held draft). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press, forwarded. |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input, forwarded. |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press, forwarded. |

<!-- api:end -->

## 无障碍

- 模态框是 `role="dialog"`，带 `aria-modal="true"` 与取自标题的名称 **"Edit scheme"**，所以读屏用户不必读表单就知道自己落在哪个面。
- 焦点陷阱、Escape 键与关闭时的焦点归还都是共享模态框外框的契约（见 [Modal](./modal.md)）；Rust 外框带了属性与 `tabindex="-1"`，但**没有陷阱、没有焦点管理**，所以仅 Rust 的宿主得自己放置并恢复焦点。
- 两个页脚动作都是带可见文本（"Decline"、"Save"）的真按钮，所以都不依赖图标名；Save 是主要变体，那同时也是视觉上的顺序提示。
- 主体是外框内的滚动区域；很长的扩展组表单仍在窗口内滚动，而不是长出视口。Rust 镜像共享外框，所以同样成立，但编辑器内部的展开控件在那边归宿主自己。
- 里面的颜色控件是带标签的选择器——每块色票带组合 token 名与取值的 `aria-label`（例如 "Primary #000000"），模式条是带名称的 `radiogroup`（"Editing palette"）。逐控件的事实见 [ColorSchemeEditor](./color-scheme-editor.md)。

## 相关组件

- [ColorSchemeEditor](./color-scheme-editor.md) — 这个对话框包住的 token 表单，也是宿主拥有窗口时该挂载的组件。
