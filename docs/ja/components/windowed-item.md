---
title: WindowedItem ウィンドウ項目
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem

`HkWindowedItem` は仮想化リストの 1 つの項目です。項目がスクロールウィンドウの内側にあるときは中身を描画し、外側にあるときは中身を伴わずに項目の**空間**だけを確保するラッパーです。その確保されたボックスが仕掛けのすべてで、中身がウィンドウを離れてもスクロールの長さが縮まないので、スクロールバーが震えることも、ユーザーがドラッグしている間にページがリフローすることもありません。そしてラッパーはどちらの場合も見えないので、どんな項目のマークアップでも中に入れて使えます。

- ラッパーが描画するのは**1 つ**の項目です。リスト、そのスクロールのルート、どの項目が存在するかはホストのものであり、このコンポーネントが答えるのは「この項目は今、子を描くべきか」だけです。
- Vue ではその答えがスクロールウィンドウのコンテキストと項目自身の幾何から来ます。Rust では答えは渡す `in_window` プロップで、同じ算術が純粋関数としてエクスポートされています。その非対称性が 3 つ目の節の主題です。
- ユーザーが底に達するにつれて**成長する**リストはこのコンポーネントではなく [InfiniteTail](./infinite-tail.md) です。テールは本物の行を追加し、中身を入れ替えることは決してありません。ウィンドウ化されたリストは、スクロールバーを信頼できる固定の長さを持ちます。
- Vue でスクロールウィンドウのコンテキストを公開するコンテナは、`windowed` モードの [ScrollContainer](./scroll-container.md) です。

## インポート

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

Rust の形は通常の関数 `WindowedItem(WindowedItemProps { … })` です。`rsx!` の中では要素形式 `WindowedItem { … }` になり、`children` を除いてどのプロップも省略できます。`children` 自身の `Default` は空の要素です。Vue の `as` は Rust では `tag` と綴られます（`as` は Rust のキーワードで、他のミラーも同じ改名をしています）。また `itemKey`、`estimatedHeight`、`overscanScreens` は `item_key`、`estimated_height`、`overscan_screens` になります。

## 2 つの腕：本物の中身と確保されたボックス

ルートの要素は常に 2 つのデータ属性を持ちます。`data-state`（`"real"` または `"placeholder"`）と `data-windowed-key`（項目の同一性で、ホストが渡さなければ存在しません）。本物の腕はデフォルトスロットを描画し、インラインスタイルを**持ちません**。プレースホルダーの腕はスロットの*不在*を描画します。子がまったくなく、`aria-hidden="true"` で、高さを確保するインライン宣言を 1 つ持ちます。ホストが項目を計測済みなら `measuredHeight`、それまでは `estimatedHeight`（デフォルト 96）です。

シートはそのボックスを無反応で透明にします。`pointer-events: none` と透明な背景なので、押下を受け取ることも面の上に描かれることもありません。それでもレイアウト上は本物のボックスで、それがスクロールの長さを安定させています。

`as`（Rust では `tag`）は要素を選びます。デフォルトは `div`、`ul` の中では `li`、記事のリストでは `article` です。ラッパーは `display: block` と `break-inside: avoid` 以外のクロームを足さないので、視覚的な構造はすべてもちろん項目自身のマークアップが所有します。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

スクロールウィンドウのコンテキストの外では、ラッパーは常に本物の腕を取ります。Vue は欠けたコンテキストを「照らし合わせるものがない」と扱い、Rust のミラーの `in_window: None` も同じことを意味します。したがって素の `HkWindowedItem` はそれだけでは普通のラッパーです。最初の例が包まれていない項目とまったく同じに見えるのはそのためです。

## 誰がウィンドウを決めるか

Vue ではラッパーが自分で決めますが、スクロールウィンドウのコンテキストの内側だけでです。ページはリストを `windowed` のスクロールコンテナに入れることでそれを公開します。マウント時にそのコンテキスト（スクロールのルートとデフォルトのオーバースキャン）を読み、描画された矩形と `clientHeight` を使って項目がルートの 1 オーバースキャン画面以内にあるかを判定し（バッファはルートの描画スケールでスケーリングします。ズームやスケールがかかったルートでは矩形がレイアウトの高さより大きくなるからです）、その後は `IntersectionObserver` で答えをライブに保ちます。その `root` はスクロールのルート、`rootMargin` はオーバースキャンをルート自身のボックスの上下のパーセンテージにしたもの（`Math.round(overscan * 100)%`）なので、画面の高さを仮定せずコンテナとともにスケールします。項目が再入すると高さを計測し直し、確保されたボックスが本物に追随します。

オーバースキャンは、項目の `overscanScreens`、次にコンテキストの値、次に 1 画面の順で解決されます。スケーリングの算術とマージンの文字列は Rust のミラーが `windowed_item_overscan_scale` / `windowed_item_in_buffer` と `windowed_item_root_margin` としてエクスポートするので、自前のオブザーバーを動かすホストも判定を正確に再現できます。

