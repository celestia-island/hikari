---
title: InfiniteTail 無限テール
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail

`HkInfiniteTail` は無限リストの足場の DOM 側です。リストの本体の直後にマウントするもの（ページがすでに所有しているスクロールビューポートの中で。それを作ることは決してありません）で、これによってリストは「次のウィンドウは向かっている」「まだある、スクロールして」「それで全部だった」のいずれかを言う底を持ちます。状態とモードで選ばれる 4 つのアフォーダンスのうち 1 つを描画します。スケルトンのプレースホルダー行、ページが観測できる見えないセンチネル、明示的なもっと読み込むボタン、件数を運ぶ終了の注記です。

- このコンポーネントはテールだけです。ページの状態機械——どのページが取得中か、走査が尽きたか、失敗をどう再試行するか——はあなたのものです。コンポーネントの契約は、下に文書化された厳密な規則でフラグから `state` を導出することです。
- 手動モードと終了状態で委譲するストリップは [LoadMore](./load-more.md) です。ボタン、スピナーの変形、`shown / total` のカウンター、終了の一文はすべてもちらのコンポーネントに属します。このページはその周りの状態機械を、あちらのページはその中のクロームを説明します。
- プレースホルダーの行は [SkeletonList](./skeleton-list.md) で、[Skeleton](./skeleton.md) の原子から組み立てられます。`skeletonItemHeight` を実際の行の高さに合わせてください。そうしないと、本物の行が着地したときにリストが跳ねます。
- データが追加されるのではなくウィンドウ化される——スクロールの長さを固定して行を入れ替える仮想化リスト——ときは、項目のラッパーは [WindowedItem](./windowed-item.md) になり、テールはまったくありません。何が描画されるかを決めるのはフェッチではなくスクロール位置です。
- **スナップショットは静止した 1 コマです。** どちらの形も 4 つの分岐のうち 1 つだけを描画します。センチネルのオブザーバー、自動充填の再検査、`loadMore` の emit は、静的な描画が行わない実行時の振る舞いです。それについては下の節を参照してください。

## インポート

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `InfiniteTail(InfiniteTailProps { … })` です。`rsx!` の中では要素形式 `InfiniteTail { … }` になり、どのプロップも省略できます。Vue の `state` の文字列はそちらでは `InfiniteTailState` enum（`Idle`（デフォルト）、`Loading`、`End`）になり、Vue の `loadMore` emit は `on_load_more` です。状態は手で組むのではなく `infinite_tail_state(exhausted, loading, loading_more)` で組み立ててください。その関数が文書化された導出であり、そのまま移植されています。

## 状態の導出

まさにこれを、この順で束ねてください。

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` は実行中のどのフラグにも優先します。`loading` は最初のページ、`loadingMore` は以降のページで、どちらも `loading` に着地しなければなりません。`idle` を報告する最初のページは空のリストの上にセンチネルを描画し、短い最初のページは決して自動充填されないからです。ミラーは同じ規則を `infinite_tail_state` としてエクスポートするので、自前のページ機械を組むホストがテールの分岐から逸れることはできません。

ミラーは状態からアフォーダンスへの対応表も `infinite_tail_affordance(state, auto)` としてエクスポートします。Vue の描画関数が取るのと同じ 4 つの分岐です。加えて `infinite_tail_should_load(state, in_view)` があり、これは Vue の `maybeLoad` のガードです。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

4 つのカードが対応表のすべてです。1 つ目は auto と loading で、プレースホルダーの行があり、コントロールもテキストもありません。2 つ目は manual と loading で、もっと読み込むボタンがすでにスピナーをまとっており、リクエストの途中でアフォーダンスが消えることはありません。3 つ目は manual と idle で、ボタンです。4 つ目は終了の注記で、どちらのモードでも同一です。

## 自動モード：センチネル、先読み、再検査

`auto`（デフォルト）と `idle` のとき、テールは見えない `aria-hidden` のセンチネル——安定した矩形を持つ 1px のレイアウトの薄片——を描画し、`IntersectionObserver` が特定のスクロール要素の中ではなくブラウザのビューポートの中でそれを監視します。これによって、どの祖先がスクロールするかを知らずに、ネストしたスクローラーの下でも機能します。

`lookahead` はセンチネルがビューポートに達する前の助走路をピクセルで設定します。オブザーバーの `rootMargin` は `lookahead px 0px lookahead px 0px` になるので、ゾーンはビューポートの上**と**下に広がります。勢いよく上へフリックしてゾーンに戻るのも数えられます。デフォルトは 480 で、画面のおよそ半分です。ライブに変更すると、新しいマージンで再監視します。

交差だけでは、テールがまだ画面にある間にページが着地するケースを取りこぼします。オブザーバーは幾何的な変化なしには再発火しないからです。そこで `idle` **へ**の遷移のたびに、次のアニメーションフレームでセンチネルの矩形を再検査し、テールが実際にビューポートを離れるまで問い続けます。これが短い最初の画面のための自動充填の契約であり、空のリストの上の新しいテールが、ユーザーがスクロールすることなく自分を埋める理由です。

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` はアクセシブル名ではなく診断用のフックです。テストと DOM の検査のためにセンチネルに `data-label` として押され、センチネルは目に見えない幾何なので `aria-hidden` のままです。ミラーはそうした属性を 2 つ目、`data-lookahead` を足すので、ホストや DOM のテストが、監視すべきしきい値を読めます。**[D]** その属性に Vue 側の対応物はありません。

