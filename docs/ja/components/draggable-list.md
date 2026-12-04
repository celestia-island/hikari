---
title: DraggableList ドラッグ可能リスト
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList

`HkDraggableList` は並べ替え可能なリストです。`role="list"` の行の列で、各行は先頭の端にグリップのハンドル、末尾にアクションのレーンを持ちます。押して動かすと、自分で並べ替えをアニメーションするのではなく、新しい順序をホストに渡します。ジェスチャー（しきい値、ゴースト、プレースホルダーのマーカー、クリックガード）とマークアップを所有し、行の順序はホストの配列に残ります。

- オブジェクトにユーザーが変えられる順序があるときに使ってください。ファクターのはしご、保存したビューの列順、タスクキューなどです。誰も並べ替えないリストなら [ListRow](./list-row.md) か [Table](./table.md) のほうが単純で、タイルのグリッドを 2 次元で並べ替えるなら [DraggableGrid](./draggable-grid.md) です。
- コンポーネントは**自分のプロップを決して並べ替えません**。`reorder(fromIndex, toIndex)` はリクエストです。ホストがそれを自分の配列に適用し、新しい配列を渡し戻します。したがってすべての並べ替えは 1 回のアンドゥ可能な書き込みになります。
- リストの上のフィルターは [FilterBar](./filter-bar.md) か [FilterTrigger](./filter-trigger.md) に属します。このページはリストだけを扱います。

## インポート

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

Rust の形は通常の関数 `DraggableList(DraggableListProps { … })` で、`DraggableListItem::new(key, content)`（および `.with_actions(…)`）で供給します。`rsx!` の中では `items`、`locked_keys`、`class` を省略でき、2 つのドラッグのプロップは `Option` で「静止」がデフォルトです。

## 行、キー、ドラッグのライフサイクル

項目は `{ key, locked?, … }` です。`key` は行の同一性（パッチのキーであり、イベントハンドラーが報告するもの）で、`locked` は受け取られますが決して読まれません。ロックは `lockedKeys` でのみ表現します。行の本体とアクションのレーンは `item` と `actions` スロット（それぞれ `{ item, index, locked }`）から来ます。行は `role="list"` の中の `role="listitem"` で、リストのアクセシブル名は `label`（`aria-label`）です。それがなくてもリストはリストで、ただ名前がないだけです。

ドラッグは 3 つの目に見えるものを固定します。**ソース行**は `data-dragging="true"` になります（暗く）。ジェスチャーが生きている間はルートが `data-dragging=""` になります。**プレースホルダーの下**の行は、ソースの上にあれば `data-placeholder="before"`、下にあれば `after` を持ちます。その端が、行が移動しこむ隙間です。ロックされた行は `data-locked="true"` になり、グリップを隠し（`data-hidden`）、レーンを確保したままにするので、コンテンツの列は揃ったままです。すべての行がロックされるとルートが `data-all-locked="true"` を持ち、シートがレーンを畳みます。並べ替えられないリストは、何もしないグリップを見せるべきではありません。

順序はホストの書き込みでのみ変わります。`reorder(from, to)` はリリース時に、プレースホルダーがソース行から離れたときだけ発火します。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**ドラッグそのものは Rust のカードでは示せません。** ミラーはポインターのエンジンを持ちません。TSX の行をドラッグすると、ホストが `reorder` を適用したからリストが並べ替わります。Rust のカードは同じリストの静止したスナップショットで、その `rsx!` はジェスチャーを決して実行しません。Rust 側はドラッグの*状態*をプロップから描く（後述）ので、静的なプレビューができることのすべてです。

## Rust の形：エンジンではなく状態のミラー

`DraggableList` は、ドラッグ中に `HkDraggableList` が描画するのと同じ DOM を描画します。ただしジェスチャーからではなく、プロップからです。`dragging_index` は Vue の `drag.fromIndex`、`placeholder_index` は `drag.placeholderIndex` で、`placeholder_index` を未設定のままにすると Vue 自身のデフォルト——プレースホルダーはソース行から始まる——を保ちます。Vue が DOM の計測で観測するすべての点は、ここではコールバックか純粋関数のどちらかです。`on_drag_start` は行の押下から、`on_drag_over` はポインターが入った行（ブラウザ自身のヒットテスト）から発火し、`draggable_list_placeholder_for` はホストが渡す計測済みの中点から Vue の中点走査を再実行します。ポインターキャプチャ、クローンしたゴースト（`div.hk-draggable-list-ghost` は描画されません。シートの規則は登録されているので、そのクラスを選ぶホストのオーバーレイは同じ見た目で描画されます）、5px のアームのヒステリシス（`draggable_list_armed`）、300ms のクリック飲み込み（`draggable_list_swallow_click`、ホストが保持するタイムスタンプ付き）はホストのものです。何も記憶しないミラーには、そのどれも住めないからです。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

