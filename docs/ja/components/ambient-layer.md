---
title: AmbientLayer アンビエントレイヤー
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer

`HkAmbientLayer` は、すべてのポップアップより上（モーダルの背景も含む）に描画しなければならない常時表示の**注記**のための共有ホストです。このグループで最も小さなコンポーネントで、その役割について最も厳格です。ビューポートを横断する 1 つのラッパー、固定されたドキュメントの帯、既定ではオフのポインターイベント、そして見えるものはすべてホストのスロットです。

- *ウィンドウが開いている間も*読めるままでなければならないものに使います。ボードの上の画面識別番号、録画中の印、キオスクの読み出しなどです。それは注記であり、インタラクションではありません。
- 既定でクリック可能なもの、またはウィンドウが所有するものには使わないでください。ダイアログを生き延びなければならないインタラクティブなクロームは [FloatingLayer](./floating-layer.md) で、メニューやアンカー付きのパネルは [Popover](./popover.md) か [SelectPanel](./select-panel.md) です。
- このコンポーネントは具体的な欠陥（Vue、2026-11-05）から生まれました。画面識別カードが手書きの `z-index: 5000` で `<body>` へテレポートされていたため、モーダルのツリーがそれを埋め、カードが暗くなった背景としてスクリム越しに見えていました。レイヤーの選択は**ライブラリ**の決定（1 つの HUD ルート、1 つの帯）であり、消費者ごとの数字ではありません。

## インポート

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

Rust の形は `AmbientLayer(AmbientLayerProps { … })` です。その内容は `children: Element`（既定スロット）で、このグループの他のレイヤーと違いポインターイベントが*型付き*です。`pointer_events: AmbientLayerPointerEvents`（`None` / `Auto`）で、スタイルシートの `data-pointer-events` トークンに対応します。

## 帯を数値として述べる

両方のランタイムが同じドキュメントの帯を出荷しており、Vue のモジュールはそれを表として文書化しています（値は `overlay/hudRoot.ts` から）。

| z-index | Surface |
| --- | --- |
| 90000 | `#hk-overlay-root` — すべてのポップアップ（モーダルの背景を含む）|
| 90050 | `#hk-hud-root` — アンビエント HUD（このレイヤー）|
| 95000 | エラー着地点 |
| 96000 | 緊急アラートの全画面表示 |
| 100001 | シェルのウィンドウタイトルバー |
| 100002 | `#hk-top-root` — キャプションバンドの添付物 |

帯はカスタムプロパティ（`--hk-z-hud`、フォールバック `90050`）なので、テーマ化されたスケールのスタイルシートがコンポーネントのコードに触れずにそれを動かせます。`AMBIENT_LAYER_DOCUMENT_Z` は同じフォールバックを運ぶ Rust の定数です。

Vue はレイヤーを `#hk-hud-root` へテレポートし、ラッパーには*ローカル*の順序だけを与えます（`style={{ zIndex: String(props.zIndex) }}`、既定は `1`）。ルートがすでにドキュメントの帯に座っているからです。HUD ルートが存在する理由も同じです。`#hk-overlay-root` は*インタラクティブな*フローティングレイヤーすべての囲われた家であり、HUD はポップアップマネージャーの z の計算に居場所がありません。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

どちらのカードも同じ 2 つの要素を組み立てます。注記を中に入れた `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]` です。違うのは*帯がどこから来るか*です。TSX のカードは素のローカル順序を書き、90050 の席は `#hk-hud-root` に任せます。Rust のカードにはテレポートする HUD ルートがないので、ラッパー自身が計算を運びます。既定の席は `z-index:calc(var(--hk-z-hud, 90050) + 0)`、つまり `band + z_index - 1` なので、`z_index: 1` が帯の床で、より大きな数字ほど利用者の近くに積まれます。

