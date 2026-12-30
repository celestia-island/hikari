---
title: ショートカットバー
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar` は、リモートセッションのオンスクリーンキーボードの上に置くショートカットボタンの帯です。横スクロールする 1 行のアクションボタンで、各ボタンはラベルと任意の `HkKbd` の組み合わせキーを表示します。キーボードの状態もトランスポートも持ちません。ボタンを押すと `action(item)` を発行し、その項目をキー列やそれが表す任意のアクションに対応づけるのはホストです。

- リモートキーボードの上に置くホストのよく使う組み合わせ帯（「Space / Ctrl+f / 矢印」の行）に使います。1 回押せば 1 つのホストアクションです。
- ボタンは**アクション**ボタンで、フィルターや切り替えのチップではありません。選択状態の残る項目はありません。帯で値を選んだりフィルターを切り替えたりするときは [Tabs](./tabs.md) か [PillToggleGroup](./pill-toggle-group.md) を使ってください。
- このコンポーネントは **Vue 専用**です。Rust のミラーはありません。

## インポート

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar` は `items`（必須）、`ariaLabel`（必須）、`disabled`（既定 `false`）を受け取り、`action(item)` を発行します。

## ライブ例

帯は押された項目を報告し、ショートカットの意味はホストに委ねます。ここのハンドラーは受け取ったラベルと組み合わせだけを記録します。

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

無効な項目や無効な帯はイベントを発行しません。例では **Undo** だけを無効のままにし、残り 3 つのボタンは有効です。

## レイアウトと動作

帯はボタンを 1 行の折り返さない横スクロール列に並べ、帯がトラックより広いときは横にスクロールします。スクロールバーは隠れ、横方向のオーバースクロールは内部に閉じ込められます。各ボタンは `flex: none` なので、長い帯はラベルを押しつぶさずにスクロールします。各項目は任意の装飾アイコン、ラベル、そして `chord` が設定されているときは `HkKbd` のキーキャップ列を描画します。

帯の `disabled` はすべてのボタンを無効にし、項目の `disabled` はその項目だけを無効にします。どちらの状態もネイティブの `disabled` 属性に転送され、`action` を発行しません。`icon` フィールドはコンポーネントまたは Vue VNode を受け取り、常に `aria-hidden` で描画します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="group"` で、必須の `ariaLabel` が名前になります。その文字列はホストがローカライズします。
- 各項目はネイティブの `<button type="button">` で、ラベルがアクセシブル名になります。Tab 順、フォーカス、Enter/Space での起動はプラットフォームから得られます。
- 組み合わせキーは `HkKbd` で描画され、契約上 `aria-hidden` です。読み上げる必要のあるショートカットは項目ラベルかホスト自身の説明に含めてください。
- 帯は `aria-pressed` も選択状態も公開しません。項目は切り替えではなくアクションです。無効な項目はネイティブの `disabled` 属性を使います。

## 関連コンポーネント

- [VirtualKeyboard](./virtual-keyboard.md) — この帯が通常の上に置かれるオンスクリーンキーボード。
- [RemoteInputDock](./remote-input-dock.md) — キーボードパネルを載せるドックバー。
- [ActionTileGrid](./action-tile-grid.md) — 単発のリモートコマンド向けのアクションタイルグリッド。
