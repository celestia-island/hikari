---
title: ツールチップ
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip

`HkTooltip` は軽量なヒントです。トリガーにアンカーされたテキストの吹き出しで、ホバーまたはフォーカスのあと短い遅延を置いて表示され、ポインターかフォーカスが離れると消えます。Vue 側では同じコンポーネントが 2 つ目のモード `trigger="click"` も持ち、吹き出しを独自のアクション付きの小さな確認サーフェスに変えます。

- コントロールを*説明する*注記に使います。字形の意味、切り詰められた値、キーボードショートカットなどです。テキストに加えて、クリックモードでは判断が付きますが、選択肢のメニューには決してなりません。リストには [PopupSelect](./popup-select.md)、内容を持つパネルには [Popover](./popover.md) を使ってください。
- ホバーモードでは、利用者がクリックしなければならないものを吹き出しに入れることはできず、吹き出しがポインターを遮ることも決してありません。スタイルシートが `pointer-events: none` を設定するので、ヒントがそれを呼び出したクリックを食べることはありません。クリックモードは吹き出しが見えている間だけポインターイベントを戻します。
- これは [Popover](./popover.md) の上ではなく隣に位置します。どちらもポップアップマネージャーのサーフェス（ツールチップの帯）で、どちらも [FloatingLayer](./floating-layer.md) からは組み立てられていません。[SelectPanel](./select-panel.md) と [PopupSelect](./popup-select.md) はこれを描画しません。セレクトの行にツールチップを付けるかはホスト自身の判断です。

## インポート

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

Rust の形は `Tooltip(TooltipProps { … })` で、トリガーは `children: Element` フィールドであり、`rsx!` の中でコンポーネントの子として直接書くこともできます。すべてのプロップを省略でき、`text` の既定は `""`（Vue でも任意で、`default: ""` の `String` です）、`placement` は上、`delay` は 300 ms です。

## ホバー、フォーカス、遅延、4 つの側

ツールチップは `mouseenter` と `focusin` で動き出します（フォーカスのイベントはバブルするので、ラッパーは `focus` / `blur` ではなく `in` / `out` の組を使います）。`delay` の後に吹き出しが現れ、離れるとそれを隠して待機中の表示を取り消します。Vue ランタイムでは、フォーカス経由の表示はプラットフォームの `:focus-visible` のヒューリスティックに従います。スクリプトが**ポインター**操作の後に置いたキャレット——マウスでウィンドウを開いたときに最初のコントロールへフォーカスを置く、ホストのスクリプトがフォーカスを動かす——はキーボード表示と見なされず、吹き出しは出ません。ただし**キーボード入力を受けるコントロール（`input`、`textarea`）は例外**です。プラットフォームは常にそれらを focus-visible と見なすため、マウスで開いたウィンドウでも title 付きのテキスト欄は吹き出しを出します。**キーボード**で開いたウィンドウは、フォーカスしたコントロールの吹き出しを保持します（それがキーボード読者への手がかりです）。疑似クラスの無いエンジンでは従来どおり、どのフォーカスでも表示します。フォーカスで出た吹き出しは、トリガーの外で次に **`pointerover`** が起きたときに収まります（収まらせるのは外部要素に「入った」瞬間で、その内側での動きではありません）。Rust ミラーにはどちらの規則もありません——「アクセシビリティ」の `[D]` 注記を参照。`text` が空なら何も表示されません。空の吹き出しは吹き出しがないより悪く、どちらのランタイムもそれを防いでいます。

配置は 4 つの側の 1 つで、`top`（既定）、`bottom`、`left`、`right` であり、8px の間隔を持ちます（Rust 側では `TOOLTIP_GAP_PX`、Vue の `runtime/tooltipPosition.ts` でも同じ `TOOLTIP_GAP_PX`）。形状はどちらの側でも**純粋関数**です。`tooltip_position_declarations(rect, placement, max_width)` は Vue の順序で 5 つの宣言、`width: max-content`、任意の `max-width`、`top`、`left`、`transform` を返し、`tooltip_position_style` がそれらを 1 つのインライン文字列に結合します。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

2 つのカードは同じ DOM の契約を描画します。`span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger`（ボタン）と、`div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content` です。違いは吹き出しが*どのように*見えるようになるかで、そしてこのページのカードではどちらの吹き出しも見えていません。静的なプレビューはトリガーにホバーできないからです（下の注意を参照）。

