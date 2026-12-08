---
title: ドラッグレイヤー
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer`（Vue）と `DragLayer`（Rust）は、クレート境界の両側にある同じコンポーネントです。ビューポート全体に固定されたオーバーレイで、ドラッグが進行しているあいだだけ描画します。ポインターを中心に浮かぶプレビューのカードと、任意で中央に置かれる「Drop here」のヒントです。プロップの面はどちらの半分も同じ 5 つのフィールド（`dragItem` / `drag_item`、`position`、`isDragging` / `is_dragging`、`showDropZones` / `show_drop_zones`、`class`）で、ジェスチャーはどちらの半分も所有しません。ホストが座標とフラグを計算して渡し、レイヤーがそれを描きます。

- その場で自分のドラッグのフィードバックを描く並べ替え可能なリストは [HkDraggableList](./draggable-list.md) です。押下、しきい値、ゴースト、挿入のマーカーを所有するので、浮かぶカードは要りません。
- ドロップが本物のセルのスロットや追加の行に落ちるグリッドは [HkDraggableGrid](./draggable-grid.md) です。そのマーカーの契約が、このレイヤーが求める座標に代わります。
- 必要なのがドラッグの視覚化ではなく配置そのものであれば、[HkFloatingLayer](./floating-layer.md) がポインターを透過するビューポート固定の帯です。プレビューのカードもドラッグのフラグもない、同じレイヤーの着想です。

## インポート

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

Rust の形は通常の関数 `DragLayer(DragLayerProps { … })` で、すべてのフィールドにデフォルトがあるので、`rsx!` の中ではどのプロップも省略できます。Vue の形は同じフィールドを Vue のつづりで取ります。`dragItem`、`isDragging`、`showDropZones` は `drag_item`、`is_dragging`、`show_drop_zones` のキャメル形で、項目自身のフィールドは `id`、`label`、`itemType` となり、Rust の `id`、`label`、`item_type` に対応します。

## プレビューのカードと位置

フラグがオンで項目が渡されると、その項目は 1 枚のカードになります。1 行目に `label`、その下に `itemType` で、どちらも 14px と 12px の素のテキストです。カードは `position` の組で配置され、ノードに `left: {x}px; top: {y}px` として書き込まれ、自身の `translate(-50%, -50%)` を持ちます。そのためこの組は、カードの左上ではなく、カードがぶら下がるポインターの点です。どちらの半分も座標をそのまま書き込みます。レイヤーはポインターを読まず、行を計測せず、何も変換しないので、ビューポートのピクセルを計算するホストはビューポートのピクセルを渡します。

`id` はホストの記帳用のフィールドです。項目に載って運ばれますが、描画はされません。カードにはフェードとスケールの登場アニメーション（150ms）があり、下のスナップショットには現れず、ライブのジェスチャーではドラッグの開始ごとに 1 回払います。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

カードは静止した 1 コマです。スナップショットはフラグがすでにオンの状態でレイヤーをマウントするので、座標は固定され、ポインターを追うものは何もありません。

## ドロップのヒント

`showDropZones` は同じオーバーレイの中に 2 つ目のブロックを足します。全面に広がるゾーンのコンテナが破線の「Drop here」のボックスを 1 つ保持し、自前のインラインスタイルで中央に寄せられ、プライマリの色の破線の縁、淡い色、そしてホバーの規則を持ちます。そのボックスは **存在のヒントであって、ドロップの対象ではありません**。オーバーレイのルートは `pointer-events: none` なので、ボックスはポインターに無反応であり、シート自身の `:hover` の規則は決して発火できません。本物のドロップの対象が必要なホストは、このレイヤーの外側で実装して配線します。

ヒントのテキストはプロップではない唯一の文字列で、2 つの半分がそれを別々に埋めます。Vue はカタログのキー `hikari::dragLayer.dropHere` を読むので、ヒントはページのロケールに従います。Rust はリテラルの `"Drop here"` を書きます。Rust 側を一致させねばならないなら、翻訳した文を自前のコピーとして渡してください。あるいはヒントをオフのままにし、有効な対象を自分でアナウンスしてください。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## スイッチとクラスのフック

コンポーネント全体が条件付きで、しかも二重です。`isDragging` がオーバーレイを制し、`dragItem` / `showDropZones` がその中の 2 つのブロックを制します。したがってページはレイヤーを無条件にマウントでき、ドラッグが走っていない間は何のコストも払いません。Vue は `null` を返し、Rust は `VNode::empty()` を返し、どちらもラッパーを出しません。`class` は固定のルート自身のクラス一覧（`hk-drag-layer`）に追加され、ホストのフックになります。Vue の半分は空文字列なら追加せずに捨て、Rust の半分はそれとともに末尾の空白も追加しますが、どちらの違いも見えません。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## 切り離されたプレビューと面の中のフィードバック

このコンポーネントの呼び出し箇所の大半を置き換えた組は、フィードバックをソースの面の**内側**に描きます。暗くなった行、挿入の端、ファントム行で、行自身の `data-dragging` と `data-placeholder` の属性が動かします。それらのコンポーネントはピクセルではなく中点を計測するので、ホストは座標の組ではなくインデックスを渡します。

新しい組がページに与えないものは、リストから切り離されたプレビューです。ページが本当にそれを必要とするなら、これがその出荷済みの形であり、カードは意図的に薄いままです。2 行のテキストだけでインタラクションはなく、ジェスチャーについて興味深いことはすべてホストに残ります。ミラーされたゴーストのクラス（`hk-draggable-list-ghost` か `hk-draggable-grid-ghost`）を選ぶホストのオーバーレイは、Vue のランタイムと同じシートの規則で描画し、もう 1 つのサポートされる答えです。

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## アクセシビリティ

- オーバーレイは何もアナウンスしません。ロールもライブリージョンもフォーカスもない、素の `div` とテキストからなる固定のレイヤーなので、スクリーンリーダーのユーザーはドラッグが始まっても終わっても何も学べません。
- ヒントは `pointer-events: none` のレイヤーの中の装飾的なテキストです。ボタンでも、フォーカス可能でも、対象としてアナウンスされるものでもありません。ドロップが有効であることを伝えるためにそれに頼らないでください。
- どちらの半分もキーボードからは到達できず、カードの 2 行はユーザーがレイヤーの中へナビゲートしたときだけ読まれますが、通常それはできません。
- ジェスチャーをホストが所有するので、アクセシブルな経路もホストが所有します。ドラッグの開始とドロップの結果を自前のライブリージョンでアナウンスし、順序が重要などこでもキーボードの代替（移動のボタン、並べ替えのメニュー）を用意してください。
- 同じ制限は面の中の組にも当てはまります。グリップは装飾で、並べ替えはポインター専用なので、そちらへ移っても面は狭まりますが、それだけでキーボードの経路が手に入るわけではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**プロップ** — `DragLayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 関連コンポーネント

- [HkDraggableList](./draggable-list.md) — 面の中でのドラッグのフィードバックを備える、現在の並べ替え可能なリスト。
- [HkDraggableGrid](./draggable-grid.md) — 追加スロットとファントム行を備える、現在の並べ替え可能なグリッド。
- [HkFloatingLayer](./floating-layer.md) — プレビューのカードのない、ポインターを透過するビューポート固定のクロームです。
- [HkDragDropTree](./drag-drop-tree.md) — 本物のドロップの対象を備える、Rust のツリー並べ替えの面です。
