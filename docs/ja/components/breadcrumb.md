---
title: パンくずリスト
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb

`HkBreadcrumb` はページ上部の軌跡です。ラベルのリストで、最後以外の各項目は階層をさかのぼるリンク、最後の項目は読み手がいるページ名です。順序付きリストを包む `<nav>` を描画するので、軌跡はランドマークになり、深さはレイアウトだけでなくマークアップにも載ります。

- 軌跡は階層の中の位置を表します。ワークスペース、グループ、レコードとたどります。開いているオーバーレイの積み重ね、つまりウィンドウの連なりを並べる帯は [ModalBreadcrumb](./modal-breadcrumb.md) であり、このコンポーネントではありません。
- すでに複数の並列パネルがあるページの内側で、それらを切り替えるのはタブ帯であって軌跡ではありません。パンくずは祖先を指し、タブは兄弟を指します。
- このページは Vue 専用です。Rust クレートは `HkBreadcrumb` のミラーを出荷しておらず、クレート自身の `Breadcrumb` は Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）で、[Breadcrumb (Rust)](./breadcrumb-rust.md) に文書化されており、このコンポーネントの翻訳ではありません。

## インポート

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## 項目

`items` は必須で、`{ label, to? }` の配列です。`to` を持たない項目は `<a>` ではなく `<span>` として描画されるので、軌跡は独自のページを持たない中間の階層を、リンクであるかのように装わずに名指しできます。またスタイルシートがポインターカーソル、ホバーの塗り、押下のフィードバックを与えるのは本当にリンクであるパンくず（`&[href]`）だけなので、行き先のないスパンが壊れたリンクのように読まれることはありません。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## サイズ

`size` は 3 つの段階 `sm`、`md`（既定）、`lg` から 1 つを選び、これらがフォントサイズ、パンくず間の間隔、パンくずのパディング、シェブロンのサイズをまとめて設定します。サイズが変えるのは縮尺だけで、構造と項目の順序は 3 つとも同一です。`md` 専用のルールがないのは、`md` *が*基本のリズムだからです。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## 現在のパンくずと区切り

最後の項目が現在の項目です。スタイルシートはそれをプライマリのテキスト色に持ち上げ、中程度の太さと柔らかなグローを与え、`to` を持っていても非インタラクティブ（ポインターイベントなし）にします。したがって軌跡の最後の項目は他の項目とまったく同じに書くことができ、リンクとしてではなくページとして読まれます。

`separator` は文字列のプロップとして宣言されていますが、コンポーネントは決して読みません。パンくず間のシェブロンは固定の lucide マークアップで、すべての組の間に描かれ、`[dir="rtl"]` では鏡像になります。文字列を渡しても何も変わらないので、別の区切りはこのコンポーネントでは単に利用できません。区切りを変える必要があるときは軌跡を包むか、独自のリストを描画してください。

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

上の 2 つの軌跡は同じシェブロンを描画します。`separator` の値は使われていません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `<nav>` で、これはランドマークであり、ライブラリの翻訳テーブル（`hikari::breadcrumb.label`、英語では「Breadcrumb」）から名付けられます。名前はインスタンスごとに設定できないので、複数の軌跡を持つ 1 つのドキュメントには同じ名前のランドマークが複数できます。
- 項目は順序付きリストなので、深さはシェブロンで示唆されるのではなく、支援技術から利用できます。
- 現在のパンくずはリンクではなく `<span>` で、`aria-current` を持ちません。普通のラベルとして読まれるので、このパンくずが今いるページを指していることをスクリーンリーダーの利用者に伝えるものは何もありません。その区別が重要なときは、周囲の見出しでもページ名を示してください。
- フォーカス可能なのはパンくずのリンクだけです。スタイルシートは `:focus-visible` に対してライブラリの二重フォーカスリングを描きます。シェブロンは装飾的な字形で、フォーカスの停止点を追加しません。
- リストは折り返す（`flex-wrap`）ので、長いパスも狭い列ではみ出すことなく読みやすいままです。折り返した軌跡も上から下へ同じ順序で読めます。

## 関連コンポーネント

- [NavItem](./nav-item.md) — 1 つの行き先の行。軌跡が通常その上に載る垂直ナビゲーションです。
- [NavSidebar](./nav-sidebar.md) — そうした行から組み立てるナビゲーションバンド全体です。
- [ModalBreadcrumb](./modal-breadcrumb.md) — 開いているウィンドウの積み重ねを並べる中央寄せの帯です。
- [Sidebar](./sidebar.md) — 長い階層のためのスクロール可能なパネル。軌跡が 1 本のパスではなく深さを示す必要があるときに。
