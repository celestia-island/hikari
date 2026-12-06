---
title: ブランクキャンバス
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas

`HkBlankCanvas` は全面のマウント用のベースのビューです。100% × 100% のホストの箱、サイズの準備を待つゲート、リサイズと解体のシグナル、そしてマウントの上に描画するオーバーレイのレイヤーです。コンポーネント自身は **何も** 描画しません（背景も、グリッドも、空状態も、行動を促す呼びかけもありません）。だからこそパネルではなくキャンバスの土台になるのです。

- ビュー *それ自体* がキャンバスで、それ以外がないときに使います。3D の双子がサーフェス全体を three.js のレンダラーに渡したり、埋め込みのエディターがホストが埋め込むものに渡したりする場合です。そうしたビューの形は、このライブラリがモデル化すべきレイアウトではありません。
- サイズのゲートは 1 つの具体的な不具合のために存在します。0 × 0 の要素に対して WebGL のコンテキスト（またはエディター）を初期化することが、「最初のフレームがおかしいまま、そのあと落ち着く」ちらつきの原因です。レイアウトのために 1 フレーム待つほうが、サーフェスを組み直すより安く済みます。
- ノードの内容の上に載るカメラは [NodeCanvas](./node-canvas.md)、接続された箱のグラフは [Board](./board.md) です。どちらも豊かなサーフェスで、こちらはその下の空の箱です。

