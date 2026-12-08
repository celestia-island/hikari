---
title: ページヘッダー
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader

`HkPageHeader` は管理画面やバックエンドのページで使う共有のページ内シェルヘッダーです。左側に任意のアイコン、サブタイトル、リード、タイトル補助を伴う大きな `h1` タイトルがあり、`actions` スロットには右寄せのツール行があります。**アクションはページ自身が持ちます**。上部のアプリバーは識別とナビゲーションだけを担い、この帯がそのページ固有のツールを担います。

- 管理画面のすべての下位ページの先頭に置いて、コンソール全体で構成が同じになるようにしてください。見出しが 1 つ、任意のサブタイトルが 1 つ、ツールのまとまりが 1 つです。
- `dense` は、コンテンツの上にすでに多くの装飾があるページ向けのコンパクトな形です。
- ヘッダーをすでに組み込んでいる一覧ページは [AdminTablePage](./admin-table-page.md)、ダイアログのタイトルバーはダイアログ自身のものです。

## インポート

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

Rust 形式は通常の関数 `PageHeader(PageHeaderProps { … })` です。`title` は Vue では必須のプロップで、Rust では素の `String`（既定は `""`）です。プロップのマクロがすべてのフィールドを総型にするからです。`rsx!` の中では他のどのプロップも省略できます。

## タイトル、アイコン、サブタイトル、`dense` の変種

見出しは本物の `h1.hk-page-header-title` で、タイトルのテキストを `span.hk-page-header-title-text` に持ち、その周りに任意の装飾が 2 つあります。1 つは `icon`（Vue ではコンポーネント、Rust では組み立て済みのノード）で、グリフが座る 1.75rem の素朴な箱である `span.hk-page-header-icon`（着色のプレートは意図していない — グリフのプライマリ色が唯一のアクセント）に入ります。もう 1 つは `lead` スロットで、アイコンの**前**に来ます（典型的には戻るための手段）が、見出しの意味論が残るよう見出しの内側にとどまります。

`subtitle` は見出しの下の `p` で、空でないときだけ描画されます。`dense` は `hk-page-header-dense` を追加し、タイトルを小さく、間隔を詰めます。変種はこれだけです。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### 唯一の DOM の差分

**[D]** Rust のタイトルの span は `title="{title}"` を持つので、シートが切り詰めるタイトル（`text-overflow: ellipsis; white-space: nowrap`）もホバーで読めます。Vue は同じ省略を出荷しますが、ツールチップは**ありません**。このツールチップがこのコンポーネント唯一の DOM の差分で、意図的なものです。ミラーのヘッダーはそれを `[D]` として記録しています。

## アクション行、リード、タイトル補助

`actions` は右寄せのツールのまとまりです。ボタン、オーバーフローのトリガー、ページ自身の件数の読み取りなどです。スロットに内容があるときだけ描画されるので、`v-if` で消えたまとまりが空の帯を残すことはありません。Vue では判定は `slots.actions` です（渡されたが空のスロットでもラッパーは現れます）。Rust では空のノード（`Element` の既定値、空のフラグメント、空白だけのテキスト）は**不在**として扱われます。vnode は「スロットは渡されたが空」と「スロットがない」を区別できないからです。

`titleExtra` は `h1` の中でタイトルのテキストの後に来ます。インラインのチップ、ステータスバッジ、等幅の ID などです。`lead` は上で述べた先頭のコントロールです。Rust 側でどちらも `Option<Element>` なのは `actions` と同じ理由です。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## アイコンのノードとフォールスルーのクラス

`icon` は型が本当に異なる唯一のプロップです。Vue は `Component` を取り、それに対して `h()` を呼びます。Rust は組み立て済みの `Element` を取り、同じ `span.hk-page-header-icon` の箱に入れます。箱（1.75rem の、意図的に無地のタイル）はグリフではなくシートに属するので、グリフのサイズが妥当であればどちらの形式も同じ見た目になります。

アイコンの体系も異なります。Vue のページは lucide のコンポーネントを使い、Rust のページは `Icon { icon: MdiIcon::… }` を使います。存在しない名前をミラーするのではなく、両側で同じ意味のグリフを選んでください（このページの対になる例は自作 SVG と lucide の対応を使っています）。

Rust 側の `class` は、基底のクラスと dense の修飾子の後に**最後**として追加されます。Vue はフォールスルーのクラスを自分でマージします。シートを分岐させずに 1 つのヘッダーの余白だけを変えるための逃げ道です。

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";
import { Users } from "lucide-vue-next";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      icon={Users}
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::AccountGroup, size: 16 } }),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**プロップ** — `PageHeader`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node rendered inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding BEFORE the icon inside the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## アクセシビリティ

- タイトルは本物の `h1` なので、このヘッダーをマウントするすべてのページは最上位の見出しをちょうど 1 つ持ちます。これがこのコンポーネントのアクセシビリティへの主な貢献であり、Vue で `title` が必須な理由です。
- `lead` と `titleExtra` は `h1` の**内側**に来るので、`lead` に置かれた戻るボタンは見出しのテキスト内容の一部になります。そのコントロールには `aria-label` を与え（例でもそうしています）、可視のテキストは見出しの流れから外しておいてください。
- アイコンのタイルは装飾です。グリフは `aria-hidden` なしでそのまま描画されるので、名前のない `svg` を描画するアイコンコンポーネントは何も付け加えません。テキストを描画するコンポーネントは見出しの中で読み上げられてしまいます。
- `actions` のラッパーはスロットに内容があるときだけ描画されるので、空のツール行が名前のない領域や余計なタブの停止点を作ることはありません。
- `subtitle` は `p` で、2 つ目の見出しではありません。タイトルの下に `h2` が必要なページは、それを本文に書きます。

## 関連コンポーネント

- [AdminTablePage](./admin-table-page.md) — このヘッダー、その件数の読み取り、本体の 3 つの状態を 1 つにまとめる一覧ページです。
