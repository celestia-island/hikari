---
title: ContextMenuProvider コンテキストメニュープロバイダー
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider

`HkContextMenuProvider` はアプリケーションのコンテキストメニューのマウント 1 回きりのホストです。アプリをこれで包めば、誰も引き受けなかったすべての右クリック（または長押し）がポインター位置のメニューになります。プロバイダーはアプリの部分木と、ちょうど **1 つ**のメニューサーフェスを描画し、それ以外は決して描画しません。

- アプリのルート付近に一度だけ置きます。行ごとのメニューはその仕事ではありません。独自のメニューを持つべき要素は（Vue の `useContextMenuTrigger()` で）ローカルに結び付け、プロバイダーはそれらの要求がすべて届く単一のサーフェスのままです。
- これは**ホストであり、メニューではありません**。行、階層、カスケードするサブメニュー、モバイルのボトムシートは、それがホストするメニューに属します。Vue 側ではそのメニューは `HkMenu`（ポップアップ版）で、Rust 側では `HkMenu` に Rust のミラーがないため、メニューの文法はホストの content スロットです。プロバイダー自身の寄与は 3 つ、状態、ポインターの形状、2 つの閉じる経路です。
- [Popover](./popover.md)（トリガーからぶら下がるパネル）と [SelectPanel](./select-panel.md)（セレクトフィールドのドロップダウン）と比べてください。このサーフェスには**独自のトリガーがありません**。ポインターがあった場所で開くので、その外側は*すべて*「外側」です。

## インポート

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

Rust の形は `ContextMenuProvider(ContextMenuProviderProps { … })` で、アプリの部分木は `children: Element`（既定スロット）、メニューは `menu: Option<Element>` です。`rsx!` の中ではアプリの部分木をコンポーネントの子として直接書くこともできます。閉じているとき、または `menu` なしで開いているときは、プロバイダーはアプリの部分木だけを描画し、それ以外は何もしません。

## 象限がどこへ育つかを決める

メニューは**ポインターに最も近い端から離れる方向へ**開きます。上半分の左なら `bottom-start`、右上なら `bottom-end`、左下なら `top-start`、右下なら `top-end` です。半分に分けるのは*ポップアップのビューポート*、つまりウィンドウからホストが確保したアプリのクロームの帯を引いたもの（Vue の `popupViewportRect()`）なので、デスクトップシェルの確保された帯の上で開いたメニューは、その下ではなく使える空間へ育ちます。ビューポートがまったくない場合（Vue では DOM なし、Rust では `viewport` プロップなし）は `bottom-start` になります。

パネルの形状は、**ポインター位置のゼロサイズのアンカー**（Vue の `pointAnchor`、Rust では `width: 0, height: 0` の矩形）に適用した共有のセレクトパネルの形状で、Vue の `HkMenu` の既定のアンカーオフセット 6px を伴います。だからコンテキストメニューは、独自の座標ではなく、一族の他のすべてのポップアップが座るのとまったく同じ場所に座ります。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

2 つのカードは**同じ絵ではありません**。そしてそれが正直な比較です。TSX のカードは本物です。Vue 側のプロバイダーは要求が来るまでサーフェスを描画しないので、その静的状態は素のアプリの部分木です。カードを右クリックするとメニューがポインター位置に現れます。Rust のカードには要求のチャネルがありません（`provide`/`inject` も `useContextMenu` もないからです）。そのためその状態*が*プロップです。`open` + `x`/`y` + `viewport` + `menu` が開いたサーフェスを静的に描き、ここでは (120, 96) のポインターの 6px 下の `bottom-start` のメニュー、`left:120px;top:102px` を、ホスト自身が書いた行（クレートの `Icon` による字形と、それからラベル）とともに描きます。

> **スナップショットの注意。** Rust のサーフェスは `div.hk-select-popout-host[data-side][data-align]`（HkSelectPanel のキャンバスで、`Select` のミラーがコンパイルするもので、このコンポーネントはスタイルシートを持ちません）が `div.hk-select-popout[aria-label]` を包み、その次にホストの `menu` が来ます。Vue は `HkMenu` + `HkSelectPanel` を通じて同じ文法を描画します。Rust 側ではここでの何もテレポートされないので、サーフェスは書かれた場所に描かれます。

## 制御された要求と、2 つの閉じる経路

Vue は `open`、`request`、`menuEpoch` を ref に保ち、`provide(CONTEXT_MENU_KEY)` を通じて `open(request)` / `close()` を公開します。開くたびに epoch が上がり、`HkMenu` のインスタンスが**再マウント**されます。置き換えられたメニューはきれいなカスケードの階層、きれいな戻るガード、ホバー中のサブメニューなしから始まり、スケジューラーを通じた閉じて開き直す切り替えと競合しません。

Rust のミラーにはインスタンスごとのコンポーネント状態も provide/inject のチャネルもないので、完全に**制御**型です。ホストが `open` を所有し、トリガーが `x`/`y`（任意の `viewport` を加えて）、`title`、`menu` の内容を与え、閉じる要求を `on_close` で聞きます。何も保存されません。2 つの閉じるチャネルはパネルでの Escape とサーフェスの外側のクリックで、どちらも同じ書き込み手を、開くたびにちょうど 1 回呼びます。

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

同じ 720×420 のビューポートの下半分が他の 2 つの象限です。Rust のカードのポインターは (400, 320) にあり垂直方向の中点より下なので、メニューは**上へ**育ちます。`data-side="top" data-align="start"` で、これが最初の例に示せないことの 1 つです。TSX のカードは別の道を取ります。`defaults` がアプリ全体の振る舞いを導入します（ウィンドウレベルの `contextmenu` リスナーで、要素レベルの結び付けに譲り、登録された寄与者に問い合わせ（組み込みのクリップボードメニューは編集可能な対象を主張します）、それ以外のどこでもプラットフォームのメニューを抑止します）。