## インポート

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` は CSS ピクセルの整数で表した `{ width, height }` で、両側からエクスポートされます。Rust ではミラーは通常の関数 `BlankCanvas(BlankCanvasProps { … })` です。

## 3 つのレイヤー

描画はちょうど 3 つの要素です。

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

マウントは `position: relative` のルートの中の `position: absolute; inset: 0` なので、ホストのレンダラーはコンポーネントがレイアウトを持ち込むことなく要素の箱から自分のサイズを決められます。オーバーレイは `inset: 0` で、レイヤーは `pointer-events: none`、各直接の子で `pointer-events: auto` を再び有効にします。デバイスのカード、引出線、HUD のパネルがキャンバスの上に載り、そのあいだのキャンバスはジェスチャを受け取り続けます。

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

`children` の形はこのコンポーネントの rsx のスロット規則です。`BlankCanvasProps::children` は既定値のない唯一のフィールドなので、ワイヤー上では `Option<Element>` になり、素の `rsx!` ブロックを取ります。`overlay` は `Some(…)` を取ります。`Option<Element>` として宣言されているからです。2 つのカードは *同じ* 図ではありません。Vue のものはマウントの中のスロットで描画したプレースホルダーとオーバーレイのバッジを示し、Rust のミラーは次の節ではじめて再び現れます。そこのスロットの内容はコンポーネントの機能ではなくホストのマークアップだからです。

## 準備のゲートとサイズの記帳

Vue は `ready` の ref を保ち、最初の 0 でない測定でそれを立てます。`publish()` の判定表は短く、ミラーはそれを純粋関数としてエクスポートするので、自前のオブザーバーを走らせるホストもバイト単位で同じ判断に到達します。

| 状況 | 何が起きるか |
| --- | --- |
| 未準備で、どちらかの軸が 0 と測定 | 何もしない。次の読み取りでやり直す |
| 未準備で、0 でないと測定 | `ready` を立て、`onMount(el, size)` を **一度だけ** 呼ぶ |
| 準備済みで、サイズが変わらない | 何もしない |
| 準備済みで、サイズが変わった | 保存し、`onResize(size)` を呼ぶ |

`blank_canvas_measure(width, height)` は `Math.round` の意味論（半分は +∞ 方向へ）で丸めるので、10.5px の箱は両側とも 11 と読まれ、Rust の既定の「半分はゼロから遠ざかる」10 にはなりません。`blank_canvas_publish(ready, previous, next)` は上の表から副作用を除いたもので、`blank_canvas_size_after` は「変わった箱だけを保存する」半分、`blank_canvas_has_size` は 0 でないことの判定です。

ゲートは `data-ready` として公開されます。Vue は準備ができると `data-ready=""` を書き、それ以前は属性を省きます。ミラーも `blank_canvas_data_ready` を通して同じことをします。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

2 つの箱は `data-ready` 以外は同一で、それが本物のサイズができるまでサーフェスを隠すためにホストの CSS が手がかりにするものです。Vue は `ready` を設定させません（導出される値です）。ミラーは自前のオブザーバーを持たないというまさにその理由で、それをプロップとして公開します。

## ミラーされるものとホストのもの

Vue のコンポーネントがライフサイクルを所有します。`onMounted` が `requestAnimationFrame` と `ResizeObserver` を予約し、`publish()` が `onMount` / `onResize` のコールバックを発火し、`onBeforeUnmount` がオブザーバーを切断し、ゲートが **開いていた場合に限り** `onUnmount` を発火します（一度も初期化されなかったサーフェスには片付けるものがありません）。

ミラーはその状態を保持できず、オブザーバーにも届かないので、分担は次のようになります。

- **`onMount` / `onResize` / `onUnmount` プロップはありません。** それらを発火させるオブザーバーはホストが所有します。決して発火できないプロップは死んだチャネルだからです。ミラーが *出荷する* のは上の判定表で、ホストのオブザーバーと Vue の判断が一致します。
- **`expose({ size, ready, measure })` の Rust の対応物はありません。** Vue ではテンプレートの ref を通して箱を読みますが、Rust では自前の測定が生んだ `BlankCanvasSize` を保持し、そこから `ready` を下へ渡します。
- **プロップは `aria_label` / `children` / `overlay` / `ready`** です。Vue の `ariaLabel`、デフォルトスロット、`overlay` スロット、内部の `ready` ref に対応します。

Vue の `BlankCanvasSize` の値はコールバックに届く前に丸められるので、生の `getBoundingClientRect()` の幅を保存するホストは、片側では小数を、もう片側では整数を受け取ります。先に丸めてください。それをやってくれる関数が `blank_canvas_measure` です。

2 人のホストがエクスポートされた表を通して同じ判断に到達します。まだ準備できていないサーフェスで 640×360 の箱を測定すると `blank_canvas_publish(false, size(0,0), size(640,360))` でマウントのイベントになり、そのあとの 640×361 の読み取りがリサイズのイベントになります。どちらかの軸が 0 なら何も起きません。したがって自前のオブザーバーを走らせるホストは、Vue のクロージャを写すことなくその挙動を再現します。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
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
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**プロップ** — `BlankCanvas`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## アクセシビリティ

- ルートはただの div です。`ariaLabel` はその `aria-label` になりますが、ロールのない div は **名前付きの領域ではありません**。支援技術はそのラベルをたいてい無視します。サーフェスをランドマークにする必要があるなら、`<main>` / `<section>` のランドマークで包むか、ラッパーにロールを与えてください。ラベルだけでは足りません。
- コンポーネントはフォーカス可能な要素もタブの停止点も寄与しません。キーボードの操作口はすべてホストのものです。
- オーバーレイのレイヤーは `pointer-events: none` で、子ごとに有効化し直しています。これはヒットテストの規則であってアクセシビリティの規則ではありません。オーバーレイの子はタブ順に残るので、ここに組む HUD は自前のフォーカスを管理し、キャンバスのキーボードジェスチャを飲み込んではいけません。
- マウントには `role="application"` がないので、スクリーンリーダーはその上でブラウズモードにとどまります。独自のキーボードモデルを実装するレンダラーは、この箱ではなくホストによってアナウンスされるべきです。
- 準備ができた遷移をアナウンスするものは何もありません。`onMount` に反応して読み込みを始めるホストは、結果を自分でアナウンスすべきです。`data-ready` はスタイルのための手がかりであって、ライブ領域ではありません。

## 関連コンポーネント

- [NodeCanvas](./node-canvas.md) — 内容の上のカメラのサーフェス。空のマウントから一段上がったもの。
