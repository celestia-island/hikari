---
title: 긴급 스누즈 트레이
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray 긴급 스누즈 트레이

`HkEmergencySnoozeTray`는 스누즈된 긴급 경보가 가는 곳입니다: "잠시 숨기기"가 경보를 사라지게 해서는 안 되므로, 밴드는 크롬 바의 끝 모서리 — 데스크톱 타이틀바와 브라우저 헤더가 공유하는 띠 — 에 있는 상시 칩으로 최소화됩니다. 호스트는 창 컨트롤 옆에 트레이를 마운트합니다.

이것은 상류 멤버들 위의 **순수한 조합**입니다: 칩은 `HkPersistentToast`(심각도 톤 아이콘, 레이블, 호버/고정 상세 카드)이고 행은 `HkPersistentToastGroup`(처음 N개는 보이고 나머지는 `+N` 카운터로 접힘)입니다. 여기에 별도의 칩 마크업은 없습니다.

- [EmergencyAlert](./emergency-alert.md)를 마운트한다면 언제든 사용하십시오: 둘은 하나의 흐름을 이루는 두 절반입니다 — 상시 조건에는 밴드, 사용자가 숨긴 것에는 트레이입니다.
- 스누즈된 경보가 없으면 트레이는 **아무것도 렌더링하지 않으므로**, 보여 줄 것이 없을 때 크롬 행에 아무 비용도 들지 않습니다.
- 이 컴포넌트는 **Vue 전용**입니다 — Rust 크레이트에는 트레이도 긴급 컨텍스트도 없습니다.

