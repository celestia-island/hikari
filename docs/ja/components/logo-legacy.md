---
title: Logo (legacy) ロゴ（旧）
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (legacy)

`Logo` は旧式の移行用サーフェスです。Rust クレート最初のロゴで、固定の高さ、最大幅、`object-fit: contain` を持つ素の `<img class="hk-logo">` です。画像 URL を唯一の必須プロップとして受け取り、その周りに `contain` のボックスを置くので、横長のワードマークも正方形のアイコンも同じスロットに収まります。既存の Rust ページをビルドできるまま保つもので、新しいコードでは [Logo](./logo.md) で説明している Vue マークの写し `theme::logo::Logo` を優先してください。

- 名前を共有しているにもかかわらず、両者は互いの写しでは**ありません**。このコンポーネントはクレートルートの `Logo` という名前を所有し、1 つの `<img>` をレンダリングします。計装されたロゴは `theme::logo::Logo` で、アンカーまたは div の中に画像*または*プレースホルダー面を、名前付きサイズ、クリックイベント、プレースホルダーグリフとともにレンダリングします。同じ名前が 2 つのモジュールにあるということは 2 つの異なるコンポーネントがあるということで、このクレートにしては珍しく、*古い*方が短い名前を得ています。
- すでにこの形をレンダリングしている Rust ページを移行するあいだはこれを使い、そのページがヘッダー / スプラッシュのマークを必要とするようになったら `theme::logo::Logo` に切り替えてください。名前付きサイズ、頭文字またはグリフの面、`href` リンクが得られます。
- Vue の面のロゴは [HkLogo](./logo.md) です。このコンポーネントは独自の Vue 形式を持ちません。

## インポート

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

Rust の形式は通常の関数 `Logo(LogoProps { … })` です。そのインポートブロックには重要な点が 2 つあり、どちらもフェンスをコンパイルして確かめたものです。

- `use hikari_components::*;` はすでにこの `Logo` を取り込んでいます。しかしフェンスはプレリュードも glob インポートし、*theme* の写しの `LogoProps` がプレリュードのテーマ再エクスポート経由で届くため、素の `Logo { … }` ブロックは `` error[E0659]: `LogoProps` is ambiguous ``. The explicit `LogoProps as LegacyLogoProps` import settles it.。明示的なインポートがこれを解決します。rsx マクロはコンポーネントのタグの綴りからプロップスの名前を組み立て、エイリアスをたどって元の名前に戻ることはしないので、サンプルでは両方の名前をいっしょにエイリアスして `LegacyLogo { … }` と書きます。

## Height and maximum width
## 高さと最大幅
`height` is the box height in pixels (default 40) and `max_width` its ceiling (default 160); the image is set to `width: auto` with `object-fit: contain`, so a wide wordmark is capped by the width and a tall mark by the height. Both are numbers, not CSS lengths — a host that needs a 2rem box asks for `32`.
`height` はボックスの高さを画素で指定し（デフォルト 40）、`max_width` はその上限です（デフォルト 160）。画像は `width: auto` と `object-fit: contain` に設定されるので、横長のワードマークは幅で、縦長のマークは高さで制限されます。どちらも CSS の長さではなく数値です。2rem のボックスが必要なホストは `32` を指定します。
Both fields are written into the inline style unconditionally, so a block that omits them gets a 40×0 box (`max-width: 0`) that paints nothing, not a natural-size image. In the sample below each block names the two values it needs.
どちらのフィールドもインラインスタイルに無条件で書き込まれるので、それらを省略したブロックは何も描かない 40×0 のボックス（`max-width: 0`）になり、自然な大きさの画像にはなりません。以下のサンプルでは、各ブロックが必要な 2 つの値を明示しています。
```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

The samples use inline `data:` images so the page needs no external asset, which is also why the fences are self-describing: the same URL literal appears in each block.
サンプルはインラインの `data:` 画像を使っているので、ページに外部アセットは要りません。フェンスが自己記述的であるのも同じ理由です。同じ URL リテラルが各ブロックに現れます。
## Alt text and host classes
## alt テキストとホストのクラス
`alt` is written to the image verbatim. Its `#[props(default = "Logo")]` never reaches a call site: the `#[component]` macro rewrites `String` parameters into `Option<String>` fields, so an omitted `alt` renders `alt=""` and the mark is announced as nothing — an image with an empty alt is decorative. Pass a name explicitly whenever the mark means something. `class` is appended after the component's own class, which is the escape hatch for a one-off margin or a host hook; the styles are inline, so a host cannot retint the box with a class of its own.
`alt` は画像にそのまま書き込まれます。その `#[props(default = "Logo")]` は呼び出し側に決して届きません。`#[component]` マクロが `String` パラメーターを `Option<String>` フィールドに書き換えるので、`alt` を省略すると `alt=""` がレンダリングされ、マークは何も読まれません。空の alt を持つ画像は装飾的です。マークに意味があるときは常に名前を明示的に渡してください。`class` はコンポーネント自身のクラスの後に追加され、1 回限りのマージンやホストのフックのための逃げ道になります。スタイルはインラインなので、ホストは自前のクラスでボックスを着色し直すことはできません。
```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```

