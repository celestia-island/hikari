---
title: TouchHintBar タッチヒントバー
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar

`TouchHintBar` はライブラリのタッチ版ツールチップの話の Rust 専用の半分です。ビューポートの上端中央、指から離れた位置にドッキングし、要素の長押しが何を意味するかを示すヒントバーです。指はホバーできないので、マウスがアンカー付きの吹き出しを得る場所で、タッチの利用者は代わりにこのバーを得ます。説明する要素を決して覆わず、震える接触点を追いかけることもありません。

**この側には Vue のコンポーネントがありません。** Vue のライブラリは同じバーをコンポーネントではなく**ランタイム API** として持ちます。`installHkTouchHintBridge()` は `[title]` 要素の上にドキュメントレベルのタッチ / ペンの長押し認識器を導入し、`showHkTouchHintBar(text)` はバーを命令的に提示し、`armTouchHint(el, text, opts)` は 1 つの既知の要素のために認識器を構えます（`HkTooltip` が行う引き渡しです）。3 つともバーの DOM を自分で作り、出荷される `.hk-touch-hint-bar` のマークアップとスタイルシートは `runtime/touchHint.ts` / `runtime/touchHint.scss` の中にあります。だからこのページは Rust のコンポーネントだけを文書化しています。インポートすべき `HkTouchHintBar` はなく、上でいう Vue の行は発明された名前になってしまうからです。

- Rust のコンポーネントは、どの押下が長押しでヒントが何を言うかをすでに知っているホストで使います。これは**制御されたプレゼンター**（`visible` + `text`）であり、認識器ではありません。
- 認識器のタイミングは値と 1 つの純粋な述語としてエクスポートされているので、ジェスチャーを所有するホストは Vue の手触りを正確に再現できます。`TOUCH_HINT_HOLD_MS`（450）、`TOUCH_HINT_SLOP_PX`（10.0）、`TOUCH_HINT_LINGER_MS`（2200）、`touch_hint_move_cancels(origin, point, slop)` です。
- アンカー付きのホバーの吹き出しは別のコンポーネント（[Tooltip](./tooltip.md)）です。このページは指の経路です。

## インポート

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

Rust の形は `TouchHintBar(TouchHintBarProps { … })` です。`rsx!` の中ではどのプロップ（`text`、`visible`、`class`）も省略でき、`text` を省略すると空のバーを描画します。

## 表示と非表示

バーは `role="status"` と `aria-live="polite"` を持つ 1 つの `div` で、ヒントのテキストをテキストノードとしてだけ保持します（ヒントは決してマークアップではありません）。`visible` は表示の状態で、`is-on` を加えます。これはスタイルシートがアニメーションさせ、Vue のプレゼンターが切り替えるクラスです。隠れたバーもドキュメントには残ります。スタイルシートの `opacity: 0` が視覚的に隠し、テキストはホストが消すまで、空に見えるライブリージョンの内側に残ります。

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## ホストがバーに対して負うジェスチャー

このコンポーネントには**認識器もページレベルのリスナーもありません**。Vue の `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` に対するドキュメントのキャプチャリスナーは出荷される wasm の成果物からは届かないので、どの押下が長押しかはホストが決め、テキストを渡します。3 つの定数と 1 つの述語がそのホストを正直に保ちます。

- 押下は `TOUCH_HINT_HOLD_MS` の後にヒントになります。`TOUCH_HINT_SLOP_PX` を超える移動はそれを取り消します。比較は厳密なので、ちょうど slop 上の移動は依然として押し続けと数えられます。`touch_hint_move_cancels` がその計算で、ユークリッド的であり、軸ごとではありません。
- 指が離れた後、バーは `TOUCH_HINT_LINGER_MS` の間残ります。新しい押下、スクロール、Escape、ウィンドウがフォーカスを失うことのいずれかで即座に隠れます。それらはホストが結ぶリスナーです。
- Vue はさらに、押し続けの間だけアンカーのインラインの `user-select` / `-webkit-touch-callout` を守り、Android の長押しの `contextmenu` をちょうど 1 回呑み込みます。ここではどちらもホスト側の務めで、コンポーネントは誰のアンカーにもインラインスタイルを書きません。

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` は基底のクラスと `is-on` の後ろに追加されるので、描画は `hk-touch-hint-bar is-on page-hint` となり、ホスト自身のフックが最後に来ます。Vue のフォールスルー属性のマージとまったく同じです。

## Vue のランタイムとの差

> **ソースで宣言されている差。** Vue は最初の表示時にバーを作り、ミラーは初回描画から描画します。Rust のコンポーネントは命令的な経路から要素をマウントできないからです。ホストがテキストを供給するまでは何もアナウンスされません。`text` の既定が `""` で、空のライブリージョンには読むものが何もないからです。Vue はバーをポップアップマネージャーに登録し、帯の z をインラインに書きますが、クレートにはポップアップマネージャーがないので、スタイルシートの `--hk-overlay-z-tooltip` のフォールバックが積み重ねのすべてになります。またホストのクラスは Vue のフォールスルー属性ではなく `class` プロップとして届きます。

`touch_hint_bar_classes(visible, host_class)` はクラス文字列を自分で組み立てるホストのためにエクスポートされており、コンポーネントが出すのと同じ 3 つの部分の順序を返します。

<!-- api:start -->
## API

### Rust

**プロップ** — `TouchHintBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## アクセシビリティ

- バーは `role="status"` + `aria-live="polite"` です。割り込まずに 1 回アナウンスし、タッチの利用者にとって読めないネイティブのツールチップを置き換えます。
- 指にアンカーされておらずポップアップでもありません。アンカーへの `aria-describedby` の関係は作られないので、アナウンスはスクリーンリーダーの利用者が自分が押した要素に結び付けなければならない裸の文になります。ヒントは自己完結させてください（「This action…」ではなく「Hold to archive」）。
- 隠れたバーはそのテキストを DOM に保ちます。Vue 自身のプレゼンターも同じです。ライブリージョンに古い文が残ると混乱するなら、ヒントが退役するときに `text` を消してください。
- バーはフォーカスできず、キー入力も取りません。Escape はコンポーネントではなくホスト自身のリスナーが扱います。
- テキストのみです。文を渡し、決してマークアップを渡さないでください。また実用上のヒントに、解釈に色やアイコンを要する情報を積まないでください。

## 関連コンポーネント

- [Tooltip](./tooltip.md) — ホバーできるポインターのための、アンカー付きのホバーの吹き出しです。
- [Toast](./toast.md) — ジェスチャーではなくアプリが起こすメッセージのための、隅のスタックです。
- [PortalProvider](./portal-provider.md) — バーをページではなくポータルのルートの中に置くべきなら、Rust のオーバーレイレイヤーのホストです。
