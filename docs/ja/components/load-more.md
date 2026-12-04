---
title: LoadMore もっと読み込む
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore

`HkLoadMore` は動的に読み込まれるリストの統一された下部インジケーターです。罫線に挟まれたストリップの中央にコントロールが 1 つあり、3 つの状態が同じ高さを共有します。`idle` はゴーストの「Load more」ボタン、`loading` は同じボタンが自前のスピナーをまとったもの、`end` はそれを控えめな一文（固定の文字列で件数を含みません）に置き換え、カウンターをその隣に残します。これによってクルーズパネル、テーブル、フィードがそれぞれ独自の「まだある」の行を発明することがなくなり、ユーザーの指の下で状態が変わってもアフォーダンスが跳ねなくなります。

- これはローダーではなく**インジケーター**です。コントロールを描画して `loadMore` を emit し、ページの状態、リクエスト、項目のリストはあなたのものです。
- このインジケーターを無限リストのテール全体——ページの取得中はスケルトン行、ボタンではなくスクロールで決めるときは見えないセンチネル——に変えるコンポーネントは [InfiniteTail](./infinite-tail.md) です。そのテールは手動モードと `end` 状態でこのコンポーネントを組成するので、2 つのページは同じストリップを両側から説明しています。
- 「同じリストの続き」ではない待ち——まだ行のない最初の読み込み——には、代わりに [SkeletonList](./skeleton-list.md) を使ってください。テールはすでにその 2 つのどちらかを選んでくれます。
- ボタンの隣のカウンターは `shown / total` を表示します。信頼できる総数がないときは省いてください。分母を推測した等幅のカウンターは、カウンターがないより悪いです。

## インポート

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `LoadMore(LoadMoreProps { … })` です。`rsx!` の中では要素形式 `LoadMore { … }` になり、どのプロップも省略できます。Vue の `loadMore` emit はそちらでは `on_load_more` になり、`state` の文字列は `LoadMoreState` enum（`Idle`（デフォルト）、`Loading`、`End`）です。

## 3 つの状態

状態はプロップであって内部のものではありません。コンポーネントは `idle` から離れることを決して自分で決めません。`idle` はシェブロンダウンのグリフを持つゴーストの `sm` サイズのボタンを描画し、押すと `loadMore` を emit します。`loading` は**同じ**ボタンを、その内蔵のスピナー付きで描画します。別のスピナーに差し替えるのではなく、アフォーダンスはその場で変形し、ストリップは高さを保ちます。`end` はボタンをまったく描画せず、終了の注記だけを描画します。その注記は `role="status"` のリージョンなので、フォーカスを奪わずに変更が読み上げられます。

`shown` と `total` は、届けられた件数と全体の件数です。カウンターが描画されるには両方が必要で、片方だけでは `3 / undefined` と表示されるのではなく無視されます。`end` 状態でもカウンターは残ります。ミラーの終了の一文は固定の文字列なので、その隣に `19 / 19` が描画されます。Vue は代わりに総数を一文に畳み込みます（`[D]` — 最後の節を参照）。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

ミラーの中の Rust の `Button` は `loading` の間 `disabled` を強制する（Vue の `disabled || loading`）ので、読み込み中の状態を 2 回押すことはできません。リクエストはすでに飛んでおり、2 回目の押下は同じウィンドウを求めることになるからです。

## 終了の注記とカウンター

終了の注記のテキストは、呼び出し側が何を知っているかに依存します。0 より大きい件数があればローカライズされた「All {n} items listed」の一文になり、件数がまったくなければ素の「All items listed」に劣化します。Vue は `total` がないとき `shown` にフォールバックするので、届けた分しか数えないリストでも数字を得られます。また `0` は「件数なし」として素通りさせます。「All 0 items listed」は完了ではなくエラーのように読めるからです。

