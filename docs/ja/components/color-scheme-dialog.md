---
title: カラースキームダイアログ
icon: swatch-book
component:
  layer: layer3
  group: window-desktop
  order: 652
  parent: theme-toggle
  vue: HColorSchemeDialog
  rust: ColorSchemeDialog
---

# ColorSchemeDialog

`HColorSchemeDialog` は「スキームを編集」のモーダルです。ウィンドウの外装（タイトル、Decline / Save のフッター、開く → 再初期化 → 保存のライフサイクル）だけを所有する薄いラッパーで、トークンのフォームそのものである [ColorSchemeEditor](./color-scheme-editor.md) を囲みます。パネルがカスタマイズの項目からこれを開くため、theme-toggle の複合に属します。

確定すると `HCustomTheme`（構造的には `CustomThemePreset`）付きで `confirm` を emit します。呼び出し側はそれを `useTheme().addCustomTheme()` で永続化し、`setTheme()` で適用します。ダイアログ自身がテーマを適用することは決してありません。

### 使うべきとき

- 通常の入口は [ThemePanelContent](./theme-panel-content.md) のカスタマイズの項目です。ホストが独自の「新しいスキーム」のアフォーダンスを持つ場合に限り、これを直接マウントしてください。
- フォームを自前のドロワーやタブの中に求めるホストは、このラッパーを省いて [ColorSchemeEditor](./color-scheme-editor.md) をマウントします。
- ウィンドウの背後のフレームはライブラリ共有のモーダル（[Modal](./modal.md)）なので、フォーカスのトラップ、Escape の処理、ウィンドウのスタックはこのページではなくその契約です。

## インポート

```tsx
import { HColorSchemeDialog, type HCustomTheme } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // (nothing from the crate root)
use hikari_components::prelude::*;               // ColorSchemeDialogProps, rsx!, VNode
use hikari_components::theme::ColorSchemeDialog; // the component lives under `theme`
```

Rust のコンポーネントは `hikari_components::theme` で宣言された `ColorSchemeDialog(ColorSchemeDialogProps { … })` です。クレートのルートはテーマプロバイダーの名前だけを、プレリュードはプロップの型だけを再エクスポートするので、ブロックレベルの `use` がここでも `rsx!` の中でコンパイルが通る唯一の綴りです。裸のタグは `error[E0425]: cannot find function, tuple struct or tuple variant` になり、`theme::ColorSchemeDialog { … }` と `hikari_components::theme::ColorSchemeDialog { … }` はどちらも `error: unexpected token` になります。コンポーネントのタグは裸の識別子でなければならないからです。`ColorSchemeDialogProps` はプレリュードにあり、ペイロードの型 `CustomTheme` は、Vue がそこから `HCustomTheme` を再エクスポートするのとまったく同じく、ダイアログによって再エクスポートされます。

## ライフサイクル：開く、再初期化、保存

開くことは `modelValue`（Vue 側では必須）で制御されます。閉じた状態から開いた状態へ変わるたびに、Vue はエディターの `reset()` を呼ぶので、フォームは現在の有効なモードと現在のプリフィルを反映します。`initialDark`、`initialLight`、`initialGroups` で、それぞれ在庫のデフォルトプリセットのスキームとレジストリのグループのデフォルトにフォールバックします。閉じることは**リセットしません**。次に開くときにします。

保存はエディターにドラフトを求め（`getDraft()`）、それを `confirm` として emit し、それから自身を閉じます（`update:modelValue(false)`）。その順序です。エディターの ref がそこになければ、`handleConfirm` は emit も閉じることもせずに戻ります。エディターのマウントに失敗したときだけの本当のエッジケースです。

`[D]` Rust のミラーは端から端まで制御されます。読むべき内部のドラフトがないので、Save のペイロードは `draft` の**プロップ**、すなわちホストがエディターの変更ストリームから組み立てたスナップショットであり、エディターのすべての意図（`on_token_change`、`on_mode_change`、`on_name_change`、`on_picker_open_change`）はそのまま転送されます。開くときの再初期化のウォッチはホストのもので、純粋な半分は `color_scheme_editor::scheme_editor_reset`、ID の綴りのヘルパーは `color_scheme_editor::custom_theme_id` です。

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

## フレーム、タイトル、フッター