<!-- api:start -->
## API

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

**Delta between the two `Logo` names.** This table is the crate-root component, which is the one a page's `component.rust: Logo` resolves to. The theme mirror has a different field set — `src: Option<String>`, `alt`, `size: LogoSize`, `href`, `onclick` — listed on [Logo](./logo.md).
**2 つの `Logo` 名の差分。** この表はクレートルートのコンポーネントで、ページの `component.rust: Logo` が解決される先のものす。テーマの写しは別のフィールド群（`src: Option<String>`、`alt`、`size: LogoSize`、`href`、`onclick`）を持ち、[Logo](./logo.md) に一覧があります。
## Notes
## 注意事項
- `height` and `max_width` are `u32` pixels, not `Option`, so there is no way to say "natural size": the smallest useful value is whatever fits the context's row height. Passing `0` is legal and collapses the box.
- `height` と `max_width` は `u32` の画素数で `Option` ではないので、「自然な大きさ」を言う方法はありません。実用上の最小値は、そのコンテキストの行の高さに収まる値です。`0` を渡すのは合法で、ボックスは潰れます。
- `src` は必須で、スキームの検査はありません。テーマの写しが `href` をライブラリの許可リストに通すのとは違います。サーバーのペイロードから来る `src` の値はホストが検証してください。
- ボックスはインラインスタイル（`height`、`max-width`、`width:auto`、`object-fit:contain`）なので、別のフィットモードを望むホストのスタイルシートは、ルールではなくインラインスタイルを上書きする必要があります。
- 新しいサーフェスには Vue のマーク [HkLogo](./logo.md) が好ましい綴りです。画素ではなく名前付きサイズ、画像がないときのプレースホルダー面、許可リスト付きの `href` リンク、`click` イベントを備えます。
- テーマの写しは [`theme::logo::Logo`](./logo.md) として参照できます。マークを Vue ライブラリと同じ見た目にしたいときに選ぶべきコンポーネントです。
## Accessibility
## アクセシビリティ
- The mark is a single `<img>` whose name is `alt`. The declared default `"Logo"` does not survive the component macro (see the note on `alt` above), so an omitted `alt` renders an empty one and the mark drops out of the accessibility tree. Pass the product name whenever the logo is the only thing naming what the user is looking at.
- マークは名前が `alt` である単一の `<img>` です。宣言されたデフォルト `"Logo"` はコンポーネントマクロを生き延びない（上の `alt` に関する注意を参照）ので、`alt` を省略すると空の alt がレンダリングされ、マークはアクセシビリティツリーから外れます。ロゴがユーザーの見ているものを名指す唯一のものなら、必ずプロダクト名を渡してください。
- URL の読み込みに失敗した画像は、ボックスの大きさでブラウザの画像なし表示が出ます。ここにはフォールバック面を用意するものが何もなく、テーマの写しが存在する理由の 1 つです。
- 要素はフォーカスできず、画像自身のロール以外は持ちません。装飾的なブランドマークとしては正しいですが、クリックできるロゴはホストが本物のリンクやボタンで包む必要があるということでもあります。
## Related components
## 関連コンポーネント
- [Logo](./logo.md) — the mirror of the Vue mark; the preferred logo for new pages, reachable as `theme::logo::Logo`.
- [Logo](./logo.md) — Vue マークの写し。新しいページにはこれが好ましく、`theme::logo::Logo` として参照できます。
- [HkIcon](./icon.md) — 名前で指定する単一のグリフ。ブランド以外のマークに使います。
- [HkAvatar](./avatar.md) — プレースホルダー面を備えた画像スロット。