> **スナップショットは隠れた状態を示します（Rust、意図的に）。** Vue は最初の動作のときに遅延してポップアップをマウントし、`.hk-tooltip-visible` を切り替えます。Rust のミラーは初回描画からポップアップを描き、スタイルシート自身の `opacity: 0` がそれを不可視に保ちます（`HkTooltip.scss` のルールの doc コメントがそう述べています）。どちらの例も吹き出しを開かず、静的なプレビューはトリガーにホバーできません。したがって可視の吹き出しは**このページの例には含まれません**。TSX のカードでは同じ 2 つのボタンが、ホバーまたはフォーカスのあと遅延を置いて本当にそれを表示します。

`[D]` **可視状態を運ぶものが設計上異なります。** Vue はクラスを切り替え、Rust のミラーはポップアップのインラインの `opacity`（0 ↔ 1）を書きます。これは `.hk-tooltip-visible` のルールが運ぶのとまったく同じ宣言です。tairitsu 0.5.22 ではコンポーネント本体のフックが描画スコープ付きで、1 回の描画しか生きない `visible` フラグは親の再描画でリセットされてしまうからです。クラスは Vue の形と、自分でそれを設定するホストのためにスタイルシートに残ります。

`[D]` **可視のリングは配置後に点灯します（2026-12-16）。** Vue の `hk-tooltip-visible` クラスは `visible && placed` に掛かっています。新しくマウントされたバブルは、配置パスが座標を書き込むまで `hk-tooltip-unplaced`（スタイルシートの `visibility: hidden`）を帯びるため、固定位置のバブルが静的な位置——`body` の末尾——に描画されてからトリガーへ移動することはありません。Rust のミラーは影響を受けません。テレポートを持たず（ポップアップはアンカーの位置にその場で描かれる）、初回フレームは既にアンカー上にあり、`reveal()` は今までどおり `opacity` を直接書きます。

`[D]` **遅延マウントは再現されていません。** Vue のポップアップは最初の動作の後にしか存在しません（一度もホバーされないツールチップの密なタグリストは、テレポートされたノードも、帯の登録も、ポインターの配線も消費しません）。Rust のミラーは初回描画からポップアップを描き、ポップアップマネージャーに登録することは決してありません。

## Rust のミラーがしないこと

Rust の形状は Vue の配置パスの**最小**の変種です。アンカーの計算は Vue のものですが、3 つのものが欠けており、しかも偶然ではなく意図して欠けています。

- `ancestorZoom(document.body)` の除算（`runtime/cssZoom.ts`）。この係数は CSS ズームを持たないどのルートでも 1.0 です。
- `applyTooltipPosition` の計測とクランプのパス（反転、上限、縮小、ビューポートの余白へのクランプ）。余白を越える吹き出しは反転も縮小もされず、アンカーの配置を保ちます。
- `afterLeave` のエッジと退出のトランジションのドライバーがあるため、報告すべき「退出完了」のイベントがありません。

`max_width` はそれでもスタイルシート自身の 280px の上限を上書きし、Vue が書くのと同じ位置に書かれます（`width` が先、それから `max-width`）。

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

上限がこの 2 つのカードの要点です。同じ長いテキストがスタイルシートの 280px ではなく `max-width: 120px` で折り返されます。Rust 側ではポップアップのインラインスタイルが初回描画から `width:max-content;max-width:120px` で、TSX 側では吹き出しが動き出したときに書かれます。どちらのカードも折り返されたボックスを静的に示せません。TSX のトリガーにホバーするか、Rust の例を wasm ビルドで実行してください。

キーボードのモデル（ミラーする必要があるホスト向け）：通常の使用では `ArrowDown` / `ArrowUp` と `Enter` はトリガーに属し、ツールチップ自身はキーを所有せず、ホバーモードでは Escape は何もしません。クリックモードでは Vue の形が Escape とトリガーと吹き出しの外側のポインター押下で閉じ、フォーカスをトリガーへ戻します。

> **Rust のミラーが走らせられないもの：タッチ。** Vue はタッチかペンの押下を `runtime/touchHint.ts` に渡します（`armTouchHint(wrapper, text, { pointerId, origin })`）。長押しで上端にドッキングしたヒントバーが表示され、素早いタップでは何も表示されず、押下の合成マウスイベントは 600 ms の間抑止されます（`TOOLTIP_TOUCH_SUPPRESS_MS`）。ミラーはその認識器を走らせられません。ドキュメントレベルのキャプチャリスナーが必要で、`tairitsu_vdom::DomOps` は要素スコープだからです。代わりに押下は `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }` として `on_touch_hint` を通じて出て行き、**ホスト**が自分の長押しを構えて `TouchHintBar` をマウントします。何も配線しないホストにはタッチのヒントが出ません。タップはアンカー付きの吹き出しへフォールバックせず、これはまさに Vue の「素早いタップでは何も表示されない」です。

