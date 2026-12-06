---
title: 配色方案编辑器
icon: paintbrush
component:
  layer: layer3
  group: window-desktop
  order: 653
  parent: theme-toggle
  vue: HkColorSchemeEditor
  rust: ColorSchemeEditor
---

# ColorSchemeEditor 配色方案编辑器

`HkColorSchemeEditor` 是自定义配色方案表单的可编辑主体：一个带逐语言翻译的名字输入、一条选择正在编辑哪套调色板的 Dark / Light 条、七块强调色色票，以及一个"扩展颜色"区，装着品牌实底上的内容色与应用注册的任何扩展 token 组。它属于 theme-toggle 组合件，是 [ColorSchemeDialog](./color-scheme-dialog.md) 里的那张表单。

编辑器逐模式编辑七个强调 token（`primary`、`secondary`、`accent`、`success`、`error`、`warning`、`info`）；其余每个表面 token 都由它们**推导**出来。这条分界就是重点：一套配色方案是被当作一套调色板写出来的，而不是四十个互不相干的颜色。

### 何时使用

- 把它挂进 [ColorSchemeDialog](./color-scheme-dialog.md)，除非宿主拥有自己的窗口——一个设置标签页、一个抽屉、一个侧栏——那种情况下这个组件就是整张表单。
- 窗口装饰、打开 → 重新播种 → 保存 的生命周期与 `confirm` 载荷都属于那个对话框，不在这里。
- 色票控件本身是 [ColorPicker](./color-picker.md)；模式条是本库的分段 `HkTabs`。

## 导入

```tsx
import { HkColorSchemeEditor, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeEditorProps, rsx!, VNode
use hikari_components::theme::ColorSchemeEditor; // the component lives under `theme`
```

`ColorSchemeEditor(ColorSchemeEditorProps { … })` 声明在 `hikari_components::theme`；crate 根只重新导出主题提供者的名字，prelude 只带来 props 类型。在 `rsx!` 里块级 `use` 是唯一可行的拼写——裸标签会报

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ColorSchemeEditor` in this scope
```

而 `theme::ColorSchemeEditor { … }` 这样的路径形式报 `error: unexpected token`。值类型遵循同一条规矩：构建 token 表的宿主得在自己的 `use` 列表里有 `SchemeTokens`、`SchemeRgb` 与 `SchemeMode`，因为它们都不来自 prelude——不导入就写 `mode: SchemeMode::Light` 是 `error[E0433]: cannot find type` `SchemeMode` `in this scope`。

## 名字、语言翻译与模式条

`showName`（默认 true）渲染内置的名字输入，标签为 "Theme name"，占位符为 "Custom theme"。在别处拥有名字字段的宿主——编辑器上方的一个"基础"标签页——传 `showName: false`，并通过暴露的 `setThemeName()` 推值；草稿仍然携带它。

逐语言名字映射是一个单独的字段：它是一个随用户输入提交、并由本地化输入组件镜像回来的 `Record<locale, string>`。基础名字仍是与语言无关的回退；映射只添加翻译，而空条目在草稿离开前被剪掉。语言列表默认是 hikari 自己的目录（`HK_LOCALE_CATALOG`）；有应用级语言切换器的宿主传它在那边用的同一份列表。

模式条是 Dark / Light 的分段 `radiogroup`，它**不**切换应用主题：它挑的是这张表单正在编辑哪套调色板。这一点写在条下方的提示里，因为这个混淆太容易招来。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: true }
    }
}
```

## 强调 token 与推导出的表面

七块强调色色票坐在一个网格里。编辑其中任何一块都会重新推导当前模式的表面 token：`background`、`surface`、`text`、`muted`、`border`、`focusedBorder`、`selectedBackground`、`selectedText` 与 `statusBarBackground`。推导是确定性的，并且住在组件之外，所以同一套调色板永远产出同一套配色方案。

两个品牌实底上的内容色——`onSolidText`（品牌填充上的文本）与 `onSolidIcon`（图标与形状，例如开关的滑块柄）——由用户自选、从不推导。它们渲染为"扩展颜色"区的**第一组**而不是在强调行里，这是刻意的放置：它们是冷门、很少调的色，应当和其他扩展调色板待在一起。

逐调性的墨色（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）遵循一条内部规矩：默认白色，只有填充亮到需要时才用黑色，由 `solidInk` 一次定下，绝不"哪一侧赢得 WCAG 比例就用哪一侧"。已存储的墨色只要在它的填充上仍然可读就保留；一旦对比度掉到 4.5 以下，就换成内部规矩的墨色，因为一个读不清的标签不是设计选择。

`[D]` 颜色算术两侧不同。Vue 乘通道时不取整（`p.r * 0.27` 一路保持小数，直到进入 cssvar 文本）；Rust 镜像出于同样理由保留 `f64` 通道，只在选择器边界、在 `SchemeRgb::as_rgb8` 里取整。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor showName={false} initialName="Dusk" />
  </div>
);
```

```hikari rust
use hikari_components::theme::ColorSchemeEditor;
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor { show_name: false, theme_name: "Dusk".to_string() }
    }
}
```

## 扩展组

