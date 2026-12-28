# テーマ：ドキュメントコンテキストとフォント

ブラウザのテーマは 1 つのドキュメントレベルのコンテキストです：`initTheme` が現在の
パレットを `<html>` 要素に適用し、`useTheme` がその共有状態を読み書きし、
`initFontContext` が隣り合って 3 つのフォントスタックをインライン変数として書き込みます。
テーマのあらゆるサーフェス、壁紙レイヤー、フォントの消費者は同じモジュールシングルトンを
読み、私有のコピーを持つものはありません。

## コンテキスト

`initTheme()` はブートストラップの呼び出しです：標準のトークングループとデコの既定値を
登録し、保存されたモードとテーマを読み、テーマ変数を適用し、可視性を感知する太陽時計を
始めるモジュールレベルのラッチ。`useTheme()` は共有の ref とアクションを返します：
`currentTheme`、`currentMode`、`effectiveMode`（`system` は太陽の `period` を
通じて解決）、`geo`、`period`、`setTheme`、`setMode`、`toggleMode`、`presets`、
`allThemeList`、`customThemes`、`addCustomTheme`、`removeCustomTheme` です。状態は
`hikari-theme` と `hikari-theme-mode`（`THEME_MODE_STORAGE_KEY`）の下に永続化
されます。適用された値は `<html data-theme>` と `<html data-mode>`、加えて管理された
CSS 変数のスタイルシートブロックとして着地します。

`initFontContext(options?)` はフォントの半分です：`useFontContext()` は 3 つの共有 ref
（`sans`、`mono`、`reading`）をセッターとリセット付きで返し、既定値はエクスポート
された `HIKARI_FONT_SANS`、`HIKARI_FONT_MONO`、`HIKARI_FONT_READING` の各スタック
です。上書きは `hikari-font-context` の下に永続化され、`<html>` 上のインラインの
`--font-sans`、`--font-mono`、`--font-reading` と `data-font-context="on"` と
して適用されます。トークンの役割と CJK のルールは [Font Stacks](../guides/fonts.md) に
属します。このページが所有するのは実行時の形だけです。

壁紙の状態はテーマファミリーの第 3 の脚です：`initWallpaper(config)` がモジュールの ref
（`useWallpaper`、`ensureWallpaperState`、`configureWallpaper`）、サーバーテーマの
壁紙レジストリ（`registerServerThemeWallpaper`）、シェーダーのプリセットレジストリ
（`registerShaderPresets`）、トークングループとデコのレジストリ（`registerTokenGroup`、
`registerThemeDecor`、`registerStandardThemeDecor`）をブートストラップします。
コンポーネントページが各サーフェスを所有し、コンテキストはそれらが読む共有状態です。

## 動作する例：ドキュメントのテーマを読む

カードは生きたテーマ状態を変えずに読みます：`currentTheme`、`currentMode`、
`effectiveMode`、`period` は共有 ref から来て、プリセットリストは `setTheme` が id を
受け取るのと同じオブジェクトです。テーマピッカーの中に古い `currentTheme` があれば、
カードがローカルコピーを持たないので、ここにすぐに現れます。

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

カードはサンプルではなくドキュメントシェル自身のテーマを表示します：サイトのスイッチから
テーマを変えると、その行が新しい `currentTheme` と `effectiveMode` で再描画されます。
カードは `setTheme` も `setMode` も決して呼びません。それらの書き込みはストレージに
永続化され、ページ上のあらゆるサーフェスを変えます。

## 動作する例：フォントコンテキストを読む

フォントのカードは、`initFontContext` が仕込んだ同じ共有 ref と 3 つの内蔵定数を読みます。
ホストはページがまだ既定のままなのか上書きされているのかを見て取れます。スタックの変更は
ホストのブートストラップか明示的な設定サーフェスの仕事であり、カードはセッターを呼びません。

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

各行は共有 ref から自分のフォントファミリーを描くので、フォント設定サーフェスを通じて
適用された上書きは、再読み込みなしで描かれたサンプルに反映されます。

## Rust 側：ThemeProvider と use_theme のギャップ

Rust のミラーは `hikari_components::theme::{ThemeProvider, use_theme, use_layout_direction}`
で、クレートルートから再エクスポートされています。`ThemeProviderProps` は
`hikari_components::theme` からのみエクスポートされるので、フェンスは構造体リテラルを
書くためにそれを import しなければなりません：`palette` prop（既定は `"hikari"`）に
加えて、任意のトークンごとの上書き（`primary` から `text_secondary`）、
`component_overrides`、`direction` があります。プロバイダーは `div.hk-theme-provider`
ラッパーを描き、そのサブツリーに `data-theme` と `dir` を載せます。もう 1 つのクレート
`hikari-theme` は `ThemeProvider { initial_palette }` を同梱しています——それは
[テーマシステム](../system/theme.md) にドキュメント化された古い独立プロバイダーであり、
ここに示すコンポーネントクレートのプロバイダーではありません。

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

> **Rust のギャップ。** `use_theme()` はこのクレートビルドで `ThemeContext not found`
> を出して panic します。`ThemeProvider` は `use_context_provider(move || ThemeContext { ... })`
> でコンテキストを登録しますが、prelude は `provide_context as use_context_provider` と
> 別名を付けており、クロージャを `ThemeContext` ではなく自分自身の型 id の下に保存して
> しまいます。`use_layout_direction()` は `try_consume_context` を通じて読み、
> `None` で既定値の `ltr` に劣化するので、panic しません。そのためフェンスはプロバイダーの
> サブツリーを描くだけで読み出しを省いています。読み出しを配線するには、先にプロバイダーを
> 直す必要があります。

## ここに属さないもの

このページは Vue ランタイムのドキュメントコンテキストです。Rust の `hikari-theme`
クレートのチュートリアル（古い `ThemeProvider { initial_palette }`）、その CSS 変数表と
`ThemeContext` の形は [テーマシステム](../system/theme.md) にあり、そこでの
`initial_palette` の例もコンポーネントクレートの `palette` prop より古いものです。
フォントトークンのルール、CJK のテール、ユーティリティのエイリアスは
[Font Stacks](../guides/fonts.md) にあります。各パレットとピッカーのコンポーネントページが
自分の props と slots を所有します。コンポーネントは `initTheme` を呼ばず（ブートストラップ
の呼び出しです）、`data-theme` を手書きせず、`hikari-theme` を自分でストレージから
読みません —— 1 つのコンテキスト、1 つの適用経路です。

## 関連

- [テーマシステム](../system/theme.md) —— Rust `hikari-theme` クレートのプロバイダーと
  トークン。
- [Font Stacks](../guides/fonts.md) —— 3 つのフォントトークンの役割と CJK のルール。
- [テーマ装飾](../components/theme-decor.md) —— デコレジストリのコンポーネント面。
- [カラースキームエディター](../components/color-scheme-editor.md) —— テーマ編集サーフェス。
- [壁紙バックドロップ](../components/wallpaper-backdrop.md) —— 壁紙状態のコンポーネント面。
- [テーマトグル](../components/theme-toggle.md) —— `setTheme` を呼ぶトグル。
