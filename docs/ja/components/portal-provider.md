---
title: PortalProvider ポータルプロバイダー
icon: door-open
component:
  layer: layer2
  group: popovers
  order: 230
  rust: PortalProvider
  rust_parts: [PortalRender]
---

# PortalProvider

`PortalProvider` は Rust のポータルレイヤーです。フローティングの項目（ドロップダウン、トースト、ツールチップ）をページの上に積み重ねる工程を所有し、項目ごとに 1 つのレイヤーを描くメンバー `PortalRender` を通じてそれらを描画します。ミラーされたポップオーバーのコンポーネントより前からある API サーフェスのプロバイダー側で、`use_portal()` が読む部分です。いくつかの古いウィジェット（検索候補のドロップダウンもその 1 つです）がこれを経由してオーバーレイルートに到達します。

`PortalRender` には独自のページがありません。`PortalProvider` が自分の出力の最後にマウントするレンダラーで、ホストが直接組み立てる唯一の方法は明示的な `Signal<Vec<PortalEntry>>` を使うことです（下の「項目を描画する」を参照）。

- 独自のポップアップのコードがすでに `use_portal()` を呼ぶ**旧式の** Rust サーフェスからのみ使ってください。新しいポップオーバーのコードは、独自のレイヤリングを持つミラーされたコンポーネント（[Popover](./popover.md)、[Menu](./menu.md)、[Tooltip](./tooltip.md)）を使うべきです。
- プロバイダーはレイヤーの**ホスト**です。コンテキストを公開し、固定のルートを開き、そこへ押し込まれたものを描画します。ドロップダウンの位置付け、ツールチップの配置、カードのスタイル付けは自分では行いません。それは `PortalRender` の項目レンダラーが行います。
- モーダル型のサーフェスはもはやポータルの項目ではありません。旧式の `PortalEntry::Modal` / `Popover` のバリアントは、ミラーされた `Modal` / `Popover` の一族とともに退役しました。残る種類は 3 つです。`Dropdown`、`Toast`、`Tooltip` です。

## インポート

```rust
use hikari_components::*;          // PortalProvider, PortalEntry, PortalMaskMode, PortalRender,
                                   // PortalPositionStrategy, TriggerPlacement, ToastPosition,
                                   // use_portal, generate_portal_id, PORTAL_ID_COUNTER
use hikari_components::prelude::*; // rsx!, VNode, Callback, Signal
```

**この側には Vue のコンポーネントがありません。** `packages/vue/src` は `HkPortalProvider` を出荷していません。Vue ではポータルはランタイム自身の仕事です（各ポップオーバー、トースト、ツールチップが自分をオーバーレイルートへテレポートし（`ensureOverlayRoot()`）、`usePopupManager()` で帯を登録します）。マウントするプロバイダーのコンポーネントはないので、これは Rust 専用のページです。

`PortalRender` には `hikari_components::portal::render::PortalRender` として、またルートバレルの `use hikari_components::*` を通じて到達できます（`pub mod render` にあります）。一方プレリュードはそれを運んで**いません**。`PortalContext` は `hikari_components::portal` から明示的に再エクスポートされています。

## プロバイダーがすること

1 つの項目リスト（`Signal<Vec<PortalEntry>>`）を作り、それを `PortalContext`（`entries`、`add_entry`、`remove_entry`、`clear_all`）として公開し、その子と、同じリストに束ねられた `PortalRender` を描画します。`use_portal()` はそのコンテキストを読み、ハンドルを複製するので、ウィジェットは項目を押し込み（`portal.add_entry.call(entry)`、構造体ではなく `Callback` フィールドを呼んでください）、取り除き（`portal.remove_entry.call(id)`）、レイヤーを一掃できます（`portal.clear_all.call(())`）。

項目の順序が描画の順序であり、積み重ねの順序でもあります。`PortalRender` は `z-index: 9999` の固定ルートの内側で項目に `10000 + index` を振ります。`remove_entry` は与えられた id と異なるものをすべて残し、`clear_all` はリストを空にします。

> **ソースの欠陥 — どちらのプロバイダーの記号も `rsx!` からは到達できません。** `PortalProvider` は `pub fn PortalProvider(children: Element) -> Element` として宣言されており、**`#[define_props]` のプロップ構造体を持たない**コンポーネントです。`PortalRender` は名前付きのプロップ型ではなくインラインの `#[props(default)]` の引数を取ります。`rsx!` のブロックの中ではどちらも失敗し、それぞれ同じマクロのエラーになります。

```text
rsx! { PortalProvider { div { "…" } } }
  error[E0422]: cannot find struct, variant or union type `PortalProviderProps` in this scope

rsx! { PortalRender {} }
  error[E0422]: cannot find struct, variant or union type `PortalRenderProps` in this scope
```

どちらもこのドキュメントのワークスペースのライブの例で試され、どちらもコンパイル時に失敗しました（バイナリは作られていません）。`rsx!` はマクロが生成したはずの `<Name>Props` 構造体を探しますが、どちらの関数もそれを宣言していません。`PortalProvider` は直接呼ぶこともできません。その引数は素の `Element` ですが、マクロが呼び出せる形を存在しないプロップ構造体に書き換えたので、`PortalProvider(children_element)` は型の不一致で、`PortalProvider(PortalProviderProps { … })` は構造体の欠落で失敗します。直接の形を持つのは `PortalRender` だけで、`PortalRender(Some(signal))` は `rsx!` のブロックの外でコンパイルされます。どちらもフェンスの本体にはなれないので、このページはライブの Rust の例を持ちません。下の断片は呼び出し箇所の形として扱ってください。

## 項目を描画する

