---
title: テーマトグル
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 650
  vue: HkThemeToggle
  rust: ThemeToggle
---

# ThemeToggle

`HkThemeToggle` はヘッダーのテーマコントロールです。テーマメニューを開く 1 つのパレットボタンです。メニューの本体は共有の [ThemePanelContent](./theme-panel-content.md) で、ホストが自前の設定サーフェスにインラインでレンダリングするのと同じコンポーネントです。このページが所有するのは、トリガーとその周りのポップオーバーの外装だけです。

このトグルは**複合**コンポーネントです。5 つの子にはそれぞれ自分のページがあります。

- [ThemePanelContent](./theme-panel-content.md) — メニューの本体で、カラーモードのストリップ、テーマの行、カスタマイズの項目です。
- [ColorSchemeDialog](./color-scheme-dialog.md) — パネルが開く「新しいカスタムスキーム」のモーダルです。
- [ColorSchemeEditor](./color-scheme-editor.md) — そのモーダルの中のトークンのフォームです。
- [SolarLocationSetting](./solar-location-setting.md) — 自動モード用の日照位置のカードです。
- [SolarLocationEditor](./solar-location-editor.md) — カードとパネルの自動の選択肢が開く戦略のモーダルです。

### 使うべきとき

- ページが、あらゆるテーマの決定に到達する 1 つのボタンを必要とするときに使います。ライト/ダーク/自動のモード、プリセットとカスタムのテーマ、そして新しいスキームの作成です。
- すでに設定ページを所有するホストは [ThemePanelContent](./theme-panel-content.md) を直接取り、この外装を省きます。パネルはどちらの場所でも同じコンポーネントなので、ポップオーバーとインラインのマウントが食い違うことはありません。
- テーマ一覧を持たない単純なライト/ダークの切り替えはこのコンポーネントではありません。その背後にはテーマエンジン全体が載っています。

## インポート

```tsx
import { HkThemeToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                       // ThemeToggle
use hikari_components::prelude::*;              // ThemeToggleProps, rsx!, VNode
use hikari_components::theme::ThemeToggle;      // needed inside `rsx!` — see below
```

Rust のコンポーネントはプレーンな関数 `ThemeToggle(ThemeToggleProps { … })` で、そのプロップの型 `ThemeToggleProps` **は**プレリュードにあります。到達できないのはコンポーネント自身です。`ThemeToggle` は `hikari_components::theme` で宣言され、クレートのルートはテーマの*プロバイダー*の名前（`ThemeProvider`、`use_theme` など）だけを再エクスポートし、テーマのコンポーネントは再エクスポートしません。クレートのグロブもプレリュードも、それをスコープに入れません。そこでは 2 つの綴りが機能せず、どちらも警告ではなくエラーになります。

```text
error[E0425]: cannot find function, tuple struct or tuple variant `ThemeToggle` in this scope
```

エンジン自身のインポートの下での素の `ThemeToggle { … }` がそうであり、

```text
error: unexpected token
```

`hikari_components::theme::ThemeToggle { … }` と `theme::ThemeToggle { … }` もそうです。`rsx!` マクロはコンポーネントのタグとして裸の識別子を受け取り、パスは決して受け取りません。コンパイルが通る唯一の綴りは、**フェンス内のブロックレベルの `use`** で、以下のすべての Rust の例がそれを伴っています。

## 1 つのトリガーと、それが開くもの

トリガーは標準のゴーストアイコンボタン（`HkIconButton`、サイズは外装のラダーから）で、パレットのグリフを持ちます。その唯一の仕事はメニューを開くことで、モードの切り替えはメニューの中にあります。`aria-haspopup="menu"`、メニューの状態を反映する `aria-expanded`、i18n キー `hikari::theme.themes`（「Themes」）からのアクセシブル名、そして同じ文字列をネイティブの `title` として持ちます。クラス `s-theme-toggle-btn` は安定した消費者/テスト用のフックで、独自の CSS を持ちません。

メニューはトリガーにアンカーされた `HPopover` です。`popoverPlacement` のデフォルトは `bottom-end` で、`sheetOnMobile` はモバイルのブレークポイント未満でそれを同じタイトルのボトムシートに変えます。中には `HkThemePanelContent` が座り、`externalCustomize` と `itemActions` が転送され、パネルの `mode-extra`、`item-leading`、`item-name-suffix`、`item-trailing`、`menu-extra` のスロットがそのまま渡されます。トグルはテーマの行を自分で 1 つも描画しません。

`[D]` 2 つの側は開いた状態がどこに住むかで異なります。Vue はプライベートな `menuOpen` の ref を保ち `closeMenu()` を公開しますが、Rust のミラーは**制御**されます。`open` はプロップで、すべての意図（トリガーの押下、ポップオーバー自身の背景や Escape による閉じ、パネルの `request-close`（テーマが適用されたか、Customize が押された））が `on_open_change(bool)` に集約されます。また Rust の 9 つはトリガーから `aria-haspopup` / `aria-expanded` / `title` を落とします。ミラーされた `IconButton` に attrs のパススルーがないからです。残るのは `aria-label` だけです。これは設計上の選択ではなく Vue のアクセシビリティ契約に対する欠陥で、Accessibility の節でも再度挙げています。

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

