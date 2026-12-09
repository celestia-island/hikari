---
title: ロゴ
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo

`HkLogo` はブランドマークです。角の丸い正方形のスロットで、画像（`src`）か、プレースホルダー面を表示します。プレースホルダー面とは `alt` の頭文字、あるいは `alt` が空のときにクレートのレイヤーグリフを載せたトーン塗りのタイルです。サイズは画素値ではなく名前付きの段（`xs` … `xl`）なので、ヘッダー、スプラッシュ画面、フッターが画像アセットを 3 つ用意せずに 1 つのマークを 3 つの大きさで共有できます。

- ツールバーやメニューの中の 5 番目のグリフは [HkIcon](./icon.md) です。ロゴはプロダクトそのものを表す唯一のマークです。
- ホームへ移動するロゴは `href` で指定します。ルートが `<a>` になり、同じボックスを保ちます。
- Rust のページには `Logo` という名前のコンポーネントが **2 つ**あります。このページは Vue のマークの写しで、`theme::logo::Logo` として参照できます。以下のサンプルでは名前付きインポートでそれを明示しています。クレートルートの `Logo` は古い、無関係な画像コンポーネントで、[Logo（Rust 版）](./logo-rust.md)で説明しています。両者は互いの写しでは**ありません**。

## インポート

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Rust の写しは `theme::logo::Logo` で、ドキュメントラッパーから参照するには 1 行の名前付きインポートが必要です。理由はこうです。ラッパーはクレートルート*と*プレリュードを glob インポートし、どちらも `LogoProps` を持っています。クレートルートのものは [Logo（Rust 版）](./logo-rust.md)（`basic::image`）に属し、プレリュードのものは写しに属します。したがってそれらの glob の上で素の `Logo { … }` を書くと `` error[E0659]: `LogoProps` is ambiguous ``; `theme::Logo { … }` を rsx の中で使うと別の形で失敗します。マクロが素の識別子しか受け付けないからです。

解決策は名前付きインポートです。これが曖昧さを解消し、マクロの要件も満たします（マクロはタグの綴りから `<Tag>Props` を組み立て、`Logo` から `LogoProps` を得て、名前付きのものを見つけます）。

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

以下のすべての Rust の例はその行で始まります。glob ではなく名前でインポートするアプリケーションでは、この衝突は起こりません。

クレートルートを glob インポートしないアプリケーションでは、コンポーネントは次のとおりです。

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

Rust の形式は通常の関数 `Logo(LogoProps { … })` です。`LogoSize` は 5 段を持ち、プレリュードには含まれていません。

## サイズ

5 つの段が `sizeMap` レコードに対応します。`xs` = 1.25rem、`sm` = 1.625rem、`md` = 2rem（デフォルト）、`lg` = 3.5rem、`xl` = 5rem です。段は内側のボックスの幅*と*高さを決めます。プレースホルダーも同じ正方形を保つので、画像を頭文字の面に差し替えるテンプレートでもリフローしません。

Vue の解決の段は `sizeMap[size] ?? sizeMap.md` なので、未知のトークン（空文字列を含む）は見つからない長さではなく `md` に解決されます。Rust の写しも同じレコードを `LOGO_SIZE_MAP` として、同じ `??` ガードを `logo_size_from_str` に持っています。さらにコンパイル時の形式を好む呼び出し元向けに、型付きの `LogoSize` enum（`Xs`、`Sm`、`Md`、`Lg`、`Xl`）を提供します。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## 画像かプレースホルダーか

`src` があればマークは `<img class="hk-logo-img">` になり、`size` で大きさが決まり、`alt` はそのまま書かれます。`src` がない場合、空の `src` も Vue の真偽判定とまったく同じく不在として扱われ、マークは `<div class="hk-logo-placeholder">` になります。パレットの primary 色で塗りつぶされ、`alt` の最初の文字を大文字化して表示します。`alt` がなければレイヤーグリフを表示します。

Rust の写しはこの分岐をバイト単位で再現します（`has_src` は `src` が空でないことで、`None` と `Some("")` のどちらもプレースホルダー面になります）。インラインの JSX グリフも含み、それは `display:contents` のホスト上で `dangerous_inner_html` を通して出力されるので、SVG に余分なボックスは付きません。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

サンプルはインラインの `data:` 画像を使っているので、ページに外部アセットは要りません。最後の 2 つは名前を運ぶ分岐を示します。頭文字は最初の文字を大文字化したもので（`"celestia"` → `C`）、`alt` がまったくない場合はプレースホルダーがローカライズされた語「Logo」をアクセシブル名としてフォールバックします。

## リンク