> **ソースの欠陥（Rust）。** ポップアップの id は Vue のようにインスタンスごとに 1 回（setup の `popupSeq`）ではなく、**描画ごとに**（コンポーネント本体の中で `next_tooltip_id()`）割り当てられます。doc コメントもこれを認めており（「インスタンスごとに 1 回ではなく描画ごとに再割り当てされる」）、ハンドラーが古い要素を指せないよう計測用フック（`data-hk-tooltip-anchor`）を同期させ続けています。しかし Rust のツールチップが再描画されるたびに、ラッパー、`aria-describedby`、ポップアップの id が書き換わります。コンポーネントの外で id を捉えたもの（テスト、ホスト自身の `describedby` の配線など）は、次に親が再描画されたときに古くなります。

> **ソースの欠陥（Rust）。** `aria-describedby` はラッパーに**静的に**描画されるので、ページのすべてのツールチップ（決して表示されない密なリストの何千ものツールチップを含む）が恒久的な説明のリンクになります。Vue がリンクするのは遅延マウントされたポップアップが存在する（`visible` の）間だけで、だからこそ Vue のスクリーンリーダーはヒントが実際に上がっているときだけそれをアナウンスします。Rust 側では説明が常に付きます。これは意図的な取引（ポップアップのノードが常に存在するのでリンクは常に有効）ですが、フォーカス時に支援技術が読むものが変わります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**プロップ** — `Tooltip`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## アクセシビリティ

- 吹き出しは `role="tooltip"` で、ラッパーはそれを記述するアンカーです。Vue ではラッパーが**吹き出しが見えている間** `aria-describedby` を持ち、Rust のミラーは恒久的に持ちます。説明がいつアナウンスされるかに頼る前に、上のソースの欠陥を確認してください。
- ヒントは補助であり、唯一の名前には決してなりません。本当の意味はトリガー自身のテキストか `aria-label` に入れてください。ツールチップがブラーで消えるなら、決してホバーしないキーボードの利用者は何も得られません。
- ホバーモードはポインターイベントを取らないので、吹き出しがトリガーを覆うことも、自身がホバーされることもできません。ホバーのツールチップにリンクを入れないでください。設計上到達できません。
- `trigger="click"`（Vue）は別の契約です。吹き出しが `role="dialog"` になり、`aria-haspopup="dialog"` とラッパー上のライブな `aria-expanded` を持ち、開いたときにフォーカスを取り（`tabindex="-1"`）、Escape（フォーカスをトリガーへ戻します）と外側のポインター押下で閉じ、閉じたポップアップを `inert` にして、そのアクションが Tab の停止点にもアナウンスの対象にもならないようにします。「本当に実行しますか?」の形に使い、質問は `text` で渡してください。ダイアログの `aria-labelledby` のタイトルになります。
- タッチ：指の下のアンカー付きの吹き出しは、まさに検査対象の要素を隠してしまいます。だからこそどちらの側でも役目は上端にドッキングしたヒントバーへ渡されます。素早いタップでは何も表示されません。
- `[D]` Rust のミラーにはクリックモードも `inert` も閉じる操作の配線もフォーカスの戻しもありません。Rust 側の確認サーフェスは独自の `on_open_change` を持つ [Popover](./popover.md) であり、`Tooltip` ではありません。
- `[D]` Rust のミラーにはフォーカスのモダリティ判定もポインターへの譲歩もありません。`focusin` は（スクリプト由来でも）すべて表示し、focusout か mouseleave でのみ閉じます。従って、スクリプトがキャレットを置くウィンドウでは Rust 側のツールチップは依然として出ます。

## 関連コンポーネント

- [Popover](./popover.md) — インタラクティブな兄弟で、同じアンカー付け、本物のパネル、閉じる操作、フォーカスを備えます。
- [IconButton](./icon-button.md) — 字形のヒントで通常使うトリガーです。
- [PopupSelect](./popup-select.md) — コントロールの隣にあるものが説明ではなく選択である場合に。
- [FloatingLayer](./floating-layer.md) — 同じ帯のもう 1 つの側で、ウィンドウより長く残るクロームです。
