---
title: FloatingLayer フローティングレイヤー
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer

`HkFloatingLayer` はウィンドウのスタックより長く残るビューポート固定のクロームです。画面の隅（クイックアクションのパッド、切り離された日付のダイヤルなど）で、モーダルやドロワーがページの上に開いても到達できるままです。独自のインタラクションは持たず、位置付けられ、ポインターを透過する帯であり、中のものはすべてホストのスロットです。

- **ウィンドウではなくページに属するクローム**に使います。シェルのクイックアクションのパッド、モーダルの切り離されたダイヤル、「誰かがダイアログを開いた」を生き延びなければならないものすべてです。ダイアログ自身のフッターのアクションはダイアログに属し、ツールバーのアイコンボタンは [IconButton](./icon-button.md) です。
- これはこのウェーブのスタックの底です。[Popover](./popover.md) と [Tooltip](./tooltip.md) はトリガーを必要とするアンカー付きのサーフェスですが、このレイヤーは隅以外に何も必要としません。どちらもこの上に建てられてはいません。共有されている語彙は*帯*という考え方（下の節を参照）で、継承ではありません。
- Vue 側では [Fab](./fab.md) がこれを直接消費します。`layer="top"` はボタンを `HkFloatingLayer` で包み、隅とオフセットのプロップを渡します。Rust の `Fab` にはまだそのバリアントがありません。

## インポート

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

Rust の形は `FloatingLayer(FloatingLayerProps { … })` です。その内容は `children: Element` フィールドで、既定スロットのミラーです。`rsx!` の中ではどのプロップも省略できます。`open` の既定は**`true`**（このサーフェスはクロームで、ホストが隠さない限り表示されます）、`corner` は右下、2 つのオフセットと `z_index` は「書かれない」、`aria_label` は `""` です。

## 形状：隅の計算はスタイルシートが持つ

隅は `div.hk-floating-layer` 上の 1 つの `data-corner` 属性と、任意の `--hk-float-offset-x` / `--hk-float-offset-y` カスタムプロパティです。インセット自体（`max(var(--space-14), env(safe-area-inset-*))` にホストのオフセットを加えたもの）はスタイルシートにあります。両方のランタイムは**同じ**ベンダー化された `HkFloatingLayer.scss` をコンパイルするので、隅はまったく同じに解決されます。Rust のヘルパー `floating_layer_geometry(corner)` はその契約を再導出せずに表明します。各軸がどのビューポートの端に固定されるか、そのインセットがどのセーフエリアの変数に対して最大を取るかです。

レイヤー自体はジェスチャーを透過します（スタイルシートで `pointer-events: none`）。中のウィジェットは自分のポインターを捕まえます。スタイルシートの `> .hk-fab { position: static }` ルールは、浮かべた fab がビューポートの固定をこのレイヤーへ渡すことを意味し、`HkFab layer="top"` はまさにそれに頼っています。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

2 つのカードは同じレイヤーを宣言しますが、*どこに落ちるか*は構造上異なります。TSX のカードはそれを `<body>` へテレポートし、ライブのビューポートに固定するので、破線の舞台から完全に抜け出します。Rust のカードは DOM の契約を正確に保ち（`div.hk-floating-layer[data-corner="bottom-right"]` が `role="group"` と `aria-label="Page tools"` を運び、`--hk-float-offset-x:12px;--hk-float-offset-y:12px` がインラインにあります）、しかも**その場に**描画するので、スナップショットでは破線の舞台自身のボックスがそれを切り取ります。

> **Rust の欠落 — Teleport なし。** Vue は `document.body` へテレポートするので、変形や `contain` のある祖先が固定レイヤーのアンカーを変えたり切り取ったりできません。Rust の形には Teleport の継ぎ目がありません。書かれた場所に描画し、スタイルシートの `position: fixed` に持ち上げを任せます。変形する祖先の外に置いてください（`Modal` と `Drawer` のミラーが文書化しているのと同じ差です）。

## 帯：z、譲り、4 つの隅

Vue ではレイヤーの `z-index` はライブのポップアップマネージャーから来ます。種類 `"tooltip"` として登録され（ブロックせず、タイトルもなく、スクロールロックもなく、外側の閉じるチャネルもありません）、帯は魔法の定数ではなくレジストリから導出され、同じ隅の 2 つのレイヤーは開いた順に積まれます。その帯の中で、後に登録されたツールチップはこのクロームより上に描画されます。ライブラリはそれを魔法の z で「直し」てはおらず、コードもそう述べています。

Rust の形にはマネージャーがありません。3 つの帰結があり、いずれも意図的な違いです。

