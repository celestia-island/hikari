---
title: ModalBreadcrumb モーダルパンくずリスト
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb

`HkModalBreadcrumb` はページではなく開いている**ウィンドウ**のパンくずリストです。アプリのヘッダーに重なる中央寄せの帯で、レイヤーの積み重ね、つまりすべてのモーダルとドロワー、さらに現在ウィンドウのようにページをブロックしているドロップダウン種のサーフェスを並べ、利用者がそこから段階的に抜け出せるようにします。積み重ねが 2 つのレイヤーに達するまでは何も描画しません。1 つのウィンドウには行き来する先がないからです。

- この帯のレイヤーはルーターではなくポップアップのレイヤースタックです。ルートをたどる軌跡には普通のリンクのパンくずを、積み重なるサーフェスについては `HkModal`、`HkDrawer`、`HkPopover` を参照してください。
- 各パンくずは 1 つのレイヤーの名前（ラベルの予算まで切り詰め）を示し、積み重ねの全体は最上位から順に完全な名前で「…」メニューに入ります。この帯はナビゲーションの補助であり、全一覧ではありません。
- この帯はクロームでありダイアログではありません。自分でウィンドウを開くことはなく、選択より上のレイヤーに閉じるよう求めるのは要求です。所有者が閉じるチャネルを登録していないレイヤーはそのまま残ります。

## インポート

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

