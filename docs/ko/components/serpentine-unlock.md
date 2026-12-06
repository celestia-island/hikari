---
title: 구불구불 잠금 해제
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock 구불구불 잠금 해제

- 이것은 **캡차가 아닙니다**: 서버 측에서 검증되는 것은 없습니다. 파괴적인 동작이 우연이나 근육 기억으로 실행되지 않을 만큼의 운동 주의를 요구하도록 존재합니다.
- 삭제 창 안에서 사용하십시오([DeleteGateWindow](./delete-gate-window.md)가 이를 유일한 확인 컨트롤로 마운트합니다). 호스트가 주변 확인 동작을 직접 소유할 때만 직접 마운트하십시오.
- 결정만 필요한 확인은 [HkConfirmDialog](./confirm-dialog.md)입니다. 이 컨트롤은 비용 자체가 핵심이므로 되돌릴 수 없는 행위에 어울립니다.

## 임포트

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock`은 Vue 전용입니다: `packages/components/src`에 `serpentine_unlock.rs`도, `pub fn SerpentineUnlock`도 없으므로 이 페이지의 Rust 쪽에는 이번 배치에서 대응물이 없습니다. 문자열 prop 세 개 — `label`, `grabHint`, `trackingHint` — 가 필수이며, 나머지(`seed`, `turns`, `tone`, `disabled`, `resetKey`)는 선택적 조정 값이고, `tone`은 기본값이 `"danger"`입니다.

## 레인과 핸들

레인은 마운트마다 생성됩니다: 세 행의 폴리라인으로, 왼쪽 가장자리의 수직 중심선에서 시작해 가로·세로 다리가 엄격히 교대로 된 3–5개의 시드된 90° 회전을 만들고, 가로 마지막 다리로 오른쪽 가장자리의 중심선에서 끝납니다. `turns`는 모서리 개수 범위 `[min, max]`이며, 그려지는 개수는 그 안에서 시드로 뽑은 값을 구성 가능한 홀수로 스냅한 것이므로 짝수 요청은 **아래로** 클램프되고 기본값은 `[3, 5]`입니다.

`seed`는 레인을 재현 가능하게 만듭니다 — 운영 환경에서는 생략하고(마운트마다 새 미로가 의도된 동작입니다), 테스트와 디자인 리뷰에는 고정 숫자를 넘기십시오. `label`은 곧 일어날 일을 명명하고(“this workspace”), `grabHint`는 핸들을 잡기 전의 지시이며 `trackingHint`는 걷기가 진행 중일 때의 지시입니다.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone`은 기본값이 `"danger"`(삭제 계열의 강조)이고 중립 게이트에는 `"default"`이며, 수정자 클래스는 `hk-serpentine--danger`입니다. 레인 자체는 `aria-hidden` 아래의 평범한 SVG 폴리라인이며, 지나온 구간 오버레이는 `stroke-dashoffset`으로 그려집니다 — 시각적 진행은 장식이고, *안내되는* 진행은 힌트 줄입니다.

## 추적, 놓기, 되튐

정지한 핸들에서 24px 안을 누르면 잡습니다. 레인 다른 곳의 엉뚱한 클릭은 먼저 무시되므로, 실수로 눌러도 진행 중인 되튐을 죽일 수 없습니다. 추적하는 동안 포인터는 레인 위(최근접 점)에 투영되고 진행은 투영된 호의 비율입니다 — 레인의 호가 세로 다리 때문에 x 범위보다 길어서, 먼 가장자리에 도달하면 정확히 1이 됩니다. 추적은 설계상 관대합니다: 레인에서 30px 안이면 핸들이 따라오고, 밖이면 핸들이 있던 자리에 머물며(터치 흔들림이 걷기를 망쳐서는 안 됩니다), 실패 상태는 없습니다.

98% 이상에서 놓으면 확인됩니다. 그보다 먼저 놓으면 `cancel(progress)`를 발생시키고 핸들이 튕겨 돌아갑니다. `prefers-reduced-motion: reduce`에서는 그 스프링이 즉시 초기화로 축약됩니다. `disabled`는 게이트를 무력하게 하고 Tab 순서에서 빼며, `resetKey`는 외부 취소 뒤에 핸들을 되돌리고 확인된 상태를 지웁니다.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