ウィンドウは共有のモーダルのフレームを使い、タイトルは「Edit scheme」、幅は `36rem` です。電話ではそのフレームは他のモーダルと同じくボトムシートとしてドッキングします。フッターはちょうど 2 つのアクション（**Decline**（secondary）と **Save**（primary））で、その順序です。Vue ではどちらも i18n キー `hikari::protocol.decline` と `hikari::theme.save` からインラインで組み立てられ、Rust のミラーではその組が純粋な関数 `color_scheme_dialog_footer_spec` から来るので、テストは描画されたツリーに手を入れずに順序とバリアントを固定できます。

`[D]` 2 つの名前の変更も同じパターンに従います。Vue のプロップは `modelValue` で Rust は `open` を取り、閉じることは Rust 側では 1 つのチャネル `on_open_change(bool)` に集約され、Decline、Save、✕、オーバーレイの押下、Escape がすべてそこへ流れます。一方 Vue はそれらすべてから `update:modelValue` を emit し、加えて別途 `confirm` を emit します。

Rust のフレームはテレポートせず、その場で描画されます。そのためクリップされたコンテナの中にマウントするホストはウィンドウをクリップしてしまいます。Vue は body へテレポートします。これは [Modal](./modal.md) が記述しているのと同じ差分です。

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

## プリフィルと、ドラフトが運ぶもの

プリフィルはプレーンなトークンの表（Vue では `ThemeSchemeTokens`、Rust では `SchemeTokens`）と拡張グループのマップです。2 種類のスロットは意図的に任意で、どちらの側でもそのように扱われます。オブソリッドの内容色（`onSolidText`、`onSolidIcon`）と、トーンごとのインク（`onDanger`、`onSuccess`、`onWarning`、`onInfo`）です。それらを省いたプリフィルは、エディター内の古い値を残すのではなく、白（内容色）か塗り自身の判断（インク）にリセットします。

Save が生成するドラフトは、`id`、`name`、任意のロケールごとの `nameI18n` マップ、ダークとライトのトークンの表、そして拡張グループが登録されているときだけ各グループのスロットを持つ `groups` の表を運びます。Vue のエディターは ID を `custom-theme-${Date.now()}` として鋳造します。安定した ID を必要とするホストは、確定の後にそれを上書きしてください。

`[D]` それらの `initial*` のプロップには Rust の対応物がありません。ミラーは代わりに**ライブの** `dark`、`light`、`theme_name` と、`show_name` と公開されたピッカーを受け取ります。Vue の「開くたびに新しいキャンバス」を求めるホストは、`open` を切り替えるときに新しいプロップを渡します。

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

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `initialDark` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialLight` | `Object as PropType<ThemeSchemeTokens>` | `undefined` | — |
| `initialGroups` | `Object as PropType<ThemeTokenGroupModes>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `HCustomTheme` |

### Rust

**プロップ** — `ColorSchemeDialog`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- モーダルは `aria-modal="true"` と、タイトルから取られた名前 **「Edit scheme」** を持つ `role="dialog"` なので、スクリーンリーダーのユーザーはフォームを読まずとも、どのサーフェスに来たかを告げられます。
- フォーカスのトラップ、Escape キー、閉じるときのフォーカスの復帰は共有のモーダルのフレームの契約です（[Modal](./modal.md) を参照）。Rust のフレームは属性と `tabindex="-1"` を同梱しますが**トラップもフォーカス管理もありません**。そのため Rust 専用のホストは自分でフォーカスを置き、復元します。
- フッターの両方のアクションは目に見えるテキスト（「Decline」「Save」）を持つ本物のボタンなので、どちらもアイコンの名前に依存しません。Save は primary のバリアントで、これも視覚的な順序の手がかりです。
- 本体はフレームの中のスクロールするリージョンです。長い拡張グループのフォームもビューポートを越えて大きくなるのではなく、ウィンドウの中でスクロールします。Rust のミラーもフレームを共有するので同じことが成り立ちますが、エディターの中の開閉のコントロールはそちら側ではホスト自身のものです。
- 中の色のウィジェットはラベル付きのピッカーです。各スウォッチはトークンの名前と値を組み合わせた `aria-label`（例えば「Primary #000000」）を運び、モードのストリップは名前付きの `radiogroup`（「Editing palette」）です。コントロールごとの事実は [ColorSchemeEditor](./color-scheme-editor.md) を参照してください。

## 関連コンポーネント

- [ColorSchemeEditor](./color-scheme-editor.md) — このダイアログが枠で囲むトークンのフォームで、ホストがウィンドウを所有するときにマウントするコンポーネントです。
