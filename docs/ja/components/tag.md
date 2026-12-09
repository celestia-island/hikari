---
title: タグ
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag

`HkTag` は Vue のチップです。トークン、フィルター、選択のための、色調でコード化されたコンパクトなラベルで、任意の先頭グリフと、それを × で取り除く任意の閉じるボタンを備えます。閉じるボタンはライブラリ標準のアイコンボタンの 16px の段なので、チップも他のクロームも 1 つのボタンの文法を共有します。ユーザーが何かに付いた実体を見る、あるいは退けられる場面で使ってください。

- Vue のみです。クレートのルートにこのページのミラーはありません。同名の Rust コンポーネント `Tag` は別のマークアップを持つ古い移行用サーフェスで、[タグ（Rust 版）](./tag-rust.md) で文書化しています。両者は互いのミラーでは**ありません**。
- 退けられない静的な状態は [Badge](./badge.md) です。
- 複数のタグを配列の値に集めるフィールドは [HkTagInput](./tag-input.md) です。このチップのようなものをフィールドの内側で組み立てます。

## インポート

```tsx
import { HkTag } from "@celestia-island/hikari";
```

Vue の名前は `HkTag` としても、短い別名 `HTag` としてもエクスポートされます。例では `HkTag` を使っています。要素は `<span>` なので、ボタンやリンクでもあるタグは、プロップではなくホストが組み立てる合成になります。

## バリアント

6 つの色調があります。`default`、`primary`、`success`、`warning`、`danger`、`info` です。それぞれがテーマのパレットからチップの色彩、インク、枠を設定します。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## サイズと先頭グリフ

`size` は `sm` と `md`（デフォルト）の 2 段階です。`#icon` スロットはテキストの前の `span.hk-tag-icon` の中に、不透明度を下げて描画され、入れたグリフによって大きさが決まります。チップ自体はアイコンのプロップを持ちません。

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## 閉じられる

`closable` は閉じるボタンを追加します。これは押下時に `close` を発火し、それ以外には何もしません。チップはページから自分を取り除かないので、リストはホストが所有し、項目を落とします。`closeLabel` はそのボタンの `aria-label` になります。未設定のままにするとプロップ導入前のマークアップがバイト単位でそのまま保たれます。これは、そうしなければボタンが名前を持たないからこそ重要なのです。

下のサンプルは削除が見えるように自前のリストを保っています。× を押すとタグが落ち、サンプルを再読み込みするとタグが戻ります。

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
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
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `close` | — |

<!-- api:end -->

## アクセシビリティ

- チップはロールを持たない `<span>` です。フォーカスできず、タブ順に何も加えません。到達できるのは閉じるボタンだけで、それはアイコンボタンなので、他のクロームと同じようにフォーカスを取ります。
- 閉じるボタンは表示テキストを持たないので、その名前は `closeLabel` から来なければなりません。なければボタンは名前のないボタンとして読み上げられ、スクリーンリーダーのユーザーは「リリースを削除」と「ウィジェットを削除」を区別できません。
- タグの中に閉じるボタン以外のインタラクティブなコンテンツを入れないでください。インタラクティブでないチップの内側の入れ子のリンクやボタンは、はぐれたコントロールとして読まれます。
- テキストがラベルであり、色調がメッセージになることは決してありません。意味は言葉に保ってください。

## 関連コンポーネント

- [タグ（Rust 版）](./tag-rust.md) — 同名の Rust の移行用サーフェスで、このチップのミラーではありません。
- [Badge](./badge.md) — 閉じるボタンを持たない、静的な色調コード付きのラベル。
- [HkTagInput](./tag-input.md) — タグのリストを配列の値に変えるフィールド。
- [HkCornerBadge](./corner-badge.md) — 別の要素の角に固定される印。
