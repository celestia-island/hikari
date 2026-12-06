---
title: コーナーテキスト
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText

`HkCornerText` はヘッダーやフッターの帯の 1 つの角に置く、1 本のテキストレーンです。項目をインラインで流し、その角に寄せ、項目の間で折り返し（項目の中では折り返さず）、デフォルトではクロームらしく控えめなインクで読みます。本品があるのは、帯のテキストレーンがアプリごとの flex ラッパーへ流れていき、コンプライアンス行まるごとを 1 本の `nowrap` 行に押し込んだり、2 行目を固定高の帯の外で切ったりしていたからです。

- クロームが、狭いウィンドウでも生き残らねばならないテキストを運ぶときはいつでも使ってください。届出番号、バージョン文字列、システム名、同じレーンに乗るステータスチップなど。
- 1 つのインスタンスは**1 つの角のための 1 本のレーン**です。2 つを縦に積むとその角は 2 行になり（身元が上、届出が下）、それぞれがその角の寄せ方を保ちます。
- レーンは内容だけのものです。背景も枠も余白も自分では描かないので、バッジ（[Badge](./badge.md) を参照）でもステータスピルでもありません。

このコンポーネントは **Vue 専用**です。Rust クレートに `CornerText` のミラーはありません。

## インポート

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

すべてのプロップは任意です。`align` は `"start"`、`items` は `[]`、`as` は `"div"`、`muted` は `true`、`ariaLabel` は未設定です。同じレーンは 2 通りに組めます。構造化された `items` のリストか、任意のインライン子を持つデフォルトスロットです。両方は併用でき、`items` が先に出ます。

## 寄せと折り返し

`align` は `"start" | "center" | "end"` で、ヘッダー／フッターの 6 つの角すべてをカバーします（どちらの帯でも左、中央、右）。これは flex の justify と、折り返した行のテキストの寄せの**両方**を決めるので、右の角のレーンで項目があふれて 2 行目になっても右端に張り付きます。このコンポーネントが直すために書かれた症状がまさにそれです。

各項目は `white-space: nowrap` の原子です。レーンは原子の**間**で折り返し、原子の中では決して折り返さないので、届出番号が途中で切れることはありません。行数は項目数と使える幅で決まります。行間と列間は別々（`2px` と `var(--space-8, 0.5rem)`）で、レーンは `max-width: 100%` と `min-width: 0` を持つので、帯を広げるのではなく自分の角に収まります。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

3 つのインスタンスは意図的に狭い `280px` の帯を共有しています。それがこのコンポーネントの狙いです。1 本目のレーンは 2 行・3 行に流れても各行は左端から始まり、`end` のレーンの行は右端揃えのままです。

## 項目、リンク、空の場合

項目は `{ key, text, href? }` です。`href` があると `a.hk-corner-text-entry[data-link="true"]` として描画され、`rel="noopener noreferrer"` を付けて新しいタブで開きます。ライブラリの他の場所にあるコンプライアンス届出と同じ契約です。`href` がなければただの `span` です。

`key` はリストのキーで、描画されません。キーが違えば、2 つの項目が同じ `text` を共有してもかまいません。

レーンは**描くものがなければ何も描きません**。判定はスロットの存在ではなく、描画されたノードに対して行われます。項目ゼロの `items` と、`[]`、`null`、`false`、`""`、または空白だけの文字列を返すスロットを合わせても要素は 1 つも生まれないので、角に見えない箱が flex の余白ごと残ることはありません。数値は常に内容として数えられ（`0` も本物です）、要素やコンポーネントは何も見えなくても内容として数えられます。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

中央のセルが意図的に空になっているのは、レーンにスロットが渡されたものの、スロットが何も描かなかったので箱が存在しないからです。下のセルは同じ判定のもう片側を示しています。

## インク、ランドマーク、`nav` タグ

デフォルトでレーンは控えめで（`data-muted="true"` と `opacity: 0.6`）、クロームのテキストはページのテキストより静かに保たれます。`muted={false}` はその属性を外し、強調を担う角のためにインクを元に戻します。

`as="nav"` にするとレーンは `<div>` ではなく `<nav>` として描画されます。コンプライアンスのリンク群にふさわしい形です。アクセシブル名は `ariaLabel` から取られますが、それは **`as` が `"nav"` のときだけ**です。`div` ではこのプロップは無視され、`nav` で指定しない場合はランドマークに名前が付きません。`as` は `"div"` と `"nav"` 以外を受け付けません。

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## アクセシビリティ

- レーンの項目はインラインテキストとアンカーです。`nowrap` の原子規則により、項目は途切れない 1 本の文字列として読み上げられます。届出番号に望ましいのはまさにこれです。
- `ariaLabel` が DOM に届くのは `as="nav"` のときだけです。`div` のレーンは名前もロールも持ちません。装飾的なクロームのテキストとしてはそれが正しく、同時に、リンクのレーンは `nav` にラベルを付けて、飛ばせたり直接飛び先にしたりできる形にすべき理由でもあります。
- リンクの項目は普通のアンカーです。キーボードで順に到達でき、フォーカス表示はスタイルシートが付け（`underline`）、新しいタブで開くことを読み上げません。「新しいタブ」のヒントが重要なら、項目のテキストに入れてください。
- `muted` はレーンの `opacity: 0.6` であって色ではありません。明るい背景では実効コントラストを半減させます。訪問者が読むべきものに控えめのデフォルトを使う前に確認してください。
- 空レーンの判定により、描くものがないレーンはアクセシビリティツリーから丸ごと消えるので、角に無名で匿名の箱が読み上げ順に残ることはありません。
- 積み重ねたレーンは読み上げ順で別々の要素になります（身元が先、届出が後）。順序は DOM の順序で、両者をまとめるグループロールはありません。

## 関連コンポーネント

- [Badge](./badge.md) — 角のテキストに箱が必要なときの、件数や状態の印。
- [CopyBadge](./copy-badge.md) — 読むだけでなくコピーされることを想定した値。
- [AuthScreen](./auth-screen.md) — フッターに独自のコンプライアンス行を載せるページシェル。
