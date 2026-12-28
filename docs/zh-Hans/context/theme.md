# 主题：文档上下文与字体

浏览器主题是一个文档级上下文：`initTheme` 把生效的调色板应用到 `<html>` 元素上，
`useTheme` 读写这份共享状态，`initFontContext` 则在旁边把三套字体栈写成内联变量。
每个主题表面、壁纸层与字体消费者都读同一批模块单例；没有一个持有私有副本。

## 上下文

`initTheme()` 是引导调用：模块级 latch 会注册标准 token 分组与 decor 默认值、读取
存储的模式与主题、应用主题变量并启动可见性感知的太阳时钟。`useTheme()` 返回共享的
ref 与动作：`currentTheme`、`currentMode`、`effectiveMode`（`system` 通过太阳 `period`
解析）、`geo`、`period`、`setTheme`、`setMode`、`toggleMode`、`presets`、`allThemeList`、
`customThemes`、`addCustomTheme` 与 `removeCustomTheme`。状态持久化在 `hikari-theme` 与
`hikari-theme-mode`（`THEME_MODE_STORAGE_KEY`）下；应用出的值落在 `<html data-theme>`、
`<html data-mode>` 以及一个受管理的 CSS 变量样式表块里。

`initFontContext(options?)` 是字体那一半：`useFontContext()` 返回三个共享 ref
（`sans`、`mono`、`reading`），带 setter 与 reset；默认值就是导出的 `HIKARI_FONT_SANS`、
`HIKARI_FONT_MONO` 与 `HIKARI_FONT_READING` 栈。覆盖值持久化在 `hikari-font-context` 下，
并以 `<html>` 上的内联 `--font-sans`、`--font-mono`、`--font-reading` 与
`data-font-context="on"` 生效。token 角色与 CJK 规则归 [Font Stacks](../guides/fonts.md)；
本页只拥有运行时形状。

壁纸状态是主题家族的第三条腿：`initWallpaper(config)` 引导模块 ref（`useWallpaper`、
`ensureWallpaperState`、`configureWallpaper`）、服务端主题壁纸注册表
（`registerServerThemeWallpaper`）、shader 预设注册表（`registerShaderPresets`）以及
token 分组与 decor 注册表（`registerTokenGroup`、`registerThemeDecor`、
`registerStandardThemeDecor`）。组件页拥有各个表面；上下文是它们读取的共享状态。

## 一个可运行的例子：读取文档主题

卡片读取活动的主题状态而不改动它：`currentTheme`、`currentMode`、`effectiveMode` 与
`period` 来自共享 ref，预设列表就是 `setTheme` 接受 id 的同一个对象。主题选择器里若
出现陈旧的 `currentTheme`，这里会立刻显现，因为卡片没有本地副本。

```hikari tsx
import { useTheme } from "@celestia-island/hikari";

export default {
  setup() {
    const theme = useTheme();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`theme=${theme.currentTheme.value} mode=${theme.currentMode.value} effective=${theme.effectiveMode.value}`}</p>
        <p>{`solar period=${theme.period.value} at ${theme.geo.value.lat}, ${theme.geo.value.lng}`}</p>
        <p>{`presets: ${Object.keys(theme.presets).join(", ")}`}</p>
        <p>{`custom themes: ${theme.customThemes.value.length}`}</p>
      </div>
    );
  },
};
```

卡片展示的是文档壳自己的主题而非取样：从站点开关切换主题会重渲染这一行，带上新的
`currentTheme` 与 `effectiveMode`。它绝不调用 `setTheme` 或 `setMode`；那些写入会
持久化到存储并改掉页面上的每个表面。

## 一个可运行的例子：读取字体上下文

字体卡片读取 `initFontContext` 铺好的同一批共享 ref，外加三个内建常量，宿主因此能
看出页面仍在默认值上还是已被覆盖。改字体栈属于宿主引导或显式的设置界面；卡片不调用
setter。

