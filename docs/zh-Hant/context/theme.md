# 主題：文件上下文與字體

瀏覽器主題是一個文件級上下文：`initTheme` 把生效的調色板套用到 `<html>` 元素上，`useTheme`
讀寫這份共享狀態，而 `initFontContext` 在旁邊把三套字體堆疊寫成內聯變數。每個主題表面、
壁紙層與字體消費者都讀同一批模組單例；沒有一個持有私有副本。

## 上下文

`initTheme()` 是引導呼叫：一個模組級 latch 會註冊標準 token 分組與 decor 預設、讀取儲存
的模式與主題、套用主題變數並啟動可見性感知的太陽時鐘。`useTheme()` 回傳共享的 ref 與
動作：`currentTheme`、`currentMode`、`effectiveMode`（`system` 透過太陽 `period` 解析）、
`geo`、`period`、`setTheme`、`setMode`、`toggleMode`、`presets`、`allThemeList`、
`customThemes`、`addCustomTheme` 與 `removeCustomTheme`。狀態持久化在 `hikari-theme` 與
`hikari-theme-mode`（`THEME_MODE_STORAGE_KEY`）下；套用出的值落在 `<html data-theme>`、
`<html data-mode>` 以及一個受管理的 CSS 變數樣式表區塊。

`initFontContext(options?)` 是字體那一半：`useFontContext()` 回傳三個共享 ref（`sans`、
`mono`、`reading`），帶 setter 與 reset；預設值就是匯出的 `HIKARI_FONT_SANS`、
`HIKARI_FONT_MONO` 與 `HIKARI_FONT_READING` 堆疊。覆寫值持久化在 `hikari-font-context` 下，
並以 `<html>` 上的內聯 `--font-sans`、`--font-mono`、`--font-reading` 與
`data-font-context="on"` 生效。token 角色與 CJK 規則歸 [Font Stacks](../guides/fonts.md)；
本頁只擁有執行期形狀。

壁紙狀態是主題家族的第三條腿：`initWallpaper(config)` 引導模組 ref（`useWallpaper`、
`ensureWallpaperState`、`configureWallpaper`）、伺服器主題壁紙註冊表
（`registerServerThemeWallpaper`）、shader 預設註冊表（`registerShaderPresets`），以及
token 分組與 decor 註冊表（`registerTokenGroup`、`registerThemeDecor`、
`registerStandardThemeDecor`）。元件頁擁有各個表面；上下文是它們讀取的共享狀態。

## 一個可運作的例子：讀取文件主題

卡片讀取即時的主題狀態而不改動它：`currentTheme`、`currentMode`、`effectiveMode` 與
`period` 來自共享 ref，而預設清單就是 `setTheme` 接受 id 的同一個物件。主題選擇器裡若
出現陳舊的 `currentTheme`，這裡會立刻顯現，因為卡片沒有本地副本。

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

卡片展示的是文件殼自己的主題而非取樣：從站點開關切換主題會重新渲染這一行，帶上新的
`currentTheme` 與 `effectiveMode`。它絕不呼叫 `setTheme` 或 `setMode`；那些寫入會持久化到
儲存並改掉頁面上的每個表面。

## 一個可運作的例子：讀取字體上下文

字體卡片讀取 `initFontContext` 鋪好的同一批共享 ref，外加三個內建常數，宿主因此能看出
頁面仍在預設值上還是已被覆寫。改字體堆疊屬於宿主引導或顯式的設定表面；卡片不呼叫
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

每一行都用共享 ref 繪製自己的字族，所以經字體設定表面生效的覆寫無需重新載入就會出現在
渲染出來的樣例裡。

## Rust 側：ThemeProvider 與 use_theme 缺口

Rust 鏡像是 `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`，
由 crate 根再匯出。`ThemeProviderProps` 只在 `hikari_components::theme` 匯出，所以 fence 必須
import 它才能拼出結構體字面量：`palette` prop（預設 `"hikari"`）之外還有選填的逐 token
覆寫（`primary` 到 `text_secondary`）、`component_overrides` 與 `direction`。provider 渲染
一個 `div.hk-theme-provider` 包裝器，在子樹上攜帶 `data-theme` 與 `dir`。第二個 crate
`hikari-theme` 自帶 `ThemeProvider { initial_palette }`——那是
[主題系統](../system/theme.md) 記錄的舊獨立 provider，不是這裡展示的元件 crate provider。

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

> **Rust 缺口。** 本次 crate 建置裡 `use_theme()` 會以 `ThemeContext not found`
> panic：`ThemeProvider` 透過 `use_context_provider(move || ThemeContext { ... })`
> 註冊上下文，而 prelude 用了 `provide_context as use_context_provider` 這條別名，結果把
> 閉包自身存進了它自己的型別 id，而不是 `ThemeContext`。`use_layout_direction()` 則透過
> `try_consume_context` 讀取並在 `None` 時退回預設值 `ltr`，不會 panic。因此 fence 只
> 渲染 provider 子樹，把讀取留空；接上讀取需要先修好 provider。

## 什麼不屬於這裡

本頁是 Vue 執行期的文件上下文。Rust `hikari-theme` crate 教學（較舊的
`ThemeProvider { initial_palette }`）、其 CSS 變數表與 `ThemeContext` 形狀在
[主題系統](../system/theme.md)，那裡的 `initial_palette` 示例也早於元件 crate 的 `palette`
prop；字體 token 規則、CJK 尾部與 utility 別名在 [Font Stacks](../guides/fonts.md)；每個
調色板與選擇器元件頁擁有自己的 props 與 slots。元件不要呼叫 `initTheme`（那是引導呼叫）、
不要手寫 `data-theme`，也不要自己從儲存讀 `hikari-theme`——一個上下文、一條套用路徑。

## 相關頁面

- [主題系統](../system/theme.md) —— Rust `hikari-theme` crate 的 provider 與 token。
- [Font Stacks](../guides/fonts.md) —— 三枚字體 token 的角色與 CJK 規則。
- [主題裝飾](../components/theme-decor.md) —— decor 註冊表的表面。
- [配色方案編輯器](../components/color-scheme-editor.md) —— 主題編輯表面。
- [壁紙背景](../components/wallpaper-backdrop.md) —— 壁紙狀態的表面。
- [主題切換](../components/theme-toggle.md) —— 呼叫 `setTheme` 的開關。
