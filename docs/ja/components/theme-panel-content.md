---
title: テーマパネル内容
icon: palette
component:
  layer: layer3
  group: window-desktop
  order: 651
  parent: theme-toggle
  vue: HkThemePanelContent
  rust: ThemePanelContent
---

# ThemePanelContent

`HkThemePanelContent` はテーマメニューの本体で、[ThemeToggle](./theme-toggle.md) のポップオーバーから切り出されたものです。カラーモードのストリップ、ホストのスロットを持つプリセットとカスタムのテーマ行、カスタマイズの項目、そしてその後ろの追加スロットからなります。トグルのポップオーバーとあらゆるホストの設定サーフェスがこの 1 つの実装を描画するため、theme-toggle の複合に属します。

Vue ではテーマエンジンと直接話します（`useTheme()` はシングルトンです）。そのため所有するサーフェスはスロットを供給し、2 つのイベントに反応するだけです。`request-close`（テーマが適用されたか、カスタマイズの項目が押された。ポップオーバーのホストはレイヤーを閉じ、インラインのホストは無視します）と `open-customize`（`externalCustomize` が設定されているときに押された）です。

### 使うべきとき

- ホストが自前の設定ページを所有し、テーマのコントロールをボタンの後ろではなくインラインで求めるときは、これを直接マウントします。ヘッダーのボタン 1 つで足りるなら [ThemeToggle](./theme-toggle.md) をマウントします。
- これが駆動する 2 つのモーダルにはそれぞれページがあります。[ColorSchemeDialog](./color-scheme-dialog.md)（中に [ColorSchemeEditor](./color-scheme-editor.md)）と [SolarLocationEditor](./solar-location-editor.md) です。かつてパネルにあった日照位置のカードは [SolarLocationSetting](./solar-location-setting.md) です。
- ダイアログはテレポートするので、これを任意のサーフェス（ドロワー、設定タブ、ポップオーバー）の中でホストするのは安全です。

## インポート

```tsx
import { HkThemePanelContent, type ThemeItemScope } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                                     // (nothing from the crate root)
use hikari_components::prelude::*;                            // ThemePanelContentProps, rsx!, VNode, Element, EventHandler
use hikari_components::theme::{ThemePanelContent, ThemeListItem, ThemeMode};
```

Rust のコンポーネントは `hikari_components::theme` の下にあります。クレートのルートはテーマプロバイダーの名前だけを再エクスポートするので、クレートのグロブもプレリュードもコンポーネントもその値の型もスコープに入れません。プレリュードにあるのは `ThemePanelContentProps` だけです。上記のブロックレベルの `use` が `rsx!` の中でコンパイルが通る**唯一**の綴りです。

- エンジンのデフォルトのインポートの下での素の `ThemePanelContent { … }` は `error[E0425]: cannot find function, tuple struct or tuple variant` `ThemePanelContent` `in this scope` になります。
- `hikari_components::theme::ThemePanelContent { … }` と `theme::ThemePanelContent { … }` はどちらも `error: unexpected token` になります。`rsx!` のコンポーネントタグは裸の識別子でなければならないからです。
- 名前付きのインポートは機能し、**値の型**も名付ける必要があります。`use` のリストに `ThemeMode` がない `current_mode: ThemeMode` は `error[E0425]: ... not found in this scope` になります。

## カラーモードのストリップ

モードのグループはライブラリの `HkTabs` のセグメントモード（「Auto」「Light」「Dark」の `radiogroup`）で、押すと `setMode` を呼びます。**自動**モードでは Light と Dark の半分がグループの統合されたセルに畳まれます。太陽か月のグリフと、`+32.5°` のように整形された現在の高度を示す、受動的に見える太陽高度のストリップです。そのストリップを押すと、自動が現在解決している側（昼 → ライト、夜 → ダーク）で手動に落ちるので、別個の「解決」の手順は決してありません。Light と Dark の選択肢は自動モードでも意図的に有効なままです。統合されたセルを描画できない劣化経路では、押下が依然として自動から抜け出さなければならないからです。

末尾の表示は Rust 側では純粋な関数です。`altitude_deg` はプロップとして届き、`format_solar_altitude` が ECMAScript の `toFixed(1)` の丸め（最も近い 10 分の 1、同距離なら大きい方）を行います。これは Rust 自身の `{:.1}` では明確にありません。60 秒の再ティックのタイマーと 700 ms の押下デバウンスはホストのランタイムの関心事で、状態を持たないミラーはどちらも所有しません。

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

## テーマの行、カスタマイズの項目、追加分

各テーマは標準のリスト行（`role="listitem"`、`tabindex="0"`、アクティブなものに `aria-current`）で、ボタンではありません。選択は行の塗りとそのクリック/Enter の契約です。カスタムの行は標準のアクションレーンに組み込みの削除を伴い、`rows` のリストは `role="list"` のコンテナで包まれるので、行の構造が支援技術に正しく読まれます。カスタマイズの項目はリストの末尾の標準のコンパクトな追加タイルで、`menu-extra` はパネルの後に描画されます。

