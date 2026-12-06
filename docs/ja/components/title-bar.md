---
title: タイトルバー
icon: panel-top
component:
  layer: layer3
  group: window-desktop
  order: 440
  vue: HkTitleBar
  rust: TitleBar
---

# TitleBar

`HkTitleBar` はハイブリッドシェルのウィンドウのキャプションバーです。Tauri のカスタムタイトルバーや Electron のフレームレス枠に使います。左側にアプリのアイコン、タイトル、サブタイトル、スペーサー、右側にキャプションボタンのまとまり（任意のカスタムアクション、最小化、最大化／元に戻す、閉じるの順）を描画し、シェルの API に触れる代わりに 3 つの意図を **emit** します。Hikari は依存なしのままです。`minimize` / `toggle-maximize` / `close` を自分のウィンドウに配線するのはホストです。

ドラッグは純粋な CSS（バー上の `app-region: drag`）に、Tauri が注入するハンドラーが頼りにする `data-tauri-drag-region` 属性を加えたものです。バーは hikari の深いドラッグ領域として自分を印付けるので、面全体がドラッグでき、ダブルクリックで最大化します。一方、インタラクティブな子は自分のポインターの意味論を保ちます。

- タイトルを伴わない 3 つのボタンだけのまとまりは [WindowControls](./window-controls.md) です。両者は兄弟であり複合ではなく、このコンポーネントは自分のボタンを描画し、あちらをマウントしません。
- ページの中に収まるアプリ内のヘッダーは `AdminHeader` / `PageHeader`、タイトルバーはウィンドウの装飾であり、ホストが枠を持つ場合にだけ当てはまります。
- Rust 形式の `TitleBar` は同じ DOM と 3 つのキャプションをミラーし、文書化された差分が最後のセクションの主題です。

## インポート

```tsx
import { HkTitleBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TitleBar, TitleBarAction
use hikari_components::prelude::*; // TitleBarProps, rsx!, VNode
```

`HkTitleBar` はバレルの default エクスポートです（旧名の `HTitleBar` は同じモジュールを指します）。キャプションの文字列はプロップではなくライブラリの i18n コンテキストを通じて解決されます。`TitleBar` はクレートのルートにある通常の関数（`TitleBar(TitleBarProps { … })`）で、`TitleBarAction`（カスタムアクションのレコード）もクレートのルートにあり、プレリュードには**入っていません**。`TitleBarProps` は入っています。

## タイトル、サブタイトル、アイコン、スロット

`title` と `subtitle` は左ブロックの 2 つのテキストの span です。`subtitle` は真値のときだけ描画されます。`icon` はノードではなく **`<img src>` の URL** です。`alt=""` を持つ `.hk-titlebar-icon` として描画されます。アイコンは装飾で、名前は隣のテキストから来ます。`icon` が空なら `<img>` をまったく描画しません。