```hikari tsx
import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  useFontContext,
} from "@celestia-island/hikari";

export default {
  setup() {
    const fonts = useFontContext();
    const onDefaults = () =>
      fonts.sans.value === HIKARI_FONT_SANS &&
      fonts.mono.value === HIKARI_FONT_MONO &&
      fonts.reading.value === HIKARI_FONT_READING;
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p style={{ fontFamily: fonts.sans.value }}>{`sans: ${fonts.sans.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.mono.value }}>{`mono: ${fonts.mono.value.slice(0, 48)}…`}</p>
        <p style={{ fontFamily: fonts.reading.value }}>{`reading: ${fonts.reading.value.slice(0, 48)}…`}</p>
        <p>{`Built-in stacks: ${String(onDefaults())}`}</p>
      </div>
    );
  },
};
```

每一行都用共享 ref 绘制自己的字族，所以经字体设置界面生效的覆盖无需刷新就会出现在
渲染出来的样例里。

## Rust 侧：ThemeProvider 与 use_theme 缺口

Rust 镜像是 `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`，
由 crate 根再导出。`ThemeProviderProps` 只在 `hikari_components::theme` 导出，fence 必须
import 它才能拼出结构体字面量：`palette` prop（默认 `"hikari"`）之外还有可选的逐 token
覆盖（`primary` 到 `text_secondary`）、`component_overrides` 与 `direction`。provider
渲染一个 `div.hk-theme-provider` 包装器，在子树上携带 `data-theme` 与 `dir`。第二个 crate
`hikari-theme` 自带 `ThemeProvider { initial_palette }` —— 那是[主题系统](../system/theme.md)
记录的旧独立 provider，不是这里展示的组件 crate provider。

```hikari rust
use hikari_components::theme::{ThemeProvider, ThemeProviderProps};

rsx! {
    ThemeProvider { palette: "tairitsu".to_string(),
        div { style: "display:grid;gap:8px;padding:12px",
            span { "ThemeProvider subtree" }
            span { "data-theme=tairitsu, dir=ltr" }
        }
    }
}
```

> **Rust 缺口。** 本次 crate 构建里 `use_theme()` 会以 `ThemeContext not found`
> panic：`ThemeProvider` 通过 `use_context_provider(move || ThemeContext { ... })`
> 注册上下文，而 prelude 把 `provide_context` 别名成 `use_context_provider`，结果把
> 闭包自身存进了它自己的类型 id，而不是 `ThemeContext`。`use_layout_direction()` 则通过
> `try_consume_context` 读取并在 `None` 时退回默认值 `ltr`，不会 panic。因此 fence 只渲染
> provider 子树，把读取留空；接上读取需要先修 provider。

## 什么不属于这里

本页是 Vue 运行时文档上下文。Rust `hikari-theme` crate 教程（旧
`ThemeProvider { initial_palette }`）、其 CSS 变量表与 `ThemeContext` 形状在
[主题系统](../system/theme.md)，那里的 `initial_palette` 示例也早于组件 crate 的
`palette` prop；字体 token 规则、CJK 回退与 utility 别名在 [Font Stacks](../guides/fonts.md)；
每个调色板与选择器组件页拥有自己的 props 与 slots。组件不要调用 `initTheme`（那是引导
调用）、不要手写 `data-theme`，也不要自己从存储读 `hikari-theme`——一个上下文、
一条应用路径。

## 相关页面

- [主题系统](../system/theme.md) —— Rust `hikari-theme` crate 的 provider 与 token。
- [Font Stacks](../guides/fonts.md) —— 三枚字体 token 的角色与 CJK 规则。
- [主题装饰](../components/theme-decor.md) —— decor 注册表的组件面。
- [配色方案编辑器](../components/color-scheme-editor.md) —— 主题编辑面。
- [壁纸背景](../components/wallpaper-backdrop.md) —— 壁纸状态的组件面。
- [主题切换](../components/theme-toggle.md) —— 调用 `setTheme` 的开关。