3 つのスコープ付きスロットが行の構造をカスタマイズします。`item-leading` はすべての行の固定のアイコンセルに描画され、`item-name-suffix` は（カタログで解決された）名前の直後にインラインで描画され、`item-trailing` は控えめな末尾の内容を描画します。表示名はまずテーマ自身の `nameI18n` のマップで、次に `t()` で解決され、メッセージキーでないものは生の文字列にフォールバックします。

`[D]` スロットのペイロードは 1 つのフィールドだけ異なります。Vue の `ThemeItemScope` は `preset`（解決されたプリセットまたはカスタムスキーム）を運び、Rust の `ThemeItemScope` は `id` / `name` / `is_custom` だけを運びます。レンダーごとに行ごとにスキーム全体をクローンする消費者がいなかったという理由です。`itemActions` はどちらの側でもスロットではなくコールバックのプロップです。スロットの戻り値は vnode に正規化され、素のアクションオブジェクトは途中で破壊されてしまうからです。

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

## 駆動する 2 つのモーダル

`externalCustomize` はカスタマイズの項目を、組み込みの [ColorSchemeDialog](./color-scheme-dialog.md) とホスト自身のサーフェスの間で切り替えます。設定すると、項目は `request-close` を emit し、次に `open-customize` を emit して、内部のダイアログはまったく描画されません。解除すると、項目を押すとダイアログが開き、それを確定すると Vue では `addCustomTheme` と `setTheme` を呼び出して `update:scheme` を emit します（Rust では `on_scheme_update`）。テーマの適用はホスト側にとどまります。

`solarEditor` は太陽時計の項目の電池込みの形です。**自動**の選択肢にホバーで現れる「⋯」のアクションと右クリックのメニュー項目が加わり、どちらも [SolarLocationEditor](./solar-location-editor.md) を開き、パネルはエディターが戦略を適用した後に `solar-applied` を emit します。自動モードの外では、項目は灰色になるのではなく丸ごと隠されます。太陽時計は自動のときにだけテーマを駆動するので、恒久的に死んだアフォーダンスは何もないより悪いからです。

`[D]` Vue は両方の開いたフラグをローカルの ref（`schemeDialogOpen`、`solarEditorOpen`）として保ち、開くたびにエンジンからドラフトを再初期化しますが、ミラーは制御されます。ダイアログの開いた状態、そのドラフト、編集されたモード、ダークとライトのトークンの表、名前、公開されたピッカーはすべて `scheme_*` のプロップとして届き、対応する `on_scheme_*` のチャネルから出ていきます。したがって再初期化は、それらのプロップを所有するホストの仕事です。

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

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `externalCustomize` | `Boolean` | `false` | — |
| `itemActions` | <code>Function as PropType&lt;(scope: ThemeItemScope) =&gt; HkListRowAction[] &#124; undefined&gt;</code> | `undefined` | — |
| `solarEditor` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:scheme` | `HCustomTheme` |
| `open-customize` | — |
| `request-close` | — |
| `solar-applied` | — |

### Rust

**プロップ** — `ThemePanelContent`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- モードのグループは `role="radio"` で `aria-checked` を運ぶトリガーを持つ `radiogroup` です。Rust のミラーは Vue が省くアクセシブル名（**「Color mode」**）を加えます。名前のない radiogroup こそタブの契約が防ぐべきものだという理由です。Vue とバイト単位で同じ DOM を必要とするホストは、その名前を失います。
- ストリップはロービング tabindex を運びます。アクティブなトリガーがグループの唯一の Tab 停止点で、他は `-1` で矢印キーで到達できます。統合された高度のセルは `aria-label` と `title`（「Auto follows the sun altitude. Press to switch to manual」）を持つ本物の `<button>` なので、数字以外に目に見えるラベルがなくても到達でき、自己記述的です。
- テーマの行は `role="list"` の中の `role="listitem"` で、適用済みのテーマに `aria-current="true"` が付き、すべての行が Tab 停止点です。それらはボタンでは**ありません**。Enter/Space の同等性は Vue のリスト行の keydown ハンドラーにあり、`[D]` Rust のミラーはそのキーボードの橋渡しなしにクリック可能な div を描画するので、Rust 専用のホストは自分で Enter を配線しなければなりません。
- アクションレーンは名前付きのツールバー（Vue: `hikari::theme.rowActionsLabel`、Rust: 「Row actions」）で、各ボタンが独自の `aria-label` と `title` を運びます。レーンはホバーか focus-within で現れます。`[D]` Rust のミラーには `matchMedia` がないので Vue 版のタッチ用「⋯」メニューはミラーされず、タッチのシェルは独自のフォーカスの橋渡しでレーンを現します。
- カスタムテーマの削除は `data-danger` で印を付けられます。Rust のミラーのホストアクションは title/aria だけのボタンとして描画されます。クレートにまだツールチップのミラーがないからです。組み込みの削除ボタンはそちら側では空で描画されます。
- カスタマイズの項目は本物の `<button>`（追加タイル）で、そのテキストがアクセシブル名です。それが開くモーダルはどちらも名前付きのダイアログです。[ColorSchemeDialog](./color-scheme-dialog.md) と [SolarLocationEditor](./solar-location-editor.md) を参照してください。

## 関連コンポーネント

- [ThemeToggle](./theme-toggle.md) — この内容をデフォルトでマウントする、ヘッダーのトリガーとポップオーバーの外装です。