2 つ目の Rust のリストは、TSX のカードがドラッグでしか到達できない状態です。行 0 が暗いソースで、行 2 が `data-placeholder="after"` を書きます。どちらのカードも**まず同じ静止したリスト**を表示します。Rust 側では同等のスナップショットしか得られないので、2 つを比べる読み手は最初の TSX のリストをドラッグし、2 つ目の Rust のリストを見てください。

## ロック、ハンドルのレーン、ホストが形作る行

行が何を見せられるかを決めるものが 3 つあります。`lockedKeys` は唯一のロックの経路（キーで照合）で、3 つの面を同時に変えます。行の `data-locked`、隠されたハンドル、全ロックのルートのマーカーです。`handle` スロットはすべての行のデフォルトのグリップを置き換えます。別のグリフを描くために渡すのであって、ハンドルを動かすためではありません。そのレーンは行が揃うよう固定です。`actions` スロットはコンテンツの隣のレーンに描画され（決して内側ではありません）、どんなボタンを運んでも行は全幅の本体を 1 つ持ち続けます。ロックされた行もアクションを運べます。

`axis="horizontal"` は行を折り返さない 1 行に並べ、ポインターの幾何だけを切り替えます。アームは hypot ではなく `|dx|` を読み、ゴーストは両軸に追随し、プレースホルダーは水平の中点を比較します。ロール、スロット、確保されるレーン、リリース時にコミットする契約はどちらの軸でも同一です。`class` はコンポーネント自身のルートクラスの後に追加され、コンテンツのレーンのスタイルはホストのものです。

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

末尾のレーンは Rust では項目ごと（`DraggableListItem::actions`）で、Vue では 1 つのコンポーネントレベルのスロットです。すべての項目を埋めれば DOM はバイト単位で同一になり、ひとつも埋めなければ Vue のスロットなしの出力と一致し、混在のケース——Vue では不可能——は与えられた場所にだけレーンを描画します。`axis` に Rust の対応物はありません。ミラーは縦のリストであり、その `handle` スロットがすべての行のための 1 つのグリップです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**プロップ** — `DraggableList`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="list"` で、すべての行が `role="listitem"` です。`label` が名付けてもそうでなくても構造は読み上げられるので、`label`（「Panel order」）を渡し、行自身のテキストを意味のあるものに保ってください。
- グリップはコントロールではなく描画です。ロールも名前も tabindex も持たず、`aria-hidden` の装飾です。並べ替えのジェスチャーはポインター専用で、キーボードのユーザーにはこのコンポーネントに同等の手段がありません。順序が重要なときは、同じ順序の変更を自前のコントロール（`actions` スロットの上へ / 下へボタン、または別のウィジェットのドラッグハンドル）で提供してください。
- ロックされた状態は `aria-disabled` ではなく `data-locked` と隠されたグリップで表現されます。ロックが支援技術に届く必要があるなら、行のコンテンツか、行自身のコントロールの `aria-label` で述べてください。
- ドラッグについて読み上げられることはありません。ゴースト、プレースホルダーの端、ソースの暗さは視覚的な状態です。並べ替えは静かに完了するので、ホストは結果を読み上げるべきです（丁寧なライブリージョン、または移動した行のコントロールにフォーカスを保つ）。

## 関連コンポーネント

- [DraggableGrid](./draggable-grid.md) — セルの行に対する同じジェスチャー。追加スロットとファントム行を備えます。
- [ListRow](./list-row.md) — 何も並べ替えないときの静的な行。
- [Table](./table.md) — これらのリストが流し込む表形式のコンテナ。
- [FilterBar](./filter-bar.md) — 並べ替え可能なリストが通常その下に置かれるフィルター行。