- `z_index` が帯の上書きです。未設定ならスタイルシートのフォールバック `var(--hk-overlay-z-popup, 200)` を保ち、設定すると `--hk-float-z` として書かれます。
- `yield_to_windows` は**ホストが所有する**フラグを読みます。Vue はマネージャーに `hasLiveWindow` を問い、ミラーはホストから `windows_open` を取り、純粋関数 `floating_layer_visible(open, yield_to_windows, windows_open)`（`open && !(yield && windows_open)`）でゲートします。
- 隠された、または譲ったレイヤーは**何も描画しません**（`empty_vnode()`）。Vue の `return null` とまったく同じです。

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

2 つのカードは同じ 2 つの隅です。Rust のカードが `z_index: Some(1200)` を渡すのは、ポップアップマネージャーのないホストこそが帯を決める側だからで、TSX のカードはそれをレジストリに任せます。ウィンドウが開いているかを知っているのは Vue のランタイムだけなので、`yieldToWindows` はどちらの静的なカードにも示せません。TSX のカードは表示された状態から始まり、モーダルが開いた瞬間に譲ります。Rust のカードは `yield_to_windows: true, windows_open: true` を渡すと*何も*描かないので、スナップショットでは意味を持てない状態であり、例の 1 つになっていない理由です。

`[D]` Vue はレイヤーをポップアップマネージャーに**種類 `"tooltip"`** として登録し、つまりホバーの吹き出しと同じ帯にします。またレイヤーを `readHkRuntime("popupManager")` に入れます。Rust のミラーはどこにも登録しません。帯（`z_index`）はホストが所有し、デバッグ用の一覧はレイヤーを自分で列挙しなければなりません。

> **ソースの注意（Rust）。** `FloatingLayerProps::children` は既定値のない必須フィールドなので、Rust の呼び出し箇所はどこも `children:` を書かなければなりません（上の 2 つの例もそうしています）。それで何かが隠れることはありません。`Popover` と `Tooltip` も同じように宣言しています。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**プロップ** — `FloatingLayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- `ariaLabel` はレイヤーのアクセシブルな同一性のすべてです。空でない値はラッパーの div に `role="group"` **と** `aria-label` を出し、空の値（既定）はどちらも出しません。複数のコントロールを持つレイヤーには必ず名前を付け、純粋に装飾的なレイヤーは名前なしのままにしてください。
- ラッパーは `pointer-events: none` なので、背後に向けられたクリックを決して横取りしません。それは同時に、中のウィジェットが自身のヒット領域でしか到達できないことも意味します。周りの通路に頼らないでください。
- **モーダルが開いている間、このクロームはポインターでは到達できますがキーボードでは到達できません**（Vue）。モーダルのフォーカストラップが Tab を所有します。これがフローティングクロームの常設のトレードオフで、フォーカスのリレーは Vue のソースで明示的に範囲外です。モーダルの下でもダイヤルを操作できる必要があるなら、レイヤーではなくモーダルがそれを公開しなければなりません。Rust のレイヤーにはフォーカスの管理がまったくないので、どちらにせよ Tab 順はホストが持ちます。
- `yieldToWindows` がオンのとき、ウィンドウが開いている間に消えるレイヤーは、そのコントロールを Tab 順からも連れていきます。そうやって到達できなくなるアクションは、ウィンドウの内側からも到達できなければなりません。そのことはウィンドウ自身の UI で述べ、レイヤーでは述べないでください。
- `[D]` Vue はレイヤーを*ツールチップ帯*の項目としてポップアップマネージャーに登録し、それが `readHkRuntime("popupManager")` にも入れます。Rust のミラーはどこにも登録しません。デバッグのために開いているサーフェスを列挙するホストは、これも自分で列挙しなければなりません。
- `[D]` Vue のレイヤーは譲っている間も帯の枠を**保ち**、`open: false` のときにだけそれを解放し、`hasLiveWindow` は描画時に参照されます。Rust のミラーには保つべき枠がありません。`floating_layer_visible(open, yield_to_windows, windows_open)` は純粋な述語で、ホストはコンポーネントの外を含むどこからでも呼んで同じ問いに答えられます。

## 関連コンポーネント

- [Fab](./fab.md) — Vue 側で `layer="top"` を通じてこのレイヤーを消費するボタンです。
- [Modal](./modal.md) — このレイヤーが長く残るように設計されたウィンドウです。
- [Drawer](./drawer.md) — 側面の端での同じ問題で、スタックの上には浮かびません。
- [Popover](./popover.md) — ページではなくトリガーに属する内容のためのアンカー付きサーフェスです。
