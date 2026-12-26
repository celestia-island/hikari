---
title: ポップオーバー
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover

`HkPopover` はライブラリの汎用的なアンカー付きサーフェスです。トリガーに固定され、DOM のフローからテレポートされたパネルで、12 の配置のいずれかを取り、デスクトップでは背後のページを暗くし、スマートフォンではボトムシートの形になります。所有するのはサーフェスだけで、内容はホストのスロットです。そのため「このコントロールの隣に何かを開く」インタラクションはすべてこれで組み立てられます。

- 内容がトリガーに属し、閉じられるべきときに使います。ヘッダーのボタンから開くフィルターパネル、行から開く詳細カード、ツールバーのコマンドから開く小さなフォームなどです。ホバーのヒントなら [Tooltip](./tooltip.md)（コントロールを入れられない吹き出し）、選択肢のリストなら [SelectPanel](./select-panel.md) か [PopupSelect](./popup-select.md) を使ってください。
- **これがこのグループの蝶番です。** [PopupSelect](./popup-select.md) はリストのレイヤーとしてこれをマウントし（Rust のミラーは文字どおり入れ子の `Popover` を描画します）、[Tooltip](./tooltip.md) は同じポップアップマネージャーの帯に載る軽量な兄弟です。[ContextMenuProvider](./context-menu-provider.md) と [SelectPanel](./select-panel.md) はこのコンポーネントではなく、一族の*サーフェス*の文法（`.hk-select-popout*` のキャンバスとインラインの `position: fixed` の形状）を借ります。[FloatingLayer](./floating-layer.md) と [AmbientLayer](./ambient-layer.md) は常時オンの 2 つの帯で、アンカー付きのサーフェスではありません。
- トリガーはホストのものです。このコンポーネントはボタンを描画せず、自分で切り替えず、いつ開くかも決めません。`modelValue` / `open` はどちらの側でも制御されます。

## インポート

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

Rust の形は `Popover(PopoverProps { … })` で、内容は `children: Element` フィールドです。`rsx!` の中ではパネルの内容をコンポーネントの子として**直接**書くことができ（既定スロットのミラーです）、どのプロップも省略できます。ただし `open` は既定が `false` なので、閉じたポップオーバーは何も描画しません。Rust の既定では `backdrop` が `true`、`placement` が `bottom` です。

> **Rust の `open` の既定は `false` で、Vue では必須のプロップです。** Vue は `modelValue` を `required: true` にしているので、そこには食い違う「既定状態」がありません。この差が刺さるのは `open: true` を忘れた Rust ホストだけです。また、このページの**すべての Rust の例が `open: true` を明示的に渡している**理由でもあります。そうしなければアンカー付きのパネルはスナップショットに映らず、開いていてもパネルはインタラクティブな実行環境ではなくインラインの形状から描画されるからです。

## 配置、形状、シートの枝

インスタンスは `reposition()` も公開し、次のアニメーションフレームでアンカーとパネルを再計測します。オブザーバーに見えないレイアウト移動（ビューアーのズームが祖先の transform を変えてアンカーを動かすがサイズは変えない等）の後にホストが呼びます。

12 の配置は `side` × `start | center | end` で、素の側（`top`、`bottom`、`left`、`right`）は*中央*を意味します。Vue はパネルが開くたび、またはビューポートが動くたびにアンカー要素を計測し、ビューポートの余白の内側で反転とクランプを行います。Rust の形は**矩形**（`PopoverAnchorRect { x, y, width, height }`）を取り、ホストが `platform::get_bounding_client_rect` や `anchor_rect_from_element_id("<id>")` で計測します。純粋関数 `popover_position_style(placement, anchor, offset)` が `left` / `top`（`Top*` / `Left*` の側では `bottom` / `right`）と位置合わせの `transform` を書きます。側のオフセットはどちらの側でも既定 4px です。