`href` を渡すと外側の要素は `<div class="hk-logo">` ではなく `<a class="hk-logo">` になります。ボックス、マーク、クリックイベントはどちらでも同じなので、ホームへリンクするヘッダーロゴを 1 行の変更で済ませられます。`href` はライブラリの他の部分と同じスキームの許可リスト（`safeHref`）を通ります。`http(s)`、`mailto`、`tel`、ルート相対パス、フラグメント、`./` / `../` はそのまま通り、それ以外、とりわけ `javascript:` は `#` に無害化されるので、アンカーはクリック可能なまま無効になります。Rust の写しは同じ許可リストの監査済み移植（`layout::nav_item::safe_href`）を再利用し、ルールを 2 つ目のコピーとして持たせていません。

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## インタラクション

マークは、リンクかどうかに関わらず、ボックスのどこかを押すと `click` を発火します。`href` があると押下はアンカーもたどるので、それを横取りするホストは自身が発火するイベントに `preventDefault` を呼ぶ必要があります。Rust の写しも同じ押下を `onclick` で通知し、自前の状態は持ちません。

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```

サンプルはカウントをページに残すためにナビゲーションを抑止しています。マークを押すとドキュメントを離れる代わりにカウントが増えます。この節には設計上 Rust のフェンスがありません。カウンターはインタラクションであり、静的なスナップショットでは実行できないからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**プロップ** — `Logo`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**2 つの形式の差分。** 上の Rust の表を信じる前にこれを読んでください。`Logo` はクレート内で共有されている唯一の名前で、`component_api` はページの `component.rust: Logo` を `basic/image.rs` のクレートルートのコンポーネント、つまり古い [Logo（Rust 版）](./logo-rust.md)に解決します。したがって表に並ぶのはそのコンポーネントのフィールド（`src: String`、`alt`、`height`、`max_width`、`class`）であり、写しのものではありません。

このページが説明する `theme::logo` の写しは別の構造体を受け取ります。

| Prop | Type | Default |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` または空文字列はプレースホルダー面になります |
| `alt` | `String` | `""` — 画像の `alt`、プレースホルダーのラベル、頭文字の元 |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs`、`Sm`、`Md`、`Lg`、`Xl` |
| `href` | `Option<String>` | `None` — `safeHref` を通ります |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — ホストの押下を再発火します |

この 5 つのフィールドは、写し自身のヘッダーが文書化しているもので、その単体テストが構築しているものです。このページのフェンスではそれらを動かせない（[インポート](#import)を参照）ので、表は生成物ではなく `packages/components/src/theme/logo.rs` から引用しています。上の生成されたフィールド一覧を所有するのは [Logo（Rust 版）](./logo-rust.md)のページです。

## アクセシビリティ

- 画像がある場合、マークの名前はその `alt` です。短く保ってください。文ではなくプロダクト名やサイト名にします。周囲のアンカーがそのテキストをリンク名として継承するからです。
- 画像がない場合、プレースホルダーは `role="img"` と `aria-label` を持ちます。`aria-label` は `alt` が与えられていればそれ、なければローカライズされた「Logo」のフォールバックです。したがって空の `alt` でもマークに名前が付きます。装飾的になるわけではありません。テンプレートのマークをアクセシビリティツリーから隠したいなら、ロゴ自体をレンダリングしないでください。
- 頭文字の面は大文字化した 1 文字を表示しますが、名前は `alt` 全体のままです。スクリーンリーダーは「Celestia」と読み、「C」とは読みません。
- リンク形式は `<a>` なのでタブ順に入り、スタイルシートは 2 重の `:focus-visible` アウトラインを与えます。`<div>` 形式はフォーカスできません。リンクしないロゴはクリックできる家具であるべきではないので、ボタンであるかのように `click` ハンドラーを付けないでください。マークをボタンにする必要がある場合は、本物の `<button>` で包み、そのボタンにラベルを付けてください。
- `href` の値は安全側に倒れて `#` になります。悪意のある、または打ち間違えたスキームはマークをどこにも行かない不活性なアンカーに変えます。これはコンポーネントが信頼できない値に対して意図した失敗の形です。

## 関連コンポーネント

- [Logo（Rust 版）](./logo-rust.md) — クレートルートの `Logo`。このページの Rust 名を共有する古い画像コンポーネントで、このページの写しではありません。
- [HkIcon](./icon.md) — ブランド以外のあらゆるマークのためのグリフのプリミティブ。
- [HkAvatar](./avatar.md) — 同じプレースホルダーの考え方を持つアイデンティティ画像。人向けのサイズです。
- [EmptyState](./empty-state.md) — 通常マークが誘い文の上に置かれる場所。
