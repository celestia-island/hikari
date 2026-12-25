---
title: 空状態
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState

`HkEmptyState` は「まだ何もありません」というパネルです。グリフ、任意の見出し、補足のコピー 1 行、1 つのアクションスロットで構成され、境界のあるページ用カードとしても、ホストを埋めるように伸びる領域としてもレイアウトできます。同じコンポーネントでそのパネルのローディング版も描画できます。

- コンテンツの中から次の項目を追加するリストには [HkAddTile](./add-tile.md) が合っています。何もないことを説明するパネル全体ではなく、新しい項目がどこに入るかを示す破線のタイルです。
- 形のすでにわかっている領域は、読み込み中は [HkSkeleton](./skeleton.md) で埋めるほうがよく合います。空状態は読み込みが何もないまま返ってきたときのためのものです。
- 面全体を所有する待機は [HkLoadingVeil](./loading-veil.md) であり、`loading` に設定した空状態ではありません。

## インポート

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## タイトル、説明、アクション

`title` と `description` はコピーの 2 行です。どちらも任意で、空文字列なら何も描画されないので、ホストは計算しなかった値をそのまま渡してもかまいません。アクションスロットは常にその下に独自のボックスとして置かれます（[Button](./button.md)、リンク、ボタンの組など）。Rust のミラーではスロットは `action` 要素プロップで、Vue とまったく同じくスロットが空でもボックスは描画されます。`description` に書いた改行は改行のまま保たれます（パネルの文言標準はダッシュの並列を改行で書きます）。そのため、複数行の補足文をそのまま渡しても 1 行に潰れません。

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## フィットとサーフェス

`fit` は枠を選びます。`page`（デフォルト）はデスクトップの読み物面向けの、境界のある中央寄せカードで、`fill` はホストのコンテナまで伸びます。テーブルの本体やタブペインに向くのは後者です。`overlay` は 3 つ目の枠です。`position: absolute; inset: 0` で直近の位置指定祖先に重なり、ページのルートは自前のラッパーを用意しなくても空状態を中央へ置けます——シェルはすべてのサブページの空状態がこの方法で中央へ収まることを保証します。この層はポインターに透明なので、下にあるコンテンツはそのままヒット判定を受け、カードのサブツリーは `pointer-events: auto` へ戻されるため、アクションスロットのボタンもクリックを受け付けます。インラインの余白はファミリーの指標に従います（下限 24px、上限 56rem 列、電話では 12px）。`boxed` はコンポーネント自身のサーフェス（背景、ボーダー、ぼかし）を描き、デフォルトではオフです。たいていのホストはすでにサーフェスを持っているからです。カードの内側にボックス化した空状態を置くと、入れ子のプレースホルダー層が 2 つあるように読めてしまいます。 overlay は最も近い位置指定ありの祖先（`position: absolute; inset: 0` のページルート、または寸法が確定した `relative`）を基準に中央へ配置され、幅は page 変形と同じ規則（電話では全幅マイナス 12px、デスクトップでは同じ上限）に従うため、`boxed` + `overlay` は中央に置かれたカードとして描画されます。位置指定ありの祖先がない場合はビューポート全体に広がるため、ルートの位置指定を忘れたホストはシェルの上に表示してしまいます。

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## アイコンとローディング版

アイコンスロットはデフォルトの 48px のパッケージグリフを置き換えます。Vue ではアイコンコンポーネントや描画可能な任意のノードをスロット経由で渡し、Rust では `icon` 要素プロップで渡します。`loading` を指定するとパネルはグリフ、コピー、アクションをすべて外し、中央のスピナーだけを示すようになり、ビジーな `status` リージョンになります。ホストが同じリストを再取得している間に使う形です。

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## アクセシビリティ

- ローディング版は `aria-busy="true"` を持つ `status` リージョンで、スクリーンリーダー専用のテキスト 1 行（「Loading」）を伴います。テキストのないライブリージョンは、スピナーが現れても何も読み上げないからです。
- それ以外の版はただのコンテンツです。タイトルは見出しではなく段落なので、そのページのアウトラインに載せる必要があれば、周囲のページ側でパネルに見出しを付けてください。
- アクションスロットは普通のフォーカス可能なコンテンツです。パネルが 1 つの次のステップとして読めるよう、主アクションはちょうど 1 つにしてください。
- デフォルトのグリフは装飾でラベルを持ちません。何もないことを説明する必要がある場合は、アイコンではなく `title` / `description` で述べてください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**プロップ** — `EmptyState`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## 関連コンポーネント

- [HkSkeleton](./skeleton.md) — まだ読み込み中の領域のプレースホルダーの形です。
- [HkSpinner](./spinner.md) — ローディング版が土台にしているビジー表示です。
- [HkAddTile](./add-tile.md) — リスト向けの、コンテンツ内の「追加」アフォーダンスです。
- [HkLoadingVeil](./loading-veil.md) — 面全体が待機するときのブロッキングオーバーレイです。
- [Button](./button.md) — アクションスロットのいつもの住人です。
- [HkAlert](./alert.md) — 何もないことではなく状態を伝えるメッセージ帯です。