カウンターは意図的に終了の注記の twin ではありません。描画されるのは `idle` と `loading` だけで、そこでは進捗（「3 / 19」）であり、2 つ目のステータスリージョンではなく普通のテキストなので、ボタンの名前の代わりではなく、その場で読まれます。

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** Rust のミラーには `useI18n` のフォールバックの連鎖がありません。`load_more_label` は Vue が出荷するのと同じ英語のフォールバックで同じ `components.hk.loadMore.*` のキーを読むが、終了の注記のための `{n}` の置換はありません。ミラーの `end` のラベルは固定なので、Rust の `end` 状態は「終わりに達した」の一文とそのカウンターのテキスト（`19 / 19`）を、総数を一文に畳み込むのではなく別々に読み上げます。Vue の一文が欲しい Rust のホストは、`load_more_count_text` で組み立て、自前のノードに描画します。

## ページへの配線

手動モードではボタン*こそが*トリガーです。ページにはスクロールのセンチネルがなく、ユーザーが明示的に次のウィンドウを求めます。リストが短いとき、リクエストが高いとき、あるいは周囲のページにすでに横取りされてはならないスクロールの持ち主がいるときに適した形です。

2 つの仕組みは重ねるものではなく代替です。リストの下に `HkLoadMore` **か** 自動のテールのどちらか一方をマウントし、両方はやめてください。そうしないと、一番下までスクロールしたページが同じ次のページのためにセンチネルも発火させ、ボタンも表示してしまいます。ここでは 1 組のフラグで足ります。下の例は、すべて届いたら `end`、タイマーがリクエストの代役をしている間は `loading`、それ以外は `idle` を読みます。[InfiniteTail](./infinite-tail.md) が文書化しているのと同じ導出で、`exhausted` が `busy` に優先し、1 つの busy フラグが最初のページと以降のすべてのページを覆います。

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

Rust の例は同じ 2 つの届いた行と `2 / 5` を読むストリップを持ちます。ボタンの押下はホストのものなので、スナップショットは Vue の例が始まる状態を示します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `loadMore` | — |

### Rust

**プロップ** — `LoadMore`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## アクセシビリティ

- idle と loading のコントロールは 1 つの本物の `<button>` で、`aria-label` が状態に追随します（「Load more」または「Loading…」）。ラベルを置き換えたスピナーも依然として説明されます。読み込み中はボタンが `disabled` かつ `aria-busy` でもあるので、二度押しできず、busy の状態が読み上げられます。
- 終了の注記は `role="status"` の要素です。現れたときにフォーカスを動かさずに読み上げられ、「リストは終わった」にまさに適しています。それ以外では控えめな素のテキストで、ボタンもタブの停止点もありません。
- ストリップを挟む 2 本の罫線は `aria-hidden` なので、ストリップのアクセシブルな中身はコントロールとカウンターだけです。
- カウンターは普通のテキスト（「3 / 19」）で、スクリーンリーダーはボタンの後に読みます。唯一の数字をここに置かないでください。ストリップが見えないユーザーには、終了の注記が総数を担う必要があり、実際に担っています。
- コンポーネントは idle 状態で独自のライブリージョンを足さないので、`loadMore` の後に行を追加するページは、到着をリストのリージョンで（それを所有するコンテナの `aria-busy` で）読み上げるべきで、ここではありません。

## 関連コンポーネント

- [InfiniteTail](./infinite-tail.md) — 手動モードと終了状態でこのコンポーネントを描画する、無限リストのテール。
- [SkeletonList](./skeleton-list.md) — ページの取得中にテールが描くプレースホルダーの行。
- [CardList](./card-list.md) — これらのストリップが通常下に収まるリストの面。
- [Table](./table.md) — もう 1 つの一般的なホスト。ウィンドウ化されたデータのテーブルは、このストリップを最後の行の下に置きます。
- [Spinner](./spinner.md) — 「より多くの行」ではない待ちのための、素の busy インジケーター。
