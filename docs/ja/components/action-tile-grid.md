---
title: アクションタイルグリッド
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid` はアクションタイルのグリッドです。アイコンを上にラベルを下に置き任意の説明を添える押せるボタンで、「画面の向きを切り替え」「すべてのウィンドウを表示」「デスクトップを表示」のような単発のリモートアクションに使います。選択状態は持ちません。押すたびに `action(item)` を発行し、実際の処理はホストが行います。

- リモート面上の単発コマンド群を、固定または可変の CSS グリッドで並べるために使います。
- 選択グリッドではありません。選択状態が残るタイルもチェック枠もありません。集合から値を選ぶには `HkSelectionGrid`、項目の追加やドロップには [AddTile](./add-tile.md) を使ってください。
- このコンポーネントは **Vue 専用**です。Rust のミラーはありません。

## インポート

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid` は `items`（必須）、`label`（必須）、`columns`（`2`、`3`、`4`、既定 `2`）、`minItemWidth`、`dense`（既定 `false`）を受け取り、`action(item)` を発行します。

## ライブ例

各タイルは押されたときに自分の項目を報告します。それが画面の向きの固定なのかノードアクションなのかはホストが決めます。

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

無効な **Lock screen** タイルは見えますが押せません。一方 danger 色の **Show desktop** タイルは他のタイルと同じくイベントを発行します。

## レイアウトと動作

各タイルは幅いっぱいの `button.hk-action-tile` で、アイコンがラベルの上、任意の説明がその下に来ます。`columns` は `2`、`3`、`4` 本の等幅トラックを持つ固定 CSS グリッドを設定します。`minItemWidth` を設定すると可変トラックに切り替わり、各トラックは少なくともその幅（コンテナ幅が上限）になり、`columns` より優先されます。`dense` はパディングと間隔を詰めます。640px 未満では固定の 3 列と 4 列グリッドが 2 列に折りたたまれ、420px 未満ではすべての固定グリッドが 1 列に折りたたまれます。

項目の `disabled` はネイティブのボタン属性に転送され `action` を抑止します。`tone: "danger"` は既存の danger トークンでタイルを描き、新しい色を追加しません。`icon` フィールドはコンポーネントまたは Vue VNode を受け取り `aria-hidden` で描画します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="group"` で、必須の `label` が名前になります。その文字列はホストがローカライズします。
- 各タイルはネイティブの `<button type="button">` で、ラベルがアクセシブル名です。フォーカス、Tab 順、Enter/Space での起動はプラットフォームから得られます。
- アイコンのラッパーは `aria-hidden` なので、支援技術はラベルを一度だけ読み、アイコン名を重複して読みません。
- グリッドは `aria-pressed` も選択状態も公開しません。これらは切り替えではなくアクションです。無効なタイルはネイティブの `disabled` 属性を使い `action` を発行しません。

## 関連コンポーネント

- [ShortcutBar](./shortcut-bar.md) — リモートキーボードの上のショートカットチップ帯。
- [AddTile](./add-tile.md) — リストを増やすための破線の追加・ドロップタイル。
- [SectionCard](./section-card.md) — アクションタイルの列をまとめるのに使うセクション枠。