재무장 버튼은 호스트 자체의 것입니다: `disabled`를 지우고 `resetKey`를 올리며, 이것이 바로 이 prop이 존재하는 외부 취소 경로입니다. 게이트는 모든 포인터·키보드 진입점에서 `disabled`를 읽으므로, 삭제가 실행되는 동안 이를 뒤집는 부모는 게이트와 경쟁하지 않고 게이트를 얼립니다.

## 키보드 경로

게이트는 포커스 가능하며 그 역할 전체가 포인터 없이 도달할 수 있습니다: 포커스를 주고, `Space`를 길게 눌러 핸들을 잡고, 화살표 키로 조향하며 — 누를 때마다 레인을 따라 스무 단계 중 하나씩 나아갑니다 — 놓고, 목표 지점에서 `Enter`를 누릅니다. `Escape`는 현재 진행률에서 취소합니다.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

위의 `tone="default"` 게이트는 중립 변형입니다 — 위험 강조 없이 같은 걷기이며, 결과를 되돌릴 수 있는 “소유권 이전”류의 행위에 맞는 형태입니다.

**Vue 전용.** 이 컴포넌트에는 Rust 쌍둥이가 없으므로 이 페이지의 모든 예제는 TSX 전용입니다. 이를 호스팅하는 삭제 창도 Rust 조합이 없으며, 의도적인 게이트가 필요한 Rust 호스트는 미러된 모달 옆에 직접 만듭니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 접근성

- 게이트 루트는 `label`로 명명된 `role="group"`이므로, 그룹은 곧 할 일(“this workspace, group”)을 안내하고 걷기를 담습니다.
- Tab 정지점(활성일 때 `tabindex="0"`, `disabled`일 때 `-1`)이며 완전한 키보드 경로를 가집니다 — `Space`로 잡고, 화살표 키로 조향하고, 목표에서 `Enter`로 확인하고, `Escape`로 취소합니다 — 따라서 제스처가 포인터 전용인 적은 없습니다.
- 힌트 줄은 `aria-live="polite"`이고 진행률을 20% 구간(0, 20, 40, 60, 80, 100)으로 보고하며 양방향으로 재계산합니다: 걷기는 스크린 리더 사용자에게 시각적 진행 바가 모두에게 주는 것과 같은 경유점을 줍니다.
- 레인 SVG와 핸들은 `aria-hidden` 장식입니다: 폴리라인에 대해 노출되는 것은 없으므로, 기하는 마운트마다 바뀌어도 스크린 리더가 무의미한 도형을 만나는 일은 없습니다.
- 걷기가 완료된 뒤 부모가 그것을 처리하는 동안 게이트는 `aria-busy`이고 힌트 줄은 성공 표식 대신 스피너를 보여 줍니다 — 게이트는 부모의 동작이 성공했는지 알지 못하며, 체크 표식은 소유하지 않은 완료를 주장하게 됩니다. **소스 결함:** 게이트 루트는 시도가 확인되었을 때만 `aria-busy="true"`를 렌더링합니다 — 걷기 전과 걷기 중의 상태는 아무것도 싣지 않으며, 그 속성은 부모가 실제로 소유하는 바쁨 단계(힌트 줄의 스피너)와 결코 짝을 이루지 않습니다. 따라서 삭제가 실행되는 동안 스크린 리더는 그룹에 바쁨 표시 없이 움직이는 힌트 텍스트만 듣습니다.
- `prefers-reduced-motion: reduce`는 되튐 스프링을 즉시 초기화로 바꿉니다. 게이트의 동작은 그대로이고 모션만 빠집니다.

## 관련 컴포넌트

- [DeleteGateWindow](./delete-gate-window.md) — 이 게이트를 `danger` 톤의 유일한 확인 컨트롤로 마운트하는 확인 창입니다.
