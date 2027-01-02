---
title: 날짜 및 시간 필드
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField`는 `HkDatePicker`와 `HkTimePicker`를 라벨이 붙은 한 행으로 묶고 로컬 벽시계 시간의 문자열 하나를 저장합니다. `modelValue`는 `YYYY-MM-DDTHH:mm`이며 아무것도 선택하지 않았거나 값을 지웠으면 `""`입니다.

이 필드는 필수 Date API를 가진 `HkDateTimePicker`를 바꾸지 않고 그 옆에 자리하며 문자열을 저장하는 호스트에 문자열 계약을 제공합니다.

- 날짜만 또는 시간만 선택하면 로컬 초안을 유지하고 값을 내보내지 않습니다.
- 날짜와 시간이 모두 갖춰진 첫 쌍에서 전체 문자열 하나를 내보내며, 이후 어느 쪽을 바꿔도 다른 쪽은 유지됩니다.
- 순수 헬퍼 `parseLocalDateTime`과 `formatLocalDateTime`은 DOM을 건드리지 않고 같은 문자열을 나누고 다시 만듭니다.

## 가져오기

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

이 컴포넌트는 Vue 전용(Rust 대응 없음)이며, 같은 패키지 진입점에서 `HDateTimeField` 별칭, 두 순수 헬퍼, `LocalDateTimeParts` 타입도 내보냅니다.

## 사용법

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

`""`를 전달하면 빈 필드를 표시하고, `clearable={false}`는 필드의 지우기 버튼을 숨기며, `disabled`는 두 절반을 모두 막습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 접근성

- 루트는 라벨이 있는 그룹입니다. `label`이 있으면 보이는 캡션이 `aria-labelledby`로 이름을 짓고, `label`이 없으면 그룹은 현지화된 `aria-label`을 사용합니다.
- 각 피커는 자기 트리거를 필드의 날짜 또는 시간 절반으로 이름 짓고, 지우기 버튼은 `hikari::dateTimeField.clear`의 현지화된 이름을 사용합니다.
- 안쪽 피커 두 개는 자체 지우기 버튼을 숨기므로 필드는 예측 가능한 하나의 지우기 동작을 노출하고 비활성 상태가 두 트리거에 모두 전달됩니다.

## 관련 컴포넌트

- [File Field](./file-field.md)는 테두리 있는 컨트롤 위에 캡션을 두는 같은 필드 패턴을 따릅니다.
- [Input](./input.md)은 로컬 날짜 시간이 아닌 값에 쓰는 일반 텍스트 필드입니다.
