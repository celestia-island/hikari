---
title: TagDotRow タグドット行
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow

`HkTagDotRow` は切り替え可能な色付きドットの横の並びです。タグごとに 1 つのドット、その下にキャプション、1 回の押下で切り替わり、Finder のタグピッカーをコントロールにしたものです。タグはドメインに依存しない `{ key, color, label }` の三つ組で、語彙とその翻訳はホストが所有し、行が所有するのは形状と状態だけです。統一のメニュー項目仕様に沿って話すので、`HkMenu` のヘッダー / フッターのスロット、`HkMenuPanel`、ポップオーバーの中でもメニューのリズムを保ち、モバイルのシートの中ではそのシートのトークンに合わせて育ちます。

- 押下はタグのキーとともに `toggle` を発火するだけで、周囲のメニューを閉じることは決してありません。1 回の訪問で複数のタグを切り替えられます。トグルの意味はホストが決めます。
- *適用済み* のタグは `data-active`、`aria-pressed="true"`、そして自色の柔らかなリングを帯びます。未適用のタグは消えるのではなく 40% の不透明度まで後退します。
- タグのリストが長いとき、検索可能であるべきとき、インラインで作成しなければならないときは、ドットの並びは適切なコントロールではありません。独自の検索フィールドを持つタグピッカーを使ってください。コンテンツに付く単一の読み取り専用のラベルは [Tag](./tag.md) です。

## インポート

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## タグとその状態

`tags` の各項目は、安定した `key`（`toggle` が返す値）、`color`（任意の CSS の色——16 進数、`rgb()`、`var()` 参照。ドットの `--hk-tag-color` にそのまま書き込まれます）、任意の `label`、そして `active` / `disabled` の 2 つのフラグを運びます。ラベルのないドットは円盤だけを描画し、無効なドットはネイティブの `disabled` 属性を通じて暗くなり、決して切り替わりません。

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

下の Vue の並びはライブです。ドットを押すとローカルの状態でその `active` フラグが反転するので、適用のリングと後退した円盤が押下に従って動きます。上の Rust のフェンスは同じ並びを静止画にしたもので、スナップショットは適用済みのタグ 1 つ、有効なタグ 2 つ、無効なタグ 1 つを示し、ホストが新しい `active` フラグで再描画するまでその中では何も動きません。

## 切り替え

`toggle` はタグの `key` とともに発火し、有効なドットでの 1 回の押下につき 1 回です。行は自前の状態を持ちません。渡し返す `tags` から再描画されるので、イベントを捨てるホストは決して変化しない並びを描画します。Vue の例では押されたキーがローカルの配列で反転します。Rust のミラーはハンドラーを受け取り、同じ静止した並びを描画します。ゲートはブラウザなしで走るからです。

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `toggle` | — |

### Rust

**プロップ** — `TagDotRow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="group"` を持つ `div` で、`label` がその `aria-label` になります。これがないとグループは自前の名前を持ちません。個々のボタンは持ったままです。
- すべてのドットは本物の `<button type="button">` で、そのアクセシブル名は `label`、タグにキャプションがなければ `key` です。色が唯一のチャネルになることはありません。適用済みのドットは `aria-pressed="true"` でもあります。
- `aria-pressed` は常に存在し（省略されません）、スクリーンリーダーはオンの状態とオフの状態の両方を読み上げます。シートがリングのために使う存在だけの目印 `data-active` とは違います。
- 無効なタグはネイティブの `disabled` 属性を運ぶので、Tab 順では飛ばされ、押下を黙って無視するのではなく利用不可として読み上げられます。
- ネイティブの `title` は意図的な分岐です。Vue は意図的に省きます（キャプションの span がすでにラベルを示しており、`aria-label` がドットだけの場合を担います）。一方 Rust のミラーはキャプションがあるときは常に `title={label}` を出力するので、ポインタのツールチップはそちらにだけ存在します。

## 関連コンポーネント

- [Tag](./tag.md) — コンテンツに付く単一の読み取り専用のラベル。
- [HkIconChip](./icon-chip.md) — 印が色ではなくアイコンのときの、装飾的な先頭グリフ。
- [HkStatusPill](./status-pill.md) — コントロールではないコンパクトな状態の読み取り。