## 制御されたメニューと、ホストのチャネル

Rust の開いた状態はプロップなので、スナップショットは両方向に正直です。`open: false` ではトリガーだけが描画され、メニューの本体はツリーの外にあります。`open: true` ではポップオーバー、パネル、組み込みのスキームダイアログがすべて描画されます。`is_desktop` はトリガーの外装ラダーの段（広い画面では `ghost/32`、それ未満では `ghost/28`）を選びます。クレートにライブのブレークポイントはないので、どちらの値を渡すかはホストが決めます。

`anchor` は `PopoverAnchorRect` としてのトリガーの計測済みの矩形です。Vue は `HPopover` にライブの要素の ref を渡しますが、ミラーはそれができません。ミラーされた `IconButton` に要素 ID のチャネルがないからです。そのためホストが計測し、`feedback::popover::anchor_rect_from_element_id` を通じて渡します。アンカーがなければ、ポップオーバーは指し示す先を持ちません。

パネルのすべての意図は、より平坦な名前で再 emit されます。`on_mode_change`、`on_select_theme`、`on_delete_theme`、`on_scheme_update`（Vue の `update:scheme` で、ダイアログ自身の Save がすでに閉じを求めた後に発火します）、`on_open_customize`、そして 4 つのダイアログエディターのチャネル（`on_scheme_dialog_open_change`、`on_scheme_token_change`、`on_scheme_mode_change`、`on_scheme_name_change`、`on_scheme_picker_open_change`）です。テーマの適用（Vue での `addCustomTheme` + `setTheme`）は、どちらの側でもホストの工程です。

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

## 自前のカスタマイズサーフェスをホストする

`externalCustomize` は逃げ道です。これを設定すると、「Customize」の項目は組み込みの [ColorSchemeDialog](./color-scheme-dialog.md) を開く代わりに `open-customize` を emit してメニューを閉じ（その順序で）、内部のダイアログはまったく描画されません。Vue のコンポーネントはさらに `closeMenu()` を公開するので、メニュー*の中*に住むホストの内容（2 段目のウィンドウを開く行のアフォーダンスなど）は、デスクトップのポップオーバーかモバイルのシートかに関わらず、メニューが取るどんな形も閉じられます。

行ごとの 3 つのスロットはホストがカスタマイズできるままです。`item-leading` は名前が揃うようすべての行の固定のアイコンセルに描画され、`item-name-suffix` は解決された名前の直後にインラインで描画され、`item-trailing` は控えめな末尾の内容（バッジ、印）を描画します。行のアフォーダンス自体は標準のアクションレーンにあり、`itemActions` はスロットではなくコールバックの**プロップ**です。Vue はスロットの戻り値を vnode に正規化し、素のアクションオブジェクトを破壊してしまうからです。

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

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `popoverPlacement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |

### Rust

**プロップ** — `ThemeToggle`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- トリガーは `hikari::theme.themes`（「Themes」）からアクセシブル名を得て、本物の `<button>` なので 1 つの Tab 停止点で、Enter と Space で起動します。
- Vue はトリガーに `aria-haspopup="menu"` を付け、`aria-expanded` を開いた状態と歩調を合わせ、名前をネイティブの `title` に写します。`[D]` Rust のミラーはそれら 3 つの属性をすべて落とします。ミラーされた `IconButton` は attrs のパススルーを公開しないので、DOM に届くのは `aria-label` だけです。Rust 側では、メニューは状態が決して変わらない普通のボタンとして通知されます。`theme_toggle.rs` のヘッダーは、`IconButton` が attrs のチャネルを得たときに再訪すべき差分としてこれを記録しています。
- メニューの本体はトグルではなくパネル自身の契約です。モードのストリップは名前付きの radiogroup、テーマの行はアクティブなものに `aria-current` を持つ `role="listitem"` の要素、アクションレーンは名前付きのツールバーです。[ThemePanelContent](./theme-panel-content.md) を参照してください。
- 電話ではポップオーバーが同じタイトルのボトムシートになるので、サーフェスはフォームファクターをまたいで 1 つの名前を保ちます。名前を付けるべきモバイル専用の別のトリガーはありません。
- Vue の `closeMenu()` はプログラム的なアフォーダンスであり、通知されるコントロールではありません。トリガーはフォーカスの復帰を配線しないので、内側からメニューを閉じるホストは自分でフォーカスを動かします。

## 関連コンポーネント

- [ThemePanelContent](./theme-panel-content.md) — この外装が包むメニューの本体で、ホストが自前の設定サーフェスを所有するときにインラインでマウントするコンポーネントです。