Rust の形は通常の関数 `ModalBreadcrumb(ModalBreadcrumbProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略した `layers` は空のスタックで、何も描画しません。Vue の `visible` ゲートと同じです。

## スタックとそのパンくず

この帯は与えられたレイヤーを `z_index` で並べ替えます。スタックの描画順なので、最上位のウィンドウが最後のパンくずになります。ウィンドウ種（`modal`、`drawer`）は無条件に保ち、それ以外の種は `blocking` である間だけ保ちます。ブロッキングのフラグは、ドロップダウン種のサーフェスがボトムシートとしてドッキングされている間のものです。アンカー付きのデスクトップメニューはブロックしない添付であり、ここには決して現れません。残った各レイヤーが 1 つのパンくずになり、現在（最上位）のものがアクセントのクラスを受け取って、利用者が実際にいる場所へ目が向くようにします。パンくずの間はシェブロンで区切られます。

名前を持たないレイヤーが名前なしのままになることはありません。ローカライズされた最後の手段にフォールバックします。ウィンドウ種なら「Window」、ドロップダウン種のサーフェスなら「Menu」です。そのため名前のないウィンドウも素の「Layer 3」ではなく、ウィンドウとして読まれます。*空の*タイトルも同じフォールバックを受けます。Vue の `title || fallback` は null チェックではなく真偽値テストだからです。

`max_label_units` はラベルが描画できる最大長で、全角字形の単位（CJK の表意文字は 1、ラテン文字は 0.5）で数え、省略記号もその予算に含まれます。収まるラベルはバイト単位でそのまま描画され、収まらないものは切り詰められ、全体の名前を示すタップ可能なパンくずになります（最後の節を参照）。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

この組の 2 つの半分は対称ではありません。理由はスタックの出どころにあります。Vue には `layers` プロップがまったくありません。アプリのポップアップレジストリを読むので、この帯に何かを見せる唯一の方法は本物のウィンドウを開くことであり、ドキュメントのページはそれを残してはいけません。したがって TSX の半分はスタックなしでコンポーネントを描画しますが、これはその既定状態の正直な説明（何もない）でもあります。Rust の半分はスタックをプロップとして受け取り、完全で自己完結した 3 層の帯になります。

## 折りたたみ、トリガー、メニュー

スタックが帯より広いときは**先頭側**のレイヤーが「…」トリガーの裏へ折りたたまれ、末尾は普通に描画され続け、トリガーはメニューが開いている間は常にマウントされたままです。どの接頭辞が折りたたまれるかは Vue では計測された幅から、Rust では純粋な計算から決まりますが、答えはどちらも同じです。最も長く見える末尾が勝ち、最後のレイヤーは決して折りたたまれません。現在のレイヤーだけでもあふれる場合は、そのレイヤーが帯と自身の省略記号を保ちます。

`hidden_count` はトリガーの裏に何個の先頭レイヤーが収まっているかで、末尾が少なくとも現在のレイヤーを保つようにクランプされます。トリガーは本物の `<button>` で、`aria-haspopup="dialog"` と、メニューに追従する `aria-expanded` を持ちます。それが開くメニューはすべてのレイヤーを最上位から順に、帯のクランプが決して届かない完全な名前で並べます。行を選ぶと、そのレイヤーより上に積まれたすべてを閉じるようホストに求めます。

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

上の折りたたまれた帯は Rust の形だけです。TSX の対応物は前の組と同じ空の `<HkModalBreadcrumb />` で、レジストリのスタックがなければ何も描画しません。

## 2 つの形の違い

Vue はライブの DOM を計測します。各パンくずを画面外に複製したものが帯の定規になり、アプリのヘッダーがその中心線を与え、`ResizeObserver` がウェブフォントの差し替えでボックスが動いたときに折りたたみを決め直し、遅いティックが上端を再導出します。この帯はオーバーレイルートへテレポートし、スタイルシート一族のために上端の帯を `<body>` に公開し、2 つのポップオーバーの Escape を所有します。

**[D]** Rust のミラーには**計測 API がありません**。`hidden_count`、`strip_top_px`、`max_width_px` はホストが渡し、`None` はフォールバックの形状（上の間隔 1 つと帯の高さ 43px の半分）で描画しますが、複製は引き続き描画されるので、計測するホストは同じ定規を得ます。計測値をこれらの値に変える計算は通常の関数としてエクスポートされています。`modal_breadcrumb_fold_count`、`modal_breadcrumb_content_budget`、`modal_breadcrumb_strip_top`、`modal_breadcrumb_sheet_band` です。

**[D]** テレポートもオーバーレイルートもポップアップレジストリもありません。帯は置かれた場所に描画され、レイヤーのリストは `layers` プロップとして届きます。したがってメニューは Vue のメニューのように自身が登録したシートを落とせません。メニューのポップオーバーがブロッキングレイヤーとして登録されるホストは、その id を自分で `layers` から外さなければなりません。**[D]** Escape はミラーされた `Popover` が自身のパネルのために所有します。帯をより広い Escape の連鎖の中に置く必要があるホストは、そこでマウントしてください。すべてのレイヤーの行は、このコンポーネントが描画する `HkMenuPanel` / `HkMenuActionItem` の DOM フック（`hk-menu-list`、`hk-menu-action-item`）であり、それらのコンポーネントのインスタンスではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**プロップ** — `ModalBreadcrumb`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## アクセシビリティ

- 帯は「Window layers」と名付けられた `<nav>` で、`aria-live="polite"` を持ちます。レイヤーの出入りは、利用者の下で黙って変わるのではなく、領域の更新としてアナウンスされます。スタックは浅く保ってください。深いスタックは開くたびの再アナウンスの連発になります。
- ラベルは Vue 側では `hikari::modal.stackLabel`、Rust 側では `components.hk.modalBreadcrumb.stackLabel` で、同じ英語のリテラルが 2 つのキー名前空間の下にあります。片方の辞書にだけ翻訳を足すと、2 つの形が別の言語を話すことになります。
- 計測用の複製は `aria-hidden="true"` です。スクリーンリーダーの利用者が各レイヤーを 2 回ではなく 1 回だけ聞くためです。定規は各パンくずを自然な幅で完全に複製したもので、属性がなければアクセシビリティツリーの中で帯が二重になります。
- 切り詰められたラベルの `<button>` のアクセシブル名は、切り詰めた文字列ではなく**完全な**レイヤー名です。切り詰められていないラベルは素のテキストで、フォーカスの停止点を持ちません。したがって切り詰めたパンくずはキーボードで到達でき、起動すると全体を明かすサーフェスが開きます。
- 「…」トリガーは `<button>` で、`aria-label` の「All layers」、`aria-haspopup="dialog"`、`aria-expanded` を持つので、状態はメニューが現れる前にアナウンスされます。メニュー自体は `role="menu"` のリストで、`role="menuitem"` の行を持ち、現在のレイヤーが選択済みとしてマークされます。
- メニュー、全体表示、シートからの脱出は、Rust 側ではミラーされた `Popover` の仕事です。Vue 側ではどちらかのサーフェスが開いている間、帯自身が Escape を待ち受けます。

## 関連コンポーネント

- [DockBar](./dock-bar.md) — ページの端に浮かぶ、もう 1 つのクロームです。こちらは上端を横断します。
- `HkModal` — パンくずがその名前を運ぶウィンドウのレイヤーです。
- `HkDrawer` — モーダルとまったく同じようにスタックに加わる側面のレイヤーです。
- `HkPopover` — メニューと全体表示の両方が使う、アンカー付きかシートかの形を所有します。
