---
title: Price 価格
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price

`HkPrice` は金額表示の原子です。通貨コードの最小単位の桁数（または明示した `precision`）、`/1M` のような任意の単位サフィックス、任意の参考通貨への換算、そして `tabular-nums` を持つので、数字の列が桁ごとに揃います。決して推測しません。未設定の金額は落ち着いたダッシュと「Not set」のアクセシブル名になり、参考換算はレートが 0 より大きい有限の数であるときにだけ描画されます。

- ユーザーが見ている間に数字が動く値には [HkRollingNumber](./rolling-number.md) を使ってください。価格は静止した数字です。
- 編集可能な金額はこのコンポーネントではなく HkMoneyInput の仕事です。`HkPrice` に入力も、フォーカス対象も、モデルもありません。
- 合計に対する割合（「20,000 のうち 8,231」）は [HkShareBar](./share-bar.md) の仕事です。価格は 1 つの金額であって、比率ではありません。

## インポート

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency` はコード文字列ではなく素のオブジェクト `{ code, symbol?, name?, decimals }` です。デフォルトの精度を決めるのは最小単位の桁数なので、設定行をすでに持っているホストはそのまま渡せます。`normalizeCurrency` はコードを前後の空白を詰めて大文字化し、`decimals` を 0..8 に丸め、空の `symbol` を落とすので、中途半端な行でも例外を投げずに描画されます。

## 金額と精度

`amount` は `currency` の主単位で、`precision` が上書きしない限り（0..8 に丸められます）通貨の最小単位の桁数で整形されます。桁区切りは整数部 3 桁ごとの `,`、小数点はどのロケールでも `.` なので、表示されたテキストはパーサーを通して往復でき、別の数として読まれることは決してありません。`unit` は金額の後に描画される素のサフィックスです。

記号は装飾（`aria-hidden`）です。読み上げられる名前は通貨コードです。裸の `$` だけでは USD か CAD か AUD が曖昧になるからです。

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const kwd: HkCurrency = { code: "KWD", symbol: "KD", decimals: 3 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={1234.5} currency={usd} />
    <HkPrice amount={1234.5} currency={jpy} />
    <HkPrice amount={1234.5} currency={kwd} />
    <HkPrice amount={0.00042} currency={usd} unit="/1M" precision={6} />
  </div>
);
```

## 未設定の金額

`null`、`undefined`、および有限でない金額は、決して 0 の価格ではありませんでした。これらは控えめなインクで、アクセシブル名「Not set」を持つダッシュを描画します。0 は本物の金額で、`0.00` と描画されます。

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={null} currency={usd} />
    <HkPrice amount={0} currency={usd} />
  </div>
);
```

## 参考換算

`reference` は `{ currency, rate, asOf? }` で、`rate` は主単位 1 が買える参考通貨の単位量、`asOf` はホストが整形した不透明なタイムスタンプで、コンポーネントが解析することはありません。換算はレートが 0 より大きい有限の数であるときにだけ、副次的な「≈」の数字として描画されます。レートがない、0 である、負である、または `NaN` であるときは主金額だけを描画します。金額が推測のレートで換算されることはないからです。監査行「Approximate · 1 USD = 0.92 EUR · As of <date>」はツールチップでもありネイティブの `title` でもあるので、数字はホバーせずとも監査できます。

参考換算のスパンはフォーカス可能（`tabindex=0`）なので、ツールチップはポインターからだけでなくキーボードからも開きます。

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency, HkPriceReference } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const eur: HkCurrency = { code: "EUR", symbol: "€", decimals: 2 };
const reference: HkPriceReference = { currency: eur, rate: 0.92, asOf: "2026-12-03" };
const withoutRate: HkPriceReference = { currency: eur, rate: 0 };
const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkPrice amount={42} currency={usd} reference={reference} />
    <HkPrice amount={42} currency={usd} reference={withoutRate} />
  </div>
);
```

## 形とサイズ

`variant` は骨格を選びます。散文や詳細行には `text`（デフォルト）、密なテーブルのピルには `chip` です。`size` は `md`（デフォルト）か `sm` です。どちらも数字を等幅桁に保ち、変わるのは周囲の文字組みだけです。

```hikari tsx
import { HkPrice } from "@celestia-island/hikari";
import type { HkCurrency } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkPrice amount={12.5} currency={usd} variant="text" size="md" />
    <HkPrice amount={12.5} currency={usd} variant="chip" size="sm" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## アクセシビリティ

- 記号は装飾（`aria-hidden="true"`）です。通貨コードは主スパンの中に視覚的に隠したテキストとして描画されるので、読み上げは曖昧な「$1,234.50」ではなく「USD 1,234.50」になります。
- 未設定の金額は、視覚的に隠したスパンから「Not set」を通知します。ダッシュ自体は `aria-hidden` です。
- 参考換算の数字には視覚的に隠した「Approximate」が前置され、参考通貨のコードが後置されます。換算の根拠（レートと取得日時）は `title` とツールチップのテキストなので、ホバーでもフォーカスでもコピーでも届きます。
- 参考換算のスパンは `tabindex="0"` の停止点で、`focus-visible` の輪郭を持ちます。静止した金額は自分では停止点を加えません。
- 数字は `tabular-nums` なので、値が変わっても列がずれません。

## 関連コンポーネント

- [HkRollingNumber](./rolling-number.md) — 変化すると回る数字。ライブな表示に使います。
- [HkShareBar](./share-bar.md) — 「Y のうち X」という内訳のための比率バー。
- [HkCopyBadge](./copy-badge.md) — 数字がコピーすべき識別子であるときの、インタラクティブなタグ。
- [Comment](./comment.md) — 価格がスレッド付きのメモの一部であるときの、コメントブロック。
- [HkTag](./tag.md) — テキストが数字ではなくカテゴリであるときの、静的なラベルピル。