Rust のミラーはどちらの半分も実行できません（vdom に DOM のライフサイクルがない）。そのためメンバーシップは**制御されたプロップ**です。`in_window: Some(true)` が本物の腕、`Some(false)` が確保されたボックス、`None` が無条件に本物の腕（Vue のコンテキストなしのケース）を描画します。`measured_height` も同様にホストの最後の正の読み取り値を保持するプロップです。ミラーはそれを丸め込みません。丸め込むとボックスが確保する高さと黙って食い違うからです。

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens` はミラーのプロップのうち DOM に決して届かない唯一のものです。ホスト自身のオブザーバー——そして `windowed_item_in_buffer`——が消費する数です。Vue では代わりにオブザーバーのマージンに届きます。上の 2 つの例はどちらも本物の腕に解決される（ミラーのデフォルトの `in_window: None`）のは、静的な描画が示せる腕がそれだからです。

## 静止した 1 コマ

ウィンドウ化されたリストは動きによって定義されます。ユーザーがスクロールするにつれて行はウィンドウを離れ、そのボックスが後に残ります。スナップショットにはスクロールも、テールに対するビューポートも、オブザーバーもないので、**このページのすべての例は本物の腕を描画します**。プレースホルダーの腕は、静的な描画が示せない唯一のものです。スナップショットで確保されたボックスを読むには、Rust で `in_window: Some(false)` を明示的に渡してください（または Vue のコンポーネントを `windowed` のスクロールコンテナなしでマウントし、本物の腕を受け入れてください）。属性は `data-state="placeholder"`、`aria-hidden="true"`、そして `height:` の宣言 1 つです。

**[D]** まさにそのために存在するミラー専用のプロップが 2 つあります。`offset_top` は確保された高さの隣に `top:{V}px` を押します。ウィンドウ化された行を絶対配置するホストのためです。Vue は配置を完全にホストのフローに委ねており、このファイルはそれを発明できません。`offset_top: None` ならスタイル属性は Vue とバイト単位で同じです。そして `class` は、Vue がルートに自動でマージするクラスを、ミラーでは `hk-windowed-item` の後に追加して綴ったものです。

ウィンドウ化されたリストの項目はホストの関心事です。このコンポーネントは 1 つの項目を描画し、ループ、キー、全体の長さはページのものです。Vue 側のスクロールウィンドウのプロバイダー——[ScrollContainer](./scroll-container.md) の `windowed` モードが公開するもの——には Rust の対応物がありません。そこではスクロールのルートはホストに属し、オーバースキャンは各項目のプロップとして届きます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**プロップ** — `WindowedItem`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- 本物の腕は独自のロールを持たない普通の中身なので、項目の意味論は `as` が名付ける要素と、その中にホストが置くものから来ます。`as="li"` のラッパーの `ul` は本物のリストですが、それらを積んだ `div` はそうではありません。
- プレースホルダーの腕は `aria-hidden="true"` でポインターに無反応です。スクリーンリーダーが空のボックスに出会うことはなく、ポインターがそれを押すこともありません。確保された高さはレイアウトだけのもので、支援技術はユーザーがリストのどれだけ下にいるかを何も告げられません。そこには何もコンテンツがないので、これは正しいことです。
- ここでは何もフォーカスを管理しません。項目をウィンドウの外へスクロールすると、その中身は DOM から消えます。したがってフォーカスされた要素を保持する項目は外に出してはなりません。フォーカスされた項目をオーバースキャンの内側に保つか、ウィンドウが通り過ぎる前にフォーカスを安定したコントロールへ移してください。
- プレースホルダーにはアクセシブル名もライブリージョンのロールもありません。「21 行目から 40 行目を表示中」を読み上げたいリストは、これらのラッパーを通すのではなく自前のステータスのテキストで述べてください。
- プレースホルダーはできる限り推定値ではなく計測された高さを確保するので、キーボードやスクリーンリーダーのユーザーが動かすスクロールバーは安定したままです。大きく外れた推定値はスクロールを跳躍に変え、それは見た目の問題である前に使い勝手の問題です。

## 関連コンポーネント

- [InfiniteTail](./infinite-tail.md) — 本物の行で成長し、スケルトンのプレースホルダーと終了の注記を備えるリスト。
- [ScrollContainer](./scroll-container.md) — Vue でスクロールウィンドウのコンテキストを公開するコンテナ。このラッパーが読むのはその `mode="windowed"` と `overscanScreens` です。
- [CardList](./card-list.md) — 全体を届けられるほど短いリストのための、仮想化されていないリストの面。
- [Skeleton](./skeleton.md) — 確保が空白ではなく読み込み中に見えるべきときの、プレースホルダーの原子。
- [Table](./table.md) — ウィンドウ化されたデータが項目の列ではなく列のときの、表形式の兄弟。
