---
title: AddTile 追加タイル
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile

`HkAddTile` はアクションへ誘う破線のタイルです。リストやパネルの空状態、リスト末尾の「もう 1 つ追加」行、ファイルのドロップゾーンがこれにあたります。1 つの要素で 3 つの形を持ちます。中央寄せのブロック（デフォルト）、細い `compact` 行、ファイルのドラッグも受け付ける `droppable` ゾーンです。

- ページの主アクションは [Button](./button.md) か [HkFab](./fab.md) です。追加タイルは、すでに画面にあるコンテンツを増やすためのものです。
- 追加する対象がいくつも並ぶメニューには、メニュー付きのボタンを使ってください。タイルが運ぶのは 1 つのアクションです。

## インポート

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

このコンポーネントは Vue ライブラリのみに収録されています。Rust のミラーはありません。

## 空状態

デフォルトのタイルはキャプションの上にグリフを置く中央寄せのブロックで、タイル全体がクリック対象です。`disabled` はそれを完全に無効化します。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## リストの末尾

`compact` はタイルを、下に浮いているボタンではなくリストの最後のメンバーとして読める、先頭揃えの細い行に変えます。

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## インタラクション

`click` はタイル全体から発火します。例は押すたびに行を追加します。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## ドロップゾーン

`droppable` はファイルのドラッグを受け付けます。ファイルが上にある間はタイルがドラッグオーバーの塗りを帯び、少なくとも 1 つのファイルを含むドロップは `File[]` とネイティブイベントを伴って `drop-files` を発火します。ファイル以外のドロップは無視されるので、イベントは常に少なくとも 1 つのファイルを運びます。ファイルをどう解釈するかはホストが決めます。ハンドラーの名前に注意してください。イベントは `drop-files` として宣言されているので、TSX でのプロップは `onDrop-files` です。

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## アクセシビリティ

- タイルは本物の `<button type="button">` です。フォーカスでき、Enter と Space に反応し、キャプションがアクセシブル名になります。
- 無効なタイルはクリックと同様にドラッグも拒否します。`dragover` をキャンセルしないので、ブラウザがドロップを許可しません。
- `icon` はコンポーネント（lucide スタイル）を受け取ります。`icon` スロットはデフォルトのグリフを描画可能な任意のノードで置き換えます。

## 関連コンポーネント

- [Button](./button.md) — リストに結び付かないアクション。
- [HkFab](./fab.md) — ページ全体の「作成」アクション。
