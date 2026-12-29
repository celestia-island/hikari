---
title: アイコン
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
---

# Icon

`HkIcon` は、ライブラリ自身の lucide レジストリから 1 つのグリフを `span.hk-icon` の中に描画します。これは、デザインシステムの残りの部分が**名前で**グリフを要求できるようにするために存在します。名前とは文字列のことで、ホストがデータや i18n、テーマに載せて運べます。アイコンごとにコンポーネントをインポートする必要はありません。これはグリフのプリミティブであり、ボタン、チップ、タグ、バッジ、空状態はいずれも自前の `<svg>` を描く代わりにこれを使います。

- ボタン状のヒットエリアの中のグリフは、クリックハンドラーを付けたアイコンではなく、[HkIconButton](./icon-button.md) です。
- トークンとして読める小さな着色カプセルの中のグリフは、[HkIconChip](./icon-chip.md) です。
- ブランドマークは [Logo](./logo.md) です。`HkIcon` はブランドアセットを持ちません。
- グリフは単独では言葉で語れません。常に近くのラベル、ボタン、あるいはホスト上の明示的な `aria-label` が必要です。

## インポート

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Vue の名前は `HkIcon` としても短いエイリアス `HIcon` としてもエクスポートされます。例では `HkIcon` を使っています。コンポーネントは lucide コンポーネントを包む `<span>` をレンダリングするので、装飾的なグリフのアクセシブル名は誰の担当でもありません。詳しくは[アクセシビリティ](#アクセシビリティ)を参照してください。

## サイズ

`size` は 7 段の閉じた集合です。`16`、`20`（デフォルト）、`24`、`32`、`40`、`48`、`64` で、それぞれはインラインの幅ではなくスタイルシートのルール（`hk-icon-16` … `hk-icon-64`）です。グリフはボックスに合わせて拡大縮小します。描画自体は `currentColor` を使うので、`color` で指定しない限りアイコンは周囲のテキストからインクを継承します。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
```

## カラートーン

`color` は 7 つのテーマトーンの 1 つを指定し、`primary`、`secondary`、`accent`、`success`、`warning`、`danger`、`muted` のいずれかから選び、`hk-icon-{tone}` を追加します。これはパレットの色変数を読みます。未設定のままにするとグリフは `currentColor` を保ちます。これはテキストや色付きボタンの内側に乗るグリフのデフォルトです。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
```

## 名前、エイリアス、パック

`name` は型ではなく文字列です。レジストリにない名前は、ライブラリのどこでも型エラーになりません。`iconByName` は `Info` を返すので、タイプミスは失敗する代わりに灰色の「i」を描きます。3 つの綴りが解決されます。

1. レジストリキーをそのままの綴りで指定する — レジストリがキーにしている PascalCase の lucide エクスポート名です（`"Sparkles"`、`"Trash2"`、`"Settings"`、およびエイリアスの `CheckCircle2` / `AlertTriangle` / `AlertCircle`）。
2. 同じ名前を小文字 / kebab / snake の文字列から大文字化する。`iconByName` は文字列の先頭と、`-` / `_` の連続のたびに続く1文字目を大文字にし、区切り文字を落とすので、サーバーやテーマの辞書は `"chevron-left"` や `"trash-2"` を渡せます。これはレジストリキーの別の綴りであって、2 つ目のキーではありません。`"chevronleft"` は `Chevronleft` になりますが、これはレジストリにないため `Info` を描きます。
3. 2 つのセマンティックキー `close` と `back` は、まず関数パイプラインを通ります。登録されたマテリアルパックがあれば、その独自のサニタイズ済み SVG でグリフを置き換えられ（ウィンドウクロームのファミリーを差し替えるテーマなど）、パックがなければ組み込みのエイリアスにフォールバックします。`close` は lucide の `X`、`back` は `ChevronLeft` です。

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

最初の 2 つは同じグリフを 2 つの綴り（レジストリキー、そしてそれを大文字化した kebab 文字列）で描きます。最後の 2 つはセマンティックキーです。ここではコンパイル時に何も検証されません。何にも解決しない名前は静かに `Info` フォールバックをレンダリングするので、出荷前に新しい名前をレジストリ（`packages/vue/src/composables/iconRegistry.ts`）で確認してください。

## Rust ミラー

クレートはこのコンポーネント自身のミラーを `HkIcon` として同梱しています（`packages/components/src/utils/icon.rs`）。同じ `span.hk-icon` ラッパー、同じ 7 段のサイズと 7 種のトーン（Vue ビルドが出荷する一枚のスタイルシートからコンパイル）、グリフを囲む同じ lucide svg フレームです。差分は、Vue の契約が型付きの Rust アイコン集合の持たないランタイムの能力を必要とする箇所に、ちょうど集まっています。

- グリフは文字列ではなく、型付きの `MdiIcon` 列挙型です。Vue の `name` はランタイム レジストリ（上で述べた kebab 再綴りと、静かな `Info` フォールバックを含みます）を経由しますが、Rust の集合にランタイム レジストリはありません。未知の名前はそもそも綴ることができず、フォールバック グリフは明示的な `MdiIcon::Information` です。
- 機能キー `close` / `back` はミラーされません。そのペイロードは、実行時にホスト設定から届く生の SVG 文字列で、閉じた列挙型はそれを運べません。`MdiIcon::Close` は、内蔵エイリアスが解決するのと同じグリフを描きます。
- `color` は `tone: Option<IconTone>` になります。同じ 7 トーンで、`None` が「`color` を設定しない」の代わりです。グリフは `currentColor` を保ちます。
- `size` は `GlyphSize` になります。`GlyphSize::Rung(IconSize::…)` は両側が共有する段チャネルで、`GlyphSize::Exact(px)` は生 lucide チャネル（svg の `width`/`height` 属性、段クラスなし）をミラーします。Vue 側で生の lucide アイコンを置くサイトのためのものです。
- Rust 側は、Vue のサイトがホスト CSS とアイコンを包む要素に委ねていることを、名前を付けて明示的に持ちます。`svg_class`（svg 自身への class 属性）、`mechanism`（`Intrinsic` はサイズ属性を保ち、`ParentCss` はそれを落としてホストのルールだけにボックスを持たせます）、`glyph_box` と `svg_attr_host`（マークアップが `span.hk-icon` とその描画に干渉しない `display:contents` ホストに乗るかどうか）、そして `stroke_width`（グリフごとの stroke-width 属性）です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**プロップ** — `HkIcon`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

<!-- api:end -->

## アクセシビリティ

- ラッパーは `<span class="hk-icon">` で、ロールもアクセシブル名もありません。自分のテキストの隣にある装飾的なグリフは正しく沈黙します。これは一般的なケースで、ホスト側の対応は何も要りません。
- グリフが*そのまま*コントロールの内容である場合は、名前はコントロールから与えられます。[HkIconButton](./icon-button.md) ではボタンの `aria-label` が名前です。素の `<button>` の中の `HkIcon` には、そのボタンに書いた `aria-label` が必要です。
- グリフが周囲のテキストで繰り返されない意味を運ぶ場合は、ホストが所有する要素に `role="img"` と `aria-label` を置いてください。`HkIcon` はどちらも宣言していませんし、Vue の JSX 型付けはコンポーネントが宣言したプロップしか受け付けないので、それらを渡すのではなくアイコンを包む（またはボタンを使う）ようにしてください。
- 名前はコンパイル時に検証されません。綴りを間違えた `name` も型チェックを通り、`Info` フォールバックをレンダリングします。そのときスクリーンリーダーの利用者は、ホストのラベルが言っている内容を聞くことになり、そのラベルは今や嘘をついています。名前を書くときはレジストリで確認してください。
- サイズはスタイルではなくクラスです。`16` はテキストと並べる標準の段、`20` は本文のデフォルトの段です。テキストの行ではなく独立したマークには 32 以上を保ってください。

## 関連コンポーネント

- [HkIconButton](./icon-button.md) — 1 つのグリフを本物のボタンとして。アイコンボタンのフォーカスリングとラベルの配線を備えます。
- [HkIconButtonGroup](./icon-button-group.md) — 1 本のセグメント化されたトラックに並んだ複数のアイコンボタン。
- [HkIconChip](./icon-chip.md) — 着色カプセルの中のグリフ。トークンやステータスに使います。
- [Badge](./badge.md) — 多くの場合アイコンを持つテキストラベル。
- [Logo](./logo.md) — ブランドマーク。画像、またはトーンで塗りつぶしたプレースホルダーです。
