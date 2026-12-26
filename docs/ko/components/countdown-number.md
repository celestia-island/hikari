---
title: 카운트다운 수치
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber 카운트다운 수치

`HkCountdownNumber`는 이미 형식이 갖춰진 숫자 문자열 — `147`, `1.2k`, `9.8s`, `15`, `12,345` — 을 플립 셀의 행으로 렌더링합니다. 각 숫자는 자체 `1ch` 오도미터 셀이 되고, 그 밖의 문자(`k`, `.`, `s`, `,`, `:`, `%`, 공백)는 정적 텍스트로 남습니다. 숫자 value는 그대로 문자열화되며 컴포넌트가 자체적으로 서식을 만들지 않습니다.

- 값이 바뀌면 문자가 바뀐 숫자 셀만 플립합니다. [HkCountdownDigit](./countdown-digit.md)이 쓰는 것과 같은 `hk-flip-out` / `hk-flip-in` 키프레임입니다(옛 숫자는 위로 빠지고 새 숫자는 아래에서 들어오며 300 ms). 다시 플립할 때마다 셀 키를 새로 만들어 키프레임이 0%부터 다시 시작합니다.
- 문자열 길이가 바뀌면 행 전체를 다시 만듭니다 — 길이가 다를 때 자리를 억지로 맞추지 않으므로 `99`에서 `100`은 옛 숫자가 어긋난 재사용이 아니라 새 행입니다.
- 굵기와 크기는 주변 텍스트를 상속합니다. 굵기 강제도 고정 em 크기도 없습니다. 숫자 셀은 등폭 숫자, `1ch` 셀, `1em` 줄 높이, 넘침 잘림을 사용합니다.
- `[D]` Vue 전용: 이 컴포넌트의 Rust 미러는 없습니다.

## 임포트

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## 정적 단계

첫 렌더링은 숫자마다 셀 하나, 구분자마다 정적 span 하나이며 아무것도 플립하지 않습니다. 아래 예제는 800 ms마다 한 번씩 줄어드는 형식화된 십진수 값이며, 바뀐 숫자만 굴러갑니다.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## 롤링의 한 프레임

플립 프레임은 바뀐 숫자 셀 안의 한 쌍입니다. 나가는 숫자(`hk-flip-out`, 위로 빠져나감)와 들어오는 숫자(`hk-flip-in`, `1ch` 창 안에 절대 배치되어 아래에서 들어옴)입니다. 바뀌지 않은 숫자 셀은 DOM 노드를 유지하며 애니메이션하지 않습니다. 같은 값은 아무 동작도 하지 않습니다. 문자열 길이가 바뀌면 대신 모든 셀이 정지 상태로 다시 만들어집니다.

아래 예제는 작업 로그 통계 스트립이 담는 길이가 같은 형식화된 시간들을 차례로 보여 줍니다. 그래서 변한 숫자만 플립하고 구분자와 끝 단위는 그대로입니다. 문자열 길이가 바뀌면 대신 행 전체가 다시 만들어집니다.

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## 접근성

- 루트는 `role="img"`를 가진 `span`이며 접근 가능한 이름을 가집니다. `label`이 있으면 그것을, 없으면 현재 값 자체의 문자열(`12,345`)을 씁니다.
- 모든 숫자 셀은 `aria-hidden="true"`입니다. 플립 중 같은 셀에 옛 숫자와 새 숫자가 동시에 들어가므로 보조 기술은 두 숫자가 아니라 루트의 이름 하나만 읽어야 합니다.
- 원래 형식화된 문자열만으로 맥락이 부족하면 `label`을 넘기세요 — `147` 대신 `147 rows processed` — 화면 낭독기가 읽는 것은 이 라벨뿐입니다.
- 200 ms에서 1 s마다 바뀌는 읽기값은 라이브 리전으로 감싸지 마세요. 마일스톤이나 주변 문장을 알리고 굴러가는 숫자는 조용한 시각 피드백으로 남기세요.
- 플립은 애니메이션일 뿐입니다. 애니메이션이 꺼져 있을 때(`prefers-reduced-motion` 또는 `html[data-css-animations="0"]`), 셀별 cronBus 폴백이 값 변경 350 ms 후 새 숫자로 정착하므로 옛 숫자가 남지 않습니다.

## 관련 컴포넌트

- [HkCountdownDigit](./countdown-digit.md) — 끝에 단위가 붙는 단일 카운트다운 셀.
- [HkRollingNumber](./rolling-number.md) — 100 ms 슬라이드 롤을 쓰는 문자 단위 읽기값.
- [HkStatusPill](./status-pill.md) — 실시간 서비스 상태가 숫자보다 중요한 자리의 간결한 읽기값.