`left` スロットは既定のタイトルブロックを補うのではなく**置き換え**ます。キャプションにパンくずや状態ランプを置きたいホストのための逃げ道です。`actions` スロットは `.hk-titlebar-actions` の中で、カスタムアクションボタンとキャプションより*前*に描画されるので、ホストが渡すコントロールは 3 つのウィンドウボタンの左に来ます。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar title="Shittim Chest" subtitle="admin" />
    <HkTitleBar title="Maximized" maximized />
    <HkTitleBar title="Only close" showMinimize={false} showMaximize={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:520px",
        TitleBar { title: "Shittim Chest".to_string(), subtitle: "admin".to_string() }
        TitleBar { title: "Maximized".to_string(), maximized: true }
        TitleBar { title: "Only close".to_string(), show_minimize: false, show_maximize: false }
    }
}
```

どちらのカードも同じ 3 本のバーで、スナップショットはマークアップの契約が約束するものをまさに示しています。2 本目のバーは `data-maximized="true"` を持ち、2 つ目のボタンは重ねた四角のグリフと `aria-label="Restore"` を持ちます。3 本目は最小化と閉じるだけです。**最大化ボタンのラベルは両方の形式で `maximized` に従います**。状態はどちらの側でも制御されたプロップなので、シェルがリサイズを報告したときにホストが切り替えます。

## キャプションボタンとカスタムアクション

`showMinimize` / `showMaximize` / `showClose` は独立した 3 つの真偽値で、どれも既定は `true` です。描画の順序はカスタムアクション、最小化、最大化／元に戻す、閉じるで、決して並べ替えません。シートの `:last-child` の角の丸みが、閉じるが最後であることを前提にしているからです。余分な `hk-titlebar-btn-close` クラス（角を直角にするウィンドウの角）を纏うのは閉じるボタンだけです。

`customActions` は `{ id, label, icon? }` の配列です。各要素は**最小化の左**に `button.hk-titlebar-btn` を描画し、`label` は `title` と `aria-label` の両方に使われ、押されるとその `id` を伴って `action` を emit します。アイコンはノードとして描画されるので、ホストは好きなグリフを渡せます。すべてのボタンは emit の前に `stopPropagation` を呼ぶので、キャプションの押下がバー自身のジェスチャーに届くことはありません。

```hikari tsx
import { HkTitleBar } from "@celestia-island/hikari";
import { Copy } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkTitleBar
      title="Console"
      customActions={[
        { id: "copy-link", label: "Copy session link", icon: <Copy size={14} /> },
      ]}
      onAction={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let custom = vec![TitleBarAction {
    id: "copy-link".to_string(),
    label: "Copy session link".to_string(),
    icon: None,
}];

rsx! {
    div { style: "width:520px",
        TitleBar { title: "Console".to_string(), custom_actions: custom }
    }
}
```

カスタムアクションは、2 つの形式が目に見えて異なる場所です。Vue は `a.icon` をボタンの中のノードとして描画し、ミラーは `Option<Element>` を取り、ここでは `None` を渡すので、Rust のボタンは `aria-label` 以外は空です。どちらの実装もカスタムアクションの既定のグリフを出荷しません。渡さなければ、ボタンはツールチップだけを持つラベルのない長方形になります。

**[D] 意図的な差分が 2 つ。** 1 つ目はキャプションのツールチップです。Vue はプリセットバンドルの `hikari::titleBar.*` キーを読み、ミラーは `hikari_i18n::t` を通じて `components.hk.titleBar.{minimize,maximize,restore,close}` を読み、フォールバックとして Vue の英語の語を使います。ローカルのバンドルがこれらの 4 つのキーを持つまでは、どのロケールでも英語のキャプションが描画され、それは Vue が見せている語なので、英語の DOM は同一になり、キーを追加したバンドルがミラーをローカライズします。2 つ目は、ホストの `class` がミラーでは `hk-titlebar` の後に追加されるのに対し、Vue はフォールスルーのクラスを自分でマージすることです。描画されるクラスの一覧は結局同じになります。

スナップショットでは不具合に見えるので、もう 1 つの差分をはっきり書いておきます。**コールバックを持たないキャプションは、両方の形式で有効なまま描画され、何もしません**。これはリスナーのない Vue の `emit` であり、ミラーは意図的にそれを写しています。隠すのは `show_*` プロップの仕事です（兄弟の [WindowControls](./window-controls.md) は逆の判断を採り、配線できないものを無効にします）。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `icon` | `String` | `""` | — |
| `maximized` | `Boolean` | `false` | — |
| `showMinimize` | `Boolean` | `true` | — |
| `showMaximize` | `Boolean` | `true` | — |
| `showClose` | `Boolean` | `true` | — |
| `customActions` | `Array as () => { id: string; label: string; icon?: unknown }[]` | `() => []` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `minimize` | — |
| `toggle-maximize` | — |
| `close` | — |
| `action` | `string` |

### Rust

**プロップ** — `TitleBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Caption text (Vue default `""`). |
| `subtitle` | `String` | `""` | Secondary caption text (Vue default `""`; empty omits the span). |
| `icon` | `String` | `""` | App icon URL rendered left of the title (Vue: `icon` is the `<img>` `src`, NOT a node). |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the `maximized` prop). |
| `show_minimize` | `bool` | `true` | Render the minimize caption (Vue default true). |
| `show_maximize` | `bool` | `true` | Render the maximize/restore caption (Vue default true). |
| `show_close` | `bool` | `true` | Render the close caption (Vue default true). |
| `custom_actions` | `Vec<TitleBarAction>` | `[]` | Extra icon buttons rendered left of minimize; each reports its id through `on_action` (Vue: `customActions`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `left` | `Option<Element>` | `None` | Replaces the default title block entirely (Vue: the `left` slot). |
| `actions` | `Option<Element>` | `None` | Content rendered BEFORE the custom actions (Vue: the `actions` slot). |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize request (Vue: the `minimize` emit). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore request (Vue: the `toggle-maximize` emit). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close request (Vue: the `close` emit). |
| `on_action` | `Option<EventHandler<String>>` | `None` | A custom action button was clicked; carries its id (Vue: the `action` emit). |

<!-- api:end -->

## アクセシビリティ

- キャプションはどれも本物の `<button type="button">` で、同じ文字列を持つ `title` と `aria-label` の両方を備えるので、ツールチップとアクセシブル名が食い違うことはありません。「Minimize」「Maximize」または「Restore」「Close」です。ラベルは制御された `maximized` プロップに従うので、最大化されたウィンドウの中央のボタンは「Restore」と読み上げます。
- グリフは装飾です。`style="display:contents"` のホストに信頼できる静的なマークアップとして注入され、`<svg>` に `aria-hidden="true"` が付くので、名前に何も加えず、レイアウト上の箱も取りません。
- アプリのアイコンは `<img alt="">` で、明示的に装飾です。識別がアイコンだけのウィンドウには `title` プロップか、本物のテキストを持つ `left` スロットが必要です。
- カスタムアクションの名前は `label` で、`title` と `aria-label` の両方に使われます。`label` が空ならボタンは名前を持たず、ミラーの `icon: None` の場合は可視の内容も持ちません。
- バーのルートは role のない `<div>` です。ツールバーではなく、フォーカスも管理しません。タブ順は描画の順序でボタンをたどり（カスタムアクション、最小化、最大化、閉じる）、閉じるボタンがページの次の領域の前の最後の停止点になります。右上の角で利用者が期待するのと同じです。
- バー自身のソースのコメントは、面全体でテキストの選択を無効にしていると述べています（キャプションは内容ではなく装飾だからです）。そのためキャプションのテキストを選択できることに頼らないでください。ミラーも共有シートを通じて同じ規則を写しています。
- ドラッグはキーボードに相当するものがないポインターのジェスチャーです。ホスト自身のシェルのショートカット（と 3 つのボタン）がキーボードの道です。ミラーは同じ `data-drag-region` の印を描画しますが、JS のドラッグ処理は追加しません。プラットフォームの CSS のドラッグ領域が両側とも機構のすべてです。

## 関連コンポーネント

- [WindowControls](./window-controls.md) — すでに自分のキャプション行を持つホスト向けの、単体の最小化／最大化／閉じるのまとまりです。