`PortalRender` は `entries: Option<Signal<Vec<PortalEntry>>>` を取り（既定は `None` で、何も描画しません。ルートも `div` もありません）、各項目を 3 つのレンダラーの 1 つに写します。

- **`Dropdown`** — ビューポートを覆う `position: fixed` のオーバーレイで、`pointer-events: auto`、スタイルシートの暗くしたか透明なオーバーレイの面（`mask_mode`）を持ち、その上に項目の `strategy` が置くドロップダウンのサーフェスが来ます。`Fixed(x, y)` はその座標に落とし、`TriggerBased { placement }` は `trigger_rect` から計算し、`MouseBased` も `TriggerBased` の経路に落ち着きます。オーバーレイのクリックは項目を閉じ、`close_on_select` があれば内側の `.hk-menu-item` のクリックも閉じます。
- **`Toast` の項目** — `position`（`TopLeft` … `BottomRight`、既定は `BottomRight`）で 6 つの位置の 1 つに固定される `position: fixed` のボックス（`hk-toast`）で、ビューポートの端から 16 px 内側です。
- **`Tooltip` の項目** — `trigger_rect` と `placement`（12 方向すべて）から置かれ、ビューポートの 8 px 内側にクランプされた吹き出しで、任意の矢印要素を伴います。

項目は 2 つの段階でアニメーションします。request-animation-frame を通じて `Appearing` → `Visible` へ、そして `Disappearing` → 200 ms 後の除去へ進むので、動きとともに開閉するサーフェスが突然取り除かれることはありません。wasm でないホストではアニメーションの枝はコンパイルから外され、項目は目標の状態で描画されます。`use_animated_portal_entry` は各段階をログにも書くので、他所のミラーがこのレイヤーを使わない理由でもあります。

```rust
// Inside a component that sits under a mounted provider:
let portal = use_portal();
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Toast {
    id,
    position: ToastPosition::TopRight,
    children: my_toast_element,
});

// A card the caller hands to a dropdown entry, built as an element:
let card = rsx! { div { class: "hk-menu-item", "Archive" } };
let id = generate_portal_id();
portal.add_entry.call(PortalEntry::Dropdown {
    id,
    strategy: PortalPositionStrategy::TriggerBased { placement: TriggerPlacement::BottomLeft },
    mask_mode: PortalMaskMode::Transparent,
    children: card,
    trigger_rect: Some((anchor_x, anchor_y, anchor_width, anchor_height)),
    close_on_select: true,
});
```

## 項目の型

`PortalEntry` が入力の契約で、3 つのバリアントが各レンダラーに必要なものを運びます。

- `Dropdown { id, strategy, mask_mode, children, trigger_rect, close_on_select }` — `trigger_rect` はビューポート座標の `(x, y, width, height)` で、`children: Element` です。
- `Toast { id, position, children }` — `position: ToastPosition`、`children: Element` です。
- `Tooltip { id, trigger_rect, placement, content, arrow }` — `content` は**`String`** なので、このレイヤーを通るツールチップは構造上プレーンテキストです。

`PortalContext` が持つのは `entries`、`add_entry`、`remove_entry`、`clear_all` だけで、`add_toast` / `add_dropdown` / `add_tooltip` のヘルパーは**ありません**。押し込みはすべて、呼び出し元が 3 つの `PortalEntry` のバリアントの 1 つとして組み立てます。

`generate_portal_id()` は `PORTAL_ID_COUNTER` からプロセスで一意の id（`portal-0`、`portal-1`、…）を配るので、項目を押し込むホストがキーを発明する必要はありません。

<!-- api:start -->
## API

### Rust

**プロップ** — `PortalProvider`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |


**プロップ** — `PortalRender`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `entries` | `Option<Signal<Vec<PortalEntry>>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- ポータルのルートは `pointer-events: none` と `z-index: 9999` を持つ固定の `div` です。ロールもランドマークも名前も加えないので、その中のものがポータルだからといって違ってアナウンスされることはありません。
- フォーカスは管理されません。ドロップダウンやトーストの項目を押し込んでもフォーカスを移さず、閉じ込めず、除いたときに戻すこともありません。フォーカスの循環（「ここから開き、閉じるとここへ戻る」の契約）が必要なホストは、項目そのものの周りで実装しなければなりません。
- `Dropdown` のオーバーレイはクリックで閉じますがダイアログではありません。`role="dialog"` も `aria-modal` も Escape の扱いもありません。したがってポータルのドロップダウンは、支援技術に自分をモーダルとしてアナウンスしません。
- ツールチップの項目は吹き出しを置きますが、トリガーに `aria-describedby` を付けず、内容に `role="tooltip"` も与えません。スクリーンリーダーの利用者はそこから何も聞こえません。テキストが意味を支えるときは、同じ文を本物の [Tooltip](./tooltip.md) に通してください。
- トーストの項目のレンダラーは非公開の `ToastPortalEntry`（そのボックスは `div.hk-toast`）です。公開されたコンポーネントではないのでどのホストも直接は合成せず、ライブリージョンは中のトーストの内容から来なければなりません。
- Escape、スクロールのロック、フォーカスの復帰はすべてホストに属します。このレイヤーはキー入力を決して読みません。

## 関連コンポーネント

- [Popover](./popover.md) — 新しいコードが使うべき、ミラーされたアンカー付きのレイヤーです。
- [Tooltip](./tooltip.md) — 独自のレイヤリングを持つ、アンカー付きのホバーの吹き出しです。
- [Menu](./menu.md) — `Dropdown` の項目が先立つドロップダウンの一族です。
- [Toast](./toast.md) — トーストの話のコンポーネント側の、隅のスタックです。
