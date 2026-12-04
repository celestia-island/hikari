---
title: Avatar アバター
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar

`HkAvatar` はアイデンティティチップです。丸く固定サイズの面に、画像を映すか、名前の頭文字へフォールバックします。このライブラリの唯一のアバター文法であり、丸い外形、頭文字チップ、画像読込失敗時のラッチはすべてここに住んでいます。だから名簿もリスト行もアカウント面も、人物を同じ描き方で表示します。人物や組織を表すが、そこにアクションが結びつかない場所では、これを選んでください。

- アバター自体がメニューを開くトリガーなら [HkAvatarButton](./avatar-button.md) を使ってください。同じアバターを合成し、ボタンのセマンティクスを加えたものです。
- アバターの角に固定する件数やカラードットは、このコンポーネントの変種ではなく [HkCornerBadge](./corner-badge.md) です。
- 1 行をラベル付けする短いメタデータ（種類、状態など）はアバターではなく [Badge](./badge.md) または [Tag](./tag.md) のチップです。

## インポート

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数 `Avatar(AvatarProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。またコンポーネントの子はまったく描画されません。アバターの内容は `src` と `name` だけから導かれるからです。

## サイズ

3 段階、`sm` / `md`（デフォルト）/ `lg` を `hk-avatar-{size}` が担います。それぞれ 32px・40px・48px の正方形で、頭文字チップのフォントサイズも合わせて変わります。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## 画像と頭文字のフォールバック

`src` があれば `alt` が `name` の `<img>` を描画します。`src` がないとき、またはその画像の読込に一度失敗したあとは、`span.hk-avatar-fallback` チップに `name` の頭文字を大文字で描画します。フォールバックの頭文字は、JavaScript が文字として数える `name` の先頭文字です。`name` がないときはローカライズ済みの `?` プレースホルダーになります。

失敗した画像のラッチは URL 単位です。404 が出れば壊れた画像は `src` なしの分岐が描くのと同じ頭文字チップに置き換わり、`src` を新しい URL に向ければ画像は新たに読込を試みます。これのおかげで名簿にブラウザの壊れ画像アイコンが出ることはありません。Rust ミラーは与えられた `src` をそのまま描画します。読込状態を持たないので、スナップショットには画像が表示されます。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**プロップ** — `Avatar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## アクセシビリティ

- 画像がある場合、アバターは装飾的で中立です。`<img alt>` が `name` なので、人物名は 1 回だけ読み上げられ、チップに追加のラベルは要りません。
- 画像がないときのフォールバックチップはただのテキストです。アクセシブル名は頭文字 1 文字になり、行の中で 2 人の人物を区別する材料がその頭文字だけなら、行自身のテキストへフルネームを入れて、頭文字だけが読み上げられる状態を避けてください。
- アバターはフォーカス可能ではなく、インタラクティブなセマンティクスも持ちません。トリガーにするのは [HkAvatarButton](./avatar-button.md) の仕事で、キーボードの扱いはそのページにあります。

## 関連コンポーネント

- [HkAvatarButton](./avatar-button.md) — 同じ丸いアバターをメニュートリガーにしたもの。
- [HkCornerBadge](./corner-badge.md) — アバターの角に固定するドット、件数、ラベル。
- [HkBadge](./badge.md) — 身元ではなくメタデータを表す、トーン付きの小さなラベル。