## 임포트

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray`에는 폭에 관한 prop이 둘 있습니다:

- `iconOnly`(기본값 `false`)는 모든 칩을 톤 아이콘으로 접습니다. 언제 그럴지는 호스트가 정합니다 — `useBreakpoint().isMobile`이 예상되는 구동 조건입니다 — 브레이크포인트는 크롬 바의 맥락이지 트레이 자체의 관심사가 아니기 때문입니다.
- `maxVisible`(기본값 `0`, "트레이가 결정하게 한다"는 뜻)은 `+N` 카운터가 나서기 전에 보여 줄 칩 수입니다. `0`은 **`iconOnly`이면 1**, 그렇지 않으면 **3**으로 확정되며, 이는 모바일의 단일 아이콘 + 개수 형태와 정확히 같습니다.

공유 긴급 경보 컨텍스트(`useEmergencyAlert`)를 읽으므로 무엇을 보여 줄지 알기 위해 prop이 필요하지 않습니다.

## 칩: 톤, 레이블, 상세 카드

스누즈된 각 경보는 심각도를 따르는 톤의 칩 하나가 됩니다 — `danger` 경보는 error 톤으로, `warning` 경보는 warning 톤으로 렌더링됩니다 — 그리고 레이블은 경보의 제목입니다. 칩은 줄바꿈이 아니라 말줄임 처리되므로 상세 카드가 존재합니다: 칩에 호버하거나 포커스하면 원래 토스트 텍스트(톤 아이콘, 제목, 설명)를 보여 주는 고정 카드가 열립니다.

그 카드가 트레이가 들려주는 이야기의 전부입니다. 트레이 자체의 "Show again" 버튼은 **폐기**되었습니다 — 스누즈된 경보 복원은 이제 저널의 표면인 [NotificationBell](./notification-bell.md) 패널에 있습니다. 따라서 경보를 숨긴 사용자는 이를 두 곳에서 찾게 되고, 되살릴 수 있는 곳은 벨뿐입니다.

칩에는 문구도 닫기 동작도 없습니다: 이들은 알림 행이지 컨트롤 표면이 아닙니다.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

예제는 첫 렌더링에 트레이가 칩을 갖도록 모듈 범위에서 경보를 올리고 스누즈합니다. 실제 페이지에서는 두 호출 모두 import가 아니라 조건 자신의 수명 주기에 속합니다.

## 좁은 바와 접기

`iconOnly`이면 각 칩은 레이블을 버리고 톤 글리프만 남습니다 — 여전히 실제 버튼이고, 상세 슬롯을 통해 여전히 온전히 상호작용하며, 레이블 텍스트에서 가져온 `aria-label`로 알려집니다. 트레이는 보조 기술에게서 레이블을 빼앗지 않고 픽셀에서만 뺍니다.

그룹은 앞의 `maxVisible`개 칩을 보여 주고 나머지에 대해 `+N` 카운터를 렌더링합니다. 그 카운터는 상호작용 요소가 아닌 평범한 span이므로, 아주 긴 스누즈 경보 대기열은 트레이에서 펼칠 수 없습니다 — 전체 목록은 벨 패널입니다.

트레이는 `inline-flex`에 `min-width: 0`이므로, 플렉스 크롬 행이 넓어지도록 강요하지 않고 그 안에 놓일 수 있습니다; 그룹은 칩을 둘째 줄로 줄바꿈하지 않고 넘치는 부분을 접습니다.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

세 행은 같은 스누즈 경보 네 개를 세 가지 정책으로 보여 줍니다: 기본(칩 세 개와 카운터), 명시적 `maxVisible={2}`, 모바일 형태(아이콘 칩 하나와 카운터)입니다.

## 위치, 그리고 하지 않는 일

트레이는 크롬 바의 끝 모서리, 창 컨트롤 옆에 속하며 한 번만 마운트됩니다 — [EmergencyAlert](./emergency-alert.md)와 [NotificationBell](./notification-bell.md)과 같은 셸당 한 번 규칙입니다. 자체 스타일시트는 의도적으로 작습니다: 트레이의 인라인 행과 상세 카드의 내용 블록만 정의하고 그 밖에는 아무것도 정의하지 않습니다. 칩의 잉크는 상류 톤 클래스에서 옵니다.

타이머도, 폴링도, 자체 상태도 없습니다: 트레이는 경보 컨텍스트가 바뀌면 다시 렌더링되고, 스누즈가 풀린 경보(스누즈 해제, 해제, 활성으로 재발생)는 그저 행에서 사라집니다.

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## 접근성

- 각 칩은 `iconOnly` 모드에서도 경보 제목에서 온 접근 가능한 이름을 가진 실제 `<button>`입니다 — 레이블은 픽셀에서 `aria-label`로 옮겨 갈 뿐 버려지지 않습니다. 톤은 칩의 톤 클래스와 아이콘으로 표현되고 이름으로는 표현되지 않으므로, warning 칩과 danger 칩은 같은 종류의 이름으로 낭독됩니다.
- 상세 카드는 호버할 때 **그리고 포커스할 때** 열리므로, 잘린 경보 제목의 전체 텍스트에도 포인터 없이 도달할 수 있습니다. 칩에 포커스를 유지하는 것 외에 키보드로 카드를 열어 둘 방법은 없고, 상세 기능이 있다는 것을 알려 주는 것도 없습니다.
- `+N` 카운터는 역할도 팝업도 없는 평문입니다: 스크린 리더 사용자는 개수를 듣지만 트레이에서 접힌 칩에 도달할 수 없습니다. 복원 액션이 있는 전체 목록은 벨 패널에 있습니다.
- 스누즈된 것이 없으면 트레이는 아무것도 렌더링하지 않으므로, 크롬 행에 빈 자리도, 포커스 가능한 죽은 구역도 없습니다.
- 트레이는 라이브 영역이 아닙니다: 트레이가 화면에 있을 때 경보를 스누즈하면 조용히 칩 하나가 추가됩니다. 그 조건을 알린 것은 경보 자신의 assertive 밴드였고, 트레이는 그것을 계속 보이게 할 뿐입니다.
- 칩은 DOM 순서대로 크롬 끝 모서리에 놓이므로 읽기 순서는 심각도 순서가 아니라 경보 순서입니다: 트레이는 톤으로 정렬하지 않습니다.

## 관련 컴포넌트

- [EmergencyAlert](./emergency-alert.md) — "Hide for now"가 경보를 이곳으로 보내는 밴드입니다.
- [NotificationBell](./notification-bell.md) — 스누즈된 사건을 "Show again" 액션과 함께 나열하는 패널입니다.
- [BlockingToast](./blocking-toast.md) — 닫기 처리가 유실되지 않고 저널에 기록되는 또 다른 멤버입니다.