シートの枝は、Rust では `sheet_on_mobile` とライブのビューポート幅（`< 768px`）で、Vue では `useBreakpoint().isMobile` で切り替わります。シートの枝ではパネルが `role="dialog"`、`aria-modal="true"`、`tabindex="-1"`、グラバー、タイトルの帯、閉じるボタンを運びます。アンカー付きの枝は `role="dialog"` を持ち、それ以外にモーダルなところはありません。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding` はクレートの共有インセット enum を取ります。すべてのコンテナが読む同じ `HkPad` のスケールです。それは `hikari_components::utils` にあり、プレリュードにもクレートのルートにもありません。そのため上の 2 つ目の Rust のフェンスは独自の `use hikari_components::utils::HkPad;` 行を運んでいます。エンジンのフェンスラッパーはルートのグロブとプレリュードしかインポートしないからです。`padding` を省けば、その行は決して必要になりません。

2 つのカードは同じ修飾子で同じ開いたパネルを描きます。`role="dialog"` と `aria-label="Details"` を持つ `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content` です。TSX のカードは本物のポップオーバーのように振る舞います。トリガーを押し、他のどこかをクリックし、Escape を押します。Rust のカードは開いた枠の静的な表明で、枠線のある舞台に置かれて全体を暗くしてしまうため `backdrop: false` です。

> **スナップショットの注意。** Vue のポップオーバーは開く動作（`machine.mounted`）の後でしかマウントされないので、静的スナップショットに映るのは `open` が最初から `true` だからにすぎません。Rust のミラーは `open: true` なら初回描画から描き、待つべきアニメーションの機械がありません。Rust のカードが退出のトランジションを示せない理由もこれです。

`[D]` **Rust では自動反転もクランプもありません。** ミラーは配置された側と位置合わせをそのまま使います（Vue の `autoFlip: false` の経路です）。反転とクランプにはパネルの*計測された*ボックスが必要で、クレートには ref と計測を組にする仕組みがないからです。実際上は、ビューポートの端に近い Rust のパネルはあふれることがあり、ホストが収まる配置を選びます。

## 閉じる操作：盾、ホスト、そしてそこにないもの

Vue はパネルが開いている間、キャプチャフェーズの `document` のクリックリスナーを入れます。`closeOnBackdrop` がそれをゲートし、背景がページを暗くするかどうかに関係なく適用されます。またアンカー（`anchorRef.contains(target)`）は除外し、さらに重要なことに*より上位の*ポップアップレイヤーも除外するので、入れ子のポップアウトの中の選択肢を選んでも親のパネルが閉じてしまうことはありません。

Rust のミラーは同じルールを保ち、クレートのページ全体の外側クリックの盾（`overlay::outside_click`）を再利用します。アンカー付きの枝が開いている間、レイヤーホストの外側かつ `anchor_selector` の外側のクリックが、`on_open_change(false)` を通じて閉じるようホストに求めます。**トリガーのセレクターを `anchor_selector` に渡してください。** そうしないとトリガーのクリックが、トリガー自身の切り替えが走る前にパネルを閉じてしまい、切り替えがそれを開き直します。

`popover_shields(close_on_backdrop, sheet_branch)` がそのゲートの純粋な表明です。アンカー付きの枝だけで、しかも `closeOnBackdrop` が許すときだけです。シートの枝は自分のスクリムで閉じます。

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

2 つのカードは「閉じる操作はホストが所有する」形を示します。TSX 側では `backdrop={false}`（ページを暗くしない）で、開いているパネルの外側をクリックすると閉じるのを観察できます。背景のないポップオーバーも、`closeOnBackdrop` が別段に言わない限り外側のクリックで閉じるからです。Rust のカードはその経路を完全に無効にし、さらに `anchor_selector` を渡します。これがどの要素がトリガーかを伝える唯一の方法です。Rust のカードは `#details-trigger` を決して描画しません。スナップショットには描くべきトリガーがなく、セレクターは待ち受けるページがなければ不活性です（次の注意を参照）。

> **スナップショットに示せないもの（Rust）。** `outside_click::arm` はサーバー / ネイティブのプラットフォームでは `false` を返します。待ち受けるドキュメントがないからです。そのためレンダリングされたスナップショットでは、レイヤーホストは `data-hk-outside` 属性を**一切**持ちません。振る舞いはブラウザービルドに存在し、ここに示すマークアップは正直な静的フレームです。属性の不在を「盾が機能しない」と読まないでください。