当应用注册了扩展 token 组（`registerTokenGroup` / `registerTokenGroupConfig`），该区为每组渲染一个展开面板——有子分区的组每个分区一个——槽位按 2–3 列网格排布。控件跟随槽位的种类：显示完整本地化颜色名、夹住色相的取色器，数字槽位的带单位格式化滑块，枚举槽位的分段标签条。注册表是响应式的，所以编辑器首次渲染之后才注册的组无需重新挂载就会出现。

`[D]` Rust 镜像不渲染组面板：数字滑块、枚举条与展开外壳在那边都还没有镜像，所以宿主通过 `children` 插槽、在品牌实底网格之后自己渲染它的扩展面板。Vue 在组件内计算的颜色数学辅助被抽成 Rust 侧的纯函数——`scheme_editor_reset` 用于重新播种，`custom_theme_id` 用于草稿 id——好让宿主复用完全相同的推导，而不是再写一份。

`[D]` 选择器展开在 Rust 侧是单通道的：`open_picker` 是一个 `Option<SchemeEditKey>`，按下经 `on_picker_open_change` 离开，所以同一时间只有一个面板开着。Vue 的选择器每个实例拥有一个打开标志，所以可以同时开着好几个。

```hikari tsx
import { HkColorSchemeEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const form: CSSProperties = { width: "420px" };

export default () => (
  <div style={form}>
    <HkColorSchemeEditor
      initialName="Dusk"
      localeOptions={[{ code: "en", label: "English" }, { code: "zh-Hans", label: "简体中文" }]}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ColorSchemeEditor, SchemeMode};
rsx! {
    div { style: "width:420px",
        ColorSchemeEditor {
            mode: SchemeMode::Light,
            theme_name: "Dusk".to_string(),
            show_name: true,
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
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |
| `initialName` | `String` | `""` | — |
| `initialNameI18n` | `Object as PropType<Record<string, string>>` | `undefined` | — |
| `localeOptions` | `Array as PropType<HkLocaleOption[]>` | `() => HK_LOCALE_CATALOG.map((e) => ({ code: e.code, label: e.label }))` | — |
| `showName` | `Boolean` | `true` | — |

### Rust

**属性** — `ColorSchemeEditor`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `mode` | `SchemeMode` | `SchemeMode::Dark` | Which palette the editor edits (Vue: `modeTab`, default dark) — controlled; see the header delta. |
| `dark` | `SchemeTokens` | `SchemeTokens::default()` | The live dark draft (host-held). |
| `light` | `SchemeTokens` | `SchemeTokens::default()` | The live light draft (host-held). |
| `theme_name` | `String` | `""` | The scheme name field value (Vue: `initialName` seeded `themeName`). |
| `show_name` | `bool` | `true` | Render the built-in name input (Vue: `showName`, default true). |
| `open_picker` | `Option<SchemeEditKey>` | `None` | The currently disclosed picker (single-channel disclosure; see the header delta). |
| `on_token_change` | `Option<EventHandler<SchemeTokenEdit>>` | `None` | Every picker edit (accent and on-solid alike). |
| `on_mode_change` | `Option<EventHandler<SchemeMode>>` | `None` | Mode tab press (Vue: `update:modelValue` on the segmented strip). |
| `on_name_change` | `Option<EventHandler<String>>` | `None` | Name field input (Vue: `update:modelValue` on `HInput`). |
| `on_picker_open_change` | `Option<EventHandler<Option<SchemeEditKey>>>` | `None` | Picker disclosure press (the trigger toggling a panel). |
| `children` | `Element` | `(empty)` | Host extension-group panels, rendered after the on-solid grid (Vue: one expansion panel per registered token group). |

<!-- api:end -->

## 无障碍

- 每块色票都是带标签的按钮：无障碍名称组合 token 的本地化名字与它的取值（例如 "Primary #000000"），按钮是 `aria-haspopup="dialog"`，`aria-expanded` 跟踪选择器面板。渲染自己选择器网格的宿主（Rust 的 `children` 插槽）必须带同样的名称。
- Dark / Light 条是 `radiogroup`，`role="radio"` 触发器带 `aria-checked` 与轮转 tabindex——活动那一级是组的 Tab 停靠点，其余用方向键可达。Rust 镜像把组命名为 **"Editing palette"**；那个名称说明这条是在编辑，而不是切换应用。
- 名字字段是真正的 `<label>` + `<input>` 组合，所以不需要额外的 `aria-label`。本地化名字字段同样是一个带逐语言小片菜单的带标签输入。
- 模式条下方的提示是可见的散文，不是提示气泡，所以"这些标签页挑的是你正在编辑哪套调色板"的澄清对每个用户都可得，而不只在悬停时。
- 扩展组里的数字与枚举槽位在 Rust 侧由包住控件的字段包裹命名；Vue 的 `HSlider` 把槽位标签当作 `ariaLabel`。两者都不只依赖可见的说明文字。
- Vue 的选择器面板通过自己的处理在外部按下与 Escape 时关闭；Rust 镜像把 `open_picker` 当 prop 收下并上报按下，所以关闭得由宿主接线（与 minimap 和 persistent-toast 镜像记录的同一处降级）。

## 相关组件

- [ColorSchemeDialog](./color-scheme-dialog.md) — 包住这张表单并拥有它保存生命周期的 "Edit scheme" 窗口。
