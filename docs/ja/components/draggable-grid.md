---
title: DraggableGrid ドラッグ可能グリッド
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid

`HkDraggableGrid` は並べ替え可能なグリッドです。セルの行があり、各セルはグリップと本体からなります。押して動かすと、セルは本物のセルのスロット、行の追加スロット、または最後の行より後のファントム行にドロップされます。リストの兄弟と同じく、ジェスチャーとマークアップを所有し、配列はホストが所有します。`reorder(from, to)` はアドレスを報告するだけで、変更されたグリッドを渡すことは決してありません。

- オブジェクトがユーザーが並べ替えられるモザイク——ダッシュボードのタイル、ギャラリーのフレーム、ピン留めしたボード——にあるときに使ってください。単一の列ならリストは [DraggableList](./draggable-list.md)、決して並べ替えないグリッドなら [Masonry](./masonry.md) か [Table](./table.md) です。
- 行は長さが不揃いです。`rows` は `GridItem[][]` で、各行は異なる個数を持てます。セルは `{ key, … }` で、`key` はパッチとドラッグのペイロードの両方におけるセルの同一性です。
- **追加スロットは契約の一部です。** ドロップは、行の最後のセルの 1 つ後（行が追加される）か、最後の実在する行の後のファントム行（ホストが置くと決めた場所に新しい行が現れる）に着地できます。

## インポート

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

Rust の形は `DraggableGrid(DraggableGridProps { … })` で、`DraggableGridItem::new(key, content)` を `Vec<Vec<…>>` に組み立てて供給します。`rsx!` の中では 2 つのドラッグのプロップだけが任意のフラグで、`rows`、`locked_keys`、`class` も省略できます。

## セル、アドレス、ドロップの空間

アドレスは `{ row, col }` です。**本物のセル**は `col < row_len`、行の**追加スロット**は `col == row_len`、**ファントム行**は `row == len(rows) && col == 0` です。最初の 2 つはポインターが生み出せるもので、3 つ目は満杯の行がプレースホルダーをリダイレクトした後にだけ現れます。容量に達した行（`MAX_COLS = 3`）がソースを保持していなければ、プレースホルダーを次の行の最初のスロットへ押しやります。

マーカー：ソースのセルは `data-dragging="true"` になり、ルートは `data-dragging=""` を持ちます。プレースホルダーのセルは左端を描き（`data-placeholder="before"`）、その先に着地する行は右端を描き（`data-placeholder-row="after"`）、ファントムは単一のターゲットセルを持つ `.hk-draggable-grid-row-phantom` として描画されます。各行は `data-cols` と `--hk-grid-cols` のカスタムプロパティ（少なくとも 1。空の行が読めるように）を持ちます。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**ドラッグはスナップショットの中で走らせられません。** TSX のセルをマウスで動かすと、プレースホルダーがポインターを追い、行の終わりの追加スロットに到達でき、ドロップが `reorder` に届きます。Rust のカードは同じグリッドを静止した状態で描画し、代わりにそのプロップがドラッグ中のコマを記述します（次の節）。`rsx!` の中の何もジェスチャーを開始しません。

## Rust の形：キーからアドレス、プロップから状態

ミラーのドラッグは `dragging_key`（セルのキーで、最初の行優先のアドレスに解決されます）と `placeholder`（`DraggableGridAddress`）です。`placeholder` を省くとソースのアドレス——押した時点の Vue の値——を保ちます。`on_drag_start` はセルの押下から発火して `DraggableGridDrag { from, key }` を報告し、`on_drag_over` はポインターが入ったセルを報告し、`on_drop` は `DraggableGridDrop { from, to }`——Vue の `reorder` が emit するのと同じ組——を報告し、`on_drag_end` がジェスチャーを閉じます。

Vue が計測するものはすべてここでは算術です。`draggable_grid_row_for` は行の中点を歩き、`draggable_grid_col_for` は行のセルの中点を歩いて追加スロット（`cell_mids.len()`）にフォールバックし、`draggable_grid_full_row_redirect` は容量の規則を移植し、`draggable_grid_address_in_bounds` はホストが与えるプレースホルダーがドロップの対象になる前にそれを門番します。ゴースト、ポインターキャプチャ、ズームの除算、フレームのスケジューリングはホストのものです。ミラーは `div.hk-draggable-grid-ghost` のシートの規則を描画しますが、ノードは描画しません。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

2 つ目の Rust のグリッドは開いた状態のファントム行です。プレースホルダーは `(2, 0)`——2 つの実在する行の先——にあるので、グリッドの下に `.hk-draggable-grid-row-phantom` が描画されます。そのコマを求める TSX のプロップはありません。TSX のカードは最後の行より先へドラッグすることでしかそこに到達できません。

## 充填、追加スロット、幾何のヘルパー

行はそのセルの個数で埋まります。3 つ、2 つ、1 つと並ぶ不揃いな形はホストが組み、シートの `--hk-grid-cols` が各行の伸び方を正しく保ちます。追加スロットは正当なドロップの対象ですが**セルではありません**。したがってグリッドを線形の API のために平坦化するホストは、ストライドを推測するのではなく `draggable_grid_linear_index`（スロットには `None` を返します）と `draggable_grid_address_at`（同じ不揃いの行に対するその逆）を使ってください。

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

空の行も 1 列を主張する（`draggable_grid_col_count`）ので、その挿入のマーカーと `flex-basis` が行を読める状態に保ちます。空の行は線形のインデックスも持たないので、`draggable_grid_address_at(&[[], [a]], 0)` は `(1, 0)` です。`handle` スロットはすべてのセルのグリップを置き換え、`class` はルートに追加されます。ここに軸の選択はありません。グリッドには 2 つあるからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**プロップ** — `DraggableGrid`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## アクセシビリティ

- グリッドは**純粋に視覚的なレイアウト**です。`role` も `aria-label` もなく、セルはグリップとしての描画を持つ素の `div` です。スクリーンリーダーはセルの中身を DOM の順で見るだけで、それ以外は何も見ません。セルの順序が意味を持つなら、このコンポーネントに頼るのではなく自前のマークアップ（ネストしたリスト、またはラベル付きのコントロール）でそれを写してください。
- グリップはロールも tabindex も持たない装飾で、並べ替えのジェスチャーはポインター専用です。並べ替えが利便性ではなく要件なときは、セルの中身にキーボードの経路を用意してください。上 / 左 / 右 / 下のボタン、あるいは「移動」メニュー、または並び順を選ぶセレクトです。
- ロックされたセル（`lockedKeys`）は `data-locked` と隠されたグリップで示されるだけで、状態は支援技術に届きません。セル自身の中身で述べるか、セルのキーボードの移動コントロールも無効にしてください。
- ドラッグは何も読み上げません。暗さ、端、ファントムは視覚的なものです。並べ替えがタスクの一部ならドロップをライブリージョンで読み上げ、フォーカスは移動したセルの中のコントロールに保ってください。
- 行の容量を 3 に固定するのはレイアウトの慣例であり、意味論ではありません。`MAX_COLS` より多くのセルを持つ行は、次の行への追加に回すことが単にできず、ファントムへのリダイレクトも決して発火しません。

## 関連コンポーネント

- [DraggableList](./draggable-list.md) — 1 列の兄弟。リストが畳まれたグリップのレーンに変えるロックのマーカーを備えます。
- [Masonry](./masonry.md) — タイルが決して動かないときの静的なモザイク。
- [Table](./table.md) — 表形式のデータのための行のコンテナ。
- [FilterBar](./filter-bar.md) — ボードや名簿の上のストリップ。