## 手動モード、終了の注記、emit される `loadMore`

`auto={false}` はセンチネルを完全に落とし、代わりに明示的なボタンを描画します。アフォーダンス*こそが*コントロールで、スクロールでは何も発火しません。終了の注記はどちらのモードでも描画されます。

Vue では `loadMore` が 2 か所から発火します。オブザーバーと再検査が同じガードを呼び、手動のボタンもそれを呼びます。ガードは厳格で、テールが `idle` であり、幾何の経路ではビュー内にあることが必要です。ここから文書化された非機能が得られます。**失敗したページの後の自動再試行はありません。** 失敗したページは機械の走査を終端させます。テールはセンチネルがビューに再入するたびに `loadMore` を emit し続け、各 emit はホストが自前の再読み込みの動詞を呼ぶまで何もしません。届けられた行は、ページが描く古いバナーどの下でも画面に残ります。テールからの自動再試行は固定の幾何でバックオフなしに再発火し、往復ごとに 1 リクエストになり、共有のレート予算を占有します。だからこそ事故としてではなく設計として断られています。

Rust のミラーにはオブザーバーも再検査も存在しない（後述）ので、`on_load_more` は手動のボタンのクリックからのみ発火し、[LoadMore](./load-more.md) 自身の emit とまったく同じです。

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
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
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## 静止した 1 コマと、ミラーがホストに委ねるもの

描画された例は状態機械の 1 コマにすぎず、このコンポーネントの仕事のすべてはコマを変えることです。上のスナップショットでは、自動のテールは 3 つのプレースホルダー行か 1px の薄片のどちらかを表示します。何も何かを観測せず、何も再検査せず、`loadMore` もページから出ていきません。ブラウザの振る舞いは、コンポーネントがライブなドキュメントにマウントされたときにだけ現れます。

Rust のミラーもそのドキュメントにマウントできません。しかも、より強い理由でできません。vdom には DOM のライフサイクルフックがないからです。したがって `IntersectionObserver` も、アニメーションフレームの再検査も、計測もありません。代わりにミラーは、ホストが自前のオブザーバーを動かして同じ判定に達するための純粋な述語をエクスポートします。

- `infinite_tail_root_margin(lookahead)` — `rootMargin` の文字列。上と下の同じ助走路を持ちます。
- `infinite_tail_sentinel_in_view(…)` — 再検査の背後にある矩形の算術。面積ゼロの早期脱出を含みます。
- `infinite_tail_should_load(state, in_view)` — ガード、つまり「自動再試行なし」の規則をコードにしたもの。
- `infinite_tail_lookahead_px(lookahead)` — 正規化。負または非有限の助走路は、ゾーンを反転させるのではなく `0` として読まれます。

文字列は重複していません。ミラーの終了の注記とボタンのラベルは、同じ `components.hk.loadMore.*` の i18n ファミリーの下の `LoadMore` ミラーから来るので、テールは独自のキーを足しません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `loadMore` | — |

### Rust

**プロップ** — `InfiniteTail`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## アクセシビリティ

- スケルトンのテールは `role="status"` と `aria-live="polite"` のリージョンで、その中に `aria-hidden` のリストを包みます。これによってスクリーンリーダーは、空のプレースホルダー行の列を歩かされることなく、リストがいまも埋まっていることを知らされます。メッセージが「何か読み込み中」より具体的である必要があるなら、ページでリージョンに独自の busy のテキストを与えてください（リストのコンテナの `aria-busy`）。
- センチネルは `aria-hidden` でポインターに無反応です。名前もロールも停止点も持ちません。その `data-label` はテストと DOM の検査用であり、読み上げられることは決してありません。ユーザーに何かを伝えるために使わないでください。
- 終了の注記と手動のボタンは [LoadMore](./load-more.md) のアクセシブルな要素です。前者は `role="status"` の一文、後者は名前付きで `aria-busy` のボタンです。どちらが存在するかをテールが変え、どちらも現れたときに読み上げられます。
- スケルトン行から終了の注記へ切り替えるときは、ライブリージョンに追加するのではなく中身を差し替えるので、読み上げは「尽きた」であり、リストの 2 つ目のコピーではありません。
- 自動モードではテールの中にタブの停止点は何もないので、より多くの行へのキーボードの経路はページ自身のスクロールです。手動モードではボタンが唯一の停止点で、これが 2 つのモードの間の意図的な取引です。

## 関連コンポーネント

- [LoadMore](./load-more.md) — 手動モードと終了状態でこのテールが委譲するストリップ。カウンターと終了の一文を備えます。
- [SkeletonList](./skeleton-list.md) — ページの取得中に自動のテールが描くプレースホルダーの行。
- [CardList](./card-list.md) — テールがその後にマウントするリストの面であり、空状態の所有者。
- [WindowedItem](./windowed-item.md) — もう 1 つの長いリストの戦略。すべての項目の高さを確保して中身を入れ替え、テールを持ちません。
- [Table](./table.md) — ウィンドウ化されたデータが行ではなく列のときの、表形式のホスト。