> **Rust の欠落 — 既定の振る舞いなし。** Rust 側には `defaults` プロップも `registerContextMenuDefault(...)` に相当するものもありません。ミラーはホストが渡したものを描画し、ウィンドウでは決して待ち受けません。「右クリックは常に我々のもの」が欲しい Rust アプリは、自分で `contextmenu` リスナーを配線し、要求を渡します。

`[D]` **epoch もインスタンス状態もありません。** Vue の `menuEpoch` の再マウントは、新しいメニューをきれいに始めるためのものです。Rust のミラーはメニューのインスタンス状態を一切描画しない（階層と行はホストの内容です）ので、リセットすべきものがありません。そして 2 回のオープンの間でホストのカスケードメニューを*リセットする*ものもありません。カスケードを実装する Rust のホストは、開き直すときに自分でそれらを消さなければなりません。

`[D]` **内容のない**開く要求は Rust では何も描きません（`context_menu_surface_shown(open, has_menu)` がゲートで、問い合わせたいホストのためにエクスポートされています）。Vue の閉じた `HkMenu` もサーフェスをマウントしませんが、Vue の*開いた*要求で `items` の配列が空でも空の階層のボックスを描画します。退化した要求で両側が見た目まで同じでなければならないなら、ホストが渡す前に要求をフィルターしてください。

> **ソースの欠陥（Rust）。** `title` はパネルの `aria-label` になります（`aria-label={title}`、空なら落とされます）が、パネルは **`role="menu"` を持ちません**。そのロールと中の行はホストの `menu` 要素のものです。ロールを忘れた Rust のホストは、フォーカス可能なボタンを中に持つラベルのないポップアウトを出荷します。Vue 側はそのロールを `HkMenu` から得ます。上の例の `role="menu"` の行は省略できる飾りではありません。

> **ソースの欠陥（Vue）。** `close(announce)` は「開くたびにちょうど 1 回」`onClose` を発火すると文書化されており、`justSelected` のワンショットフラグは選択に続く `update:open(false)` がそれを 2 回目に発火させるのを止めるためにあります。そのフラグは**プロバイダー全体で共有される単一の真偽値**で、`onSelect` がそれを立てるのと同時に `request` を null にします。その間にセレクトのハンドラーが開いたメニューは古いフラグを継承し、その自分自身の閉じるはフックなしで呑み込まれます。Rust のミラーは閉じる書き込み手がちょうど 1 つ（Escape と外側のクリックの両方が `on_close` を呼びます）なので、二重呼び出しも欠落呼び出しも再現できません。だからこそ `onSelect` や `onClose` からメニューを開く Vue のアプリは、このフックを「選択なしで閉じた」の信頼できる信号として扱うべきではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**プロップ** — `ContextMenuProvider`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- サーフェスは `title` で名付けられ（`aria-label`）、**メニューのロールはホストのもの**です。階層に `role="menu"` を、行に `role="menuitem"` を付けてください。Rust 側ではプロバイダーからそのロールを渡すものは何もなく、Vue 側では `HkMenu` から来ます。
- Escape は**パネルから**メニューを閉じるので、キーが届くにはパネルがフォーカスを持たなければなりません。Vue の `HkSelectPanel` は開いたときにフォーカスしますが、Rust のミラーはしません。ホストが開いたときにフォーカスをメニューへ移し、それを開いた要素へ戻さなければなりません。
- どちらの側も外側の `click` で閉じます（Vue の `HkMenu` はキャプチャフェーズの `document` の `click` リスナーを入れ、Rust の盾はページのクリックを待ち受けます）。したがってメニューの内側で始まり外側で離された押下は、どちらの側でも閉じ**ません**。
- 右クリックはすべての利用者に使えるものではありません。コンテキストメニューが提供するものは、目に見える機能（行の末尾のメニューボタン、ツールバーなど）からも到達できなければなりません。コンテキストメニューはアクセラレーターであり、唯一の道には決してなりません。
- キーボードの利用者は Shift+F10 / コンテキストメニューキーでコンテキストメニューに到達します。これはフォーカス中の要素で `contextmenu` を発火するもので、Vue の既定の振る舞い（`defaults`）はすでにそれを経路として扱いますが、Rust のホストはキーを自分で扱わなければなりません。
- `[D]` Vue の `HkMenu` は 768px 未満で戻るガード付きの全幅のボトムシートを開きます。Rust のプロバイダーには**シートがありません**。ポップアウトはどの幅でも描画されます。シートの文法が欲しいホストは自分で 1 つマウントします。
- `[D]` Rust のミラーには自動反転もカスケードもキーボードの行移動もありません。それらは `HkSelectPanel` / `HkMenu` のランタイムの契約（計測されたボックス、階層ごとのパネル、ドキュメントのリスナー）です。象限はどちらの側でも*好み*です。Vue では選ばれた側が収められなければその後も反転しますが、Rust では何もしません。

## 関連コンポーネント

- [Popover](./popover.md) — トリガーからぶら下がる内容のためのアンカー付きサーフェスです。
- [SelectPanel](./select-panel.md) — このサーフェスが借りるドロップダウンのキャンバス（`hk-select-popout*`）と、ポインター位置に固定するパネルの形状です。
- [PopupSelect](./popup-select.md) — 「メニュー」が動詞を実行するのではなく値を選ぶときの、フィールド型のセレクターです。
- [FloatingLayer](./floating-layer.md) — ウィンドウより長く残らなければならないクロームです。このページのものはどれもモーダルの上に浮かびません。