> **Rust の欠落 — HUD ルートなし。** `<Teleport>` も `#hk-hud-root` もありません。レイヤーはその場に描画され、スタイルシートの `position: fixed` とインラインの `z-index` の計算が、Vue の HUD ルートが占めるのと同じドキュメントの帯にそれを載せます。ホストは変形や `contain` のある祖先の外にそれを保たなければなりません（[FloatingLayer](./floating-layer.md) と `Modal` / `Drawer` のミラーが文書化しているのと同じ差です）。

## ポインターイベント：オプトインは子だけに効く

ラッパーはビューポートを横断します。したがって幽霊です。既定で `pointer-events: none` で、`pointerEvents="auto"` は**スロットの子だけ**でポインターイベントを戻します。ラッパー自身でそれを再有効化すると、「インタラクティブな」HUD の背後のすべてのクリックを呑み込みます（Vue のライブラリでの R2 S2 の修正です）。インタラクティブな HUD の占有は小さく保ち、注記する対象を覆わないようにしてください。

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

TSX のカードは本当の動詞を持つ注記のチップで、オプトインが存在する唯一のケースです。Rust のカードは型付きの enum で同じことを述べます。ラッパーで `data-pointer-events="auto"` ですが、それ自身のヒット領域は透過のままで、中のボタンが押下を捕まえます。`z_index: 2` は最初の例の席の 1 段上に置きます。これがこのコンポーネントが理解する唯一の順序で、ウィンドウと比較することは決してありません。

`[D]` **空のラベルは他のレイヤーの `aria_label` と対称ではありません。** Vue は `aria-label={props.label}` を無条件に結び付け、`role="region"` はラベルが空でないときだけ加えるので、`label: ""` と「ラベルなし」は異なります。空文字列でも `aria-label=""` を出します。Rust のミラーはそれを正確に再現し（`Option<String>` = `None` は両方の属性を落とし、`Some("")` はロールなしで `aria-label=""` を出します）、`ambient_layer_landmark(label)` がロールを決めるエクスポートされた述語です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**プロップ** — `AmbientLayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- `label` はレイヤーのランドマーク名です。空でない値は `role="region"` **と** `aria-label` を与えます。情報を運ぶ注記（「Screen 12」「Recording」）には名前を付け、純粋に装飾的なホストはラベルをまったく持たないべきです。
- **再アナウンスしないでください。** 中のカードは通常独自のステータスのロールを持ち（画面識別カードはどちらの側でも `role="status"` です）、このラッパーはその周りにランドマークを加えます。ここに 2 つ目のライブリージョンを置くと二重のアナウンスになります。
- `pointerEvents="auto"` ではインタラクティブな内容がフォーカス可能になりますが、それを収めるラッパーは依然としてビューポート大の幽霊です。HUD の中の Tab の停止点は 1 つか 2 つに保ち、キーボードを所有する前提のコンテナを決して入れ子にしないでください。
- 常に見える注記は常にアクセシビリティツリーにもあります。求めに応じて読むような長さのものは、ここではなくポップオーバーの裏に置きます。
- `[D]` Vue のルートは `#hk-hud-root`（`pointer-events: none`、`isolation: isolate`）で、Rust のミラーにはルートがなく帯をラッパーに載せます。どちらのルートも意図的に `aria-hidden` ではありません。Vue の 2026-11-10 のレビュー（#1206）が、すべてのポップアップを支援技術から埋めてしまうとして、丸ごと隠すオーバーレイルートを外したからです。それに代わったルールはどちらの側でも成り立ちます。装飾的な*レイヤー*は自分を `aria-hidden` とマークし、共有の*ルート*は決してそうしません。

## 関連コンポーネント

- [FloatingLayer](./floating-layer.md) — もう 1 つの常時オンの帯。注記ではなくページツールのための、構造上ポインターを透過するクロームです。
- [Modal](./modal.md) — このレイヤーが背景の上に描き出さなければならないウィンドウです。
- `HkScreenIdentifyCard` / `ScreenIdentify` — 2026-11-05 の欠陥を防ぐためにこのレイヤーが存在する、そのステータスカードです。このラッパーが意図的に加えない `role="status"` のアナウンスを、そちらが運びます。
- [Popover](./popover.md) — トリガーに属し、閉じられる内容のためのものです。