> **ソースの欠陥（Rust）。** `Popover` の Escape の扱いには Vue の `onPanelKeydown` と違い `defaultPrevented` のガードがありません。Vue はスロット内でキーをすでに消費したコントロールに意図的にキーを譲り（`HkModal` / `HkDrawer` の優先順位のルールです）、Rust のミラーは無条件に閉じます。独自の Escape の扱いを持つパネル（入れ子のセレクト、先行入力など）は、同じ押下でポップオーバーを閉じ*かつ*内側のハンドラーを走らせます。修正されるまで、Escape を所有するコントロールを Rust の `Popover` の 1 階層内に入れ子にしないでください。

> **ソースの欠陥（Rust）。** シートモードの `aria-modal="true"` は Vue が出すとおりにミラーも出しますが、Rust のミラーでフォーカスをトラップしたりシートへ移したりするものはありません（`tabindex="-1"` は出力されますが、フォーカスは決して置かれません）。フォーカスがトリガーに残ったままのダイアログ扱いのサーフェスは、支援技術の利用者が気付く矛盾です。Vue の形は開いたときにパネルへフォーカスしますが、Rust ではホストが行わなければなりません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**プロップ** — `Popover`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## アクセシビリティ

- アンカー付きのパネルは `role="dialog"` で、`title` を `aria-label` にします（Vue は `title || undefined` を渡し、Rust は空のタイトルを落とします）。これは**非モーダル**です。`aria-modal` と `tabindex` が付くのはシートの枝だけです。タイトルを付けてください。タイトルのないポップオーバーにはアクセシブル名がまったくありません。
- シートの枝は `aria-modal="true"` を追加し、フォーカスを（`tabindex="-1"` で）取り、閉じるグラバーと、ローカライズされた「Close」で名付けられた ✕ ボタンを持つ見出し行を加えます。モバイルではポップオーバー*が*ウィンドウのレイヤーです。その中に 2 つ目のダイアログを置かないでください。Rust ではフォーカスの半分が起きません。上のソースの欠陥を参照してください。
- `closeOnBackdrop` が左右するのは偶発的な*閉じる操作*であって、閉じられるかどうかではありません。Vue はモーダルスタックのパンくずがシートを閉じるときにはこれを参照せず、シートは常に自身の ✕ を描画します。「モーダル」のスイッチとして転用しないでください。
- Escape は、**中のコントロールが先にキーを消費した場合を除いて**パネルを閉じます（Vue は `defaultPrevented` を確認します）。この優先順位が入れ子のセレクトだけを閉じさせます。
- ポップオーバーは開いている間、アンカーとその子孫のネイティブの `title` ツールチップを抑止するので（Vue）、開いたサーフェスの上でホバーのヒントが発火できません。開いた*後*に部分木へ追加されたタイトルは抑止されません。それらは意図された内容です。
- Rust: フォーカスの管理はありません。ホストが開いたときにパネルへフォーカスを移し、閉じたときにトリガーへ戻し、より大きなウィンドウの中のサーフェスとしてホストする場合は Escape でパネルを閉じなければなりません。
- `[D]` Vue の `mouseenter` / `mouseleave` の emit はパネル全体で発火するので、ホストは開く → 離れる → 閉じる → 入る のループなしに、トリガーとパネルの間を渡るホバー意図の動きを実装できます。Rust のミラーにはその組がありません。

## 関連コンポーネント

- [PopupSelect](./popup-select.md) — このレイヤーの上に組まれたセレクターです。
- [Tooltip](./tooltip.md) — テキストのヒントのための、ホバー専用の兄弟です。
- [SelectPanel](./select-panel.md) — 同じキャンバスと形状を借りるドロップダウンのサーフェスです。
- [FilterTrigger](./filter-trigger.md) — ポップオーバーのパネルをホストするヘッダーの機能です。
- [FloatingLayer](./floating-layer.md) — トリガーのパネルではなく、ウィンドウのスタックより長く残るページクロームです。
