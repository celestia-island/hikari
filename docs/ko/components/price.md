---
title: Price 가격
icon: circle-dollar-sign
component:
  layer: layer1
  group: data-display
  order: 140
  vue: HkPrice
---

# Price 가격

`HkPrice`는 금액 표시 단자입니다: 통화 코드의 소수부 자리수(또는 명시적 `precision`), `/1M` 같은 선택적 단위 접미사, 선택적인 기준 환산, 그리고 숫자 열이 자릿수별로 정렬되도록 `tabular-nums`를 가집니다. 추측하지 않습니다: 채워지지 않은 금액은 "설정 안 됨" 접근 가능한 이름을 가진 차분한 줄표(em dash)이고, 기준 환산은 환율이 0 보다 큰 유한 숫자일 때만 렌더링됩니다.

- 사용자가 바라보는 동안 애니메이션되는 값은 [HkRollingNumber](./rolling-number.md)을 쓰십시오. 가격은 정적인 숫자입니다.
- 편집 가능한 금액은 이 컴포넌트가 아니라 HkMoneyInput의 역할입니다: `HkPrice`에는 입력도, 포커스 대상도, 모델도 없습니다.
- 전체에 대한 비율("20,000 중 8,231")은 [HkShareBar](./share-bar.md)의 역할입니다. 가격은 비율이 아니라 하나의 금액입니다.

## 임포트

```hikari tsx
import { HkPrice, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };

export default () => <HkPrice amount={42} currency={usd} />;
```

`currency`는 코드 문자열이 아니라 평범한 객체 — `{ code, symbol?, name?, decimals }` — 입니다: 기본 정밀도를 결정하는 것은 소수부 자리수이므로, 설정 행을 이미 가진 호스트는 그것을 그대로 전달합니다. `normalizeCurrency`는 코드의 공백을 제거하고 대문자로 바꾸며, `decimals`를 0..8로 강제하고 빈 `symbol`을 제거하므로 절반만 채워진 행도 예외를 덬지고 렌더링됩니다.

## 금액과 정밀도

`amount`는 `currency`의 주요 단위이고, `precision`이 덮어쓰지 않는 한(0..8로 클램프) 통화의 소수부 자리수로 포맷됩니다. 그룹 구분은 정수 세 자리마다 `,`이고 소수점은 모든 로케일에서 `.`입니다. 따라서 표시 텍스트는 파서를 거쳐 왕복되는 형태가 유지되므로 다른 숫자로 읽힐 수 없습니다. `unit`은 금액 뒤에 렌더링되는 평범한 접미사입니다.

기호는 장식입니다(`aria-hidden`). 읽히는 이름은 통화 코드인데, 맨 `$`는 USD, CAD, AUD 사이에서 모호하기 때문입니다.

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

## 설정되지 않은 금액

`null`, `undefined`, 유한하지 않은 금액은 0이라는 가격이 아닙니다: 조용한 잉크로 "설정 안 됨" 접근 가능한 이름을 가진 줄표를 렌더링합니다. 0 금액은 실제 금액이므로 `0.00`을 렌더링합니다.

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

## 기준 환산

`reference`는 `{ currency, rate, asOf? }`이고, `rate`는 주요 단위 하나가 몇 기준 단위를 사는지이며 `asOf`는 호스트가 포맷한 불투명한 시간으로 컴포넌트는 것을 파싱하지 않습니다. 환산은 환율이 0 보다 큰 유한 숫자일 때만 보조 ≈ 숫자로 렌더링됩니다. 없거나 0이거나 음수이거나 `NaN`인 환율은 주요 금액만 렌더링됩니다. 추정한 환율로 금액을 환산하는 일은 없습니다. 감사 줄 — 1 USD = 0.92 EUR · <날짜> 기준 — 은 툴팁이자 네이티브 `title`이므로 호버 없이도 숫자를 감사할 수 있습니다.

기준 스팬은 포커스를 받을 수 있으므로(`tabindex=0`) 툴팁은 포인터뿐만 아니라 키보드에서도 열립니다.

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

## 형태와 크기

`variant`는 구조를 고릅니다: 문단과 세부 행에는 `text`(기본값), 빽빽한 테이블의 필에는 `chip`입니다. `size`는 `md`(기본값) 또는 `sm`입니다. 둘 다 숫자를 테이블형으로 유지하고 주변 타입만 크기가 변합니다.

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

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `amount` | <code>Number as PropType&lt;number &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `currency` | `Object as PropType<HkCurrency>` | — | ✓ |
| `precision` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |
| `reference` | <code>Object as PropType&lt;HkPriceReference &#124; null&gt;</code> | `null` | — |
| `variant` | <code>String as PropType&lt;"text" &#124; "chip"&gt;</code> | `"text"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 접근성

- 기호는 장식이고(`aria-hidden="true"`), 통화 코드는 주요 스팬 안에 시각적으로 숨겨진 텍스트로 렌더링되므로 읽히는 소리는 모호한 "$1,234.50"가 아니라 "USD 1,234.50"입니다.
- 설정되지 않은 금액은 시각적으로 숨겨진 스팬에서 "설정 안 됨"을 알리고 줄표 자체는 `aria-hidden`입니다.
- 기준 숫자 앞에는 시각적으로 숨겨진 "추정"이, 뒤에는 기준 코드가 붙습니다. 환산의 근거(환율과 기준 시간)는 `title`와 툴팁 텍스트이므로 호버, 포커스, 복사 모두로 도달할 수 있습니다.
- 기준 스팬은 `tabindex="0"` 정지점이고 `focus-visible` 아웃라인을 가집니다. 정적 금액은 자체적으로 정지점을 더하지 않습니다.
- 숫자는 `tabular-nums`이므로 값이 바뀌어도 열이 흔들리지 않습니다.

## 관련 컴포넌트

- [HkRollingNumber](./rolling-number.md) — 라이브 표시에서 값이 바뀌면 굴러가는 숫자입니다.
- [HkShareBar](./share-bar.md) — "Y 중 X" 구성을 위한 비율 바입니다.
- [HkCopyBadge](./copy-badge.md) — 숫자가 복사해야 할 식별자일 때 쓰는 상호작용형 태그입니다.
- [Comment](./comment.md) — 가격이 스레드 노트의 일부일 때 쓰는 댓글 블록입니다.
- [HkTag](./tag.md) — 텍스트가 숫자가 아니라 분류일 때 쓰는 정적 레이블 필입니다.
