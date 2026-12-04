---
title: MoneyInput 금액 입력
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput 금액 입력

`HkMoneyInput`은 통화를 인식하는 금액 필드로, 모델은 표준 소수 텍스트입니다 — `""`, `"12"`, `"1.5"`, `"-0.25"`: ASCII 숫자, 최대 하나의 점, 그룹 구분 없음, 기호 없음. 그 문자열은 호스트가 소유하고 컴포넌트는 그것과 박스 속의 사람이 읽는 텍스트 사이만 변환합니다. 그룹 구분과 고정 정밀도는 포커스가 벗어날 때 나타나고, 표준 텍스트는 포커스가 들어올 때 돌아왔으며, 입력 중에 캐릿 아래에서 엘리먼트가 다시 쓰이지 않습니다.

이 컴포넌트에는 Rust 미러가 없습니다. Vue 전용입니다.

- 통화가 아닌 일반 값은 `HkInput`입니다 — 정밀도 예산도, 기호도, 범위 메시지도 없습니다.
- 단위 선택기가 붙은 토큰 예산("128K", "1.5M")은 [HkTokenInput](./token-input.md)입니다. 이쪽은 소수 텍스트가 아니라 절대값 숫자에 동작합니다.
- 문자 텍스트와 `{{ token }}` 플레이스홀더를 섞는 필드는 [HkTemplateField](./template-field.md)입니다.

## 임포트

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

통합 지점은 `modelValue` + `@update:modelValue`입니다: 호스트가 표준 문자열을 저장하고 다시 돌려 씁니다. `min` / `max`는 권고성입니다 — 범위를 벗어난 금액은 현지화된 범위 메시지로 보고되지만 사용자 몰래 클램프되지 않습니다.

## 통화와 정밀도

`currency`는 필드의 기호(통화에 기호가 없으면 코드), 기본 정밀도(`currency.decimals`), 범위 메시지의 형식을 제공합니다. 이를 생략하면 필드는 소수 두 자리의 맨 숫자가 됩니다. `maxDecimals`는 소수부 예산을 통화 자체의 것 위로 높입니다 — 백만 단위 단가 사례 — 그리고 포커스 정밀도이자 반올림 예산입니다.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

`1234.5`를 입력하고 필드에서 벗어나십시오: `$1,234.50`이 되고 모델은 `"1234.5"`로 남습니다. 다시 포커스하면 박스는 편집 가능한 표준 텍스트를 보여 줍니다.

## 범위와 오류

`min` / `max`가 있으면 범위를 벗어난 금액에 필드 아래 현지화된 범위 메시지가 붙고 `required`는 캡션을 표시합니다. `error`는 내부 메시지를 호스트 자신의 것으로 대체합니다 — 박스가 오류 페이스를 취하고 입력이 `aria-invalid="true"`를 내보내며 캡션 줄이 `aria-describedby`로 연결됩니다.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## 크기와 비활성화

`size` prop을 통해 세 가지 높이 — `sm`, `md`(기본값), `lg` — 가 있습니다. `disabled`는 박스를 회색으로 만들고 입력을 탭 순서에서 빼냅니다. 빈 문자열은 일급 값("설정 안 됨")이며 `0`으로 강제 변환되지 않습니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 접근성

- 보이는 `label`은 `for` / `id`로 연결되어 있으며(호스트가 id를 전달하지 않으면 id가 생성됩니다) 캡션을 클릭하면 필드에 포커스가 가고 스크린 리더가 이름으로 알려 줍니다.
- `aria-invalid="true"`가 오류 상태를 따르고 렌더링된 오류 줄이 `aria-describedby`로 연결됩니다. 그 줄은 `role="alert"`도 가지므로 포커스 이후에 나타나는 메시지가 알려집니다.
- 엘리먼트는 `inputmode="decimal"`을 가진 평범한 텍스트 필드입니다 — 터치에서는 소수 키패드가 나타나고, `required`와 `disabled`는 네이티브 쏀성으로 남습니다.
- 접두사 기호는 `aria-hidden`이므로 접근 가능한 값은 통화 글리프가 아니라 숫자입니다.

## 관련 컴포넌트

- [HkTokenInput](./token-input.md) — 절대값 숫자 위에 단위 선택기가 붙은 토큰 예산입니다.
- [HkTagInput](./tag-input.md) — 값이 순서를 가진 키 배열인 태그 필드입니다.
- [HkTemplateField](./template-field.md) — `{{ token }}` 채움 템플릿을 위한 편집기입니다.
- [HkTemplateText](./template-text.md) — 채움 템플릿의 읽기 전용 렌더링입니다.
