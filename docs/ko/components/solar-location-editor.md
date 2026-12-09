---
title: 일광 위치 편집기
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor 일광 위치 편집기

`HkSolarLocationEditor`는 일광 위치 전략 모달로, [SolarLocationSetting](./solar-location-setting.md)의 본문에서 추출되어 모든 호스트가 자체 어포던스에서 열 수 있습니다. theme-toggle 복합체에 속하며, 패널의 자동 옵션과 설정 카드 모두 이곳에서 끝납니다.

모달은 전략 — 시계 / 지구 / 지도 핀의 분할 띠 — 을 임시로 정하고, 띠 아래 한 줄로 그 전략의 원칙을 밝히며, 수동이 아닌 두 단에 대해서는 이어서 감지된 값 표시를 보여 줍니다. OK는 임시 값을 적용하고, 테마 시계를 새로 고치고, 닫은 뒤 `applied`를 발생시킵니다.

두 쪽 모두 출하됩니다: Rust 크레이트의 `SolarLocationEditor`는 [SolarLocationSetting](./solar-location-setting.md) 미러 옆의 독립 진입점이고, 둘은 **하나의** 편집기 본문을 감쌉니다 — 카드는 그것을 자기 모달에 접어 넣고, 진입점은 같은 `sm` 모달을 스스로 마운트합니다. Rust 쪽은 여기의 모든 미러처럼 제어됩니다: 임시 값(전략, 시간대, 반구), 감지된 값 표시, 해석 좌표는 prop으로 도착하고, Vue의 두 emit 시점은 `on_close`(`update:modelValue(false)`)와 `on_apply`(`applied`, 초안으로 정한 전략을 실음)로 나갑니다. 표시는 도출되는 것이 아니라 호스트가 공급하며, IP 조회와 zone→band 매핑은 이 크레이트가 지니지 않는 엔진의 관심사입니다.

### 사용 시점

- 패널의 자동 옵션([ThemePanelContent](./theme-panel-content.md)의 `solarEditor`)이나 카드의 Edit 버튼([SolarLocationSetting](./solar-location-setting.md))에서 여십시오. 어느 진입점도 맞지 않을 때는 직접 마운트하십시오.
- 카드와 달리 편집기에는 **자동 모드 게이트가 없습니다** — 어포던스를 회색으로 둘지 숨길지는 호스트의 판단입니다. 이 컴포넌트가 바로 편집 표면 자체이기 때문입니다.

## 임포트

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```

보이는 내보내기 이름은 `HkSolarLocationEditor`이며, 배럴은 `HSolarLocationEditor`로도 표기합니다. `modelValue`가 열림 상태를 구동하고, `update:modelValue`는 어느 경로에서든 닫힘을 보고하며, `applied`는 커밋된 전략을 싣습니다.

## 전략 띠와 원칙 줄

띠는 블록 모드의 분할 `HkTabs`이며 세 옵션이 있습니다: timezone(시계 글리프), ip(지구 글리프), manual(지도 핀 글리프)입니다. 하나를 고르면 **임시 값**만 바뀌고 OK 전에는 아무것도 적용되지 않습니다. 띠 아래의 원칙 줄은 임시 값과 함께 바뀌므로, 모달은 현재 전략이 이미 무엇을 하는지가 아니라 선택한 전략이 무엇을 할지를 항상 말합니다.

모달 전체는 “태양 시계 위치”이라는 제목의 `sm` 너비 창이며 Cancel / Apply 푸터를 가집니다. Cancel은 적용하지 않고 닫으며 임시 값을 버립니다; 다음에 열면 다시 시드합니다.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

## 감지된 값 표시

**timezone** 단의 표시는 기기 표준 시간대 id와, 그 시간대의 정시 표준 오프셋이 24개 휠 구역 중 하나일 때 번역된 대역 이름과 예시 도시를 보여 줍니다. 휠 밖의 시간대 — `Asia/Kolkata` 같은 30분 시간대나 +13의 `Pacific/Apia` 같은 정시 시간대 — 는 가장 가까운 대역으로 레이블을 붙이지 않고 정확한 UTC 오프셋(`UTC+05:30`, `UTC`)으로 폴백합니다. 그 폴백은 잘라 낸 것이 아니라 의도적인 정확성 선택입니다.

**ip** 단에서는 모달이 탭 진입 시 엔진에 조회하고, 조회가 실제로 반환한 필드만 보고합니다: IP, source, 자율 시스템, 조직, 지역 체인, IP의 시간대입니다. source 줄은 **등록된 조회 소스 중 어느 것이 응답했는지**를 밝힙니다 — 스캔이 찍는 레지스트리 항목 id이며, 응답 본문의 업체 문자열이 아닙니다 — 스캔이 응답한 항목의 id를 찍으므로 스캔이 만들어 내는 모든 표시에 이 줄이 따라붙습니다. 이 줄이 없는 경우는 조회 소스를 하나도 **등록하지 않은** 호스트뿐이며, 그때는 조회가 미설정 상태로 곧장 빠져 표시를 만들지 않습니다. **첫** 조회가 실패하면 실패 줄을 보여 주고, **새로 고침**이 실패하면 마지막으로 알던 값을 유지하고 그렇다고 밝힙니다 — 값을 반박하지는 않습니다. 조회가 진행 중인 동안 행에는 간결한 스피너가 보이고 대기 문장은 시각적으로 숨겨진 노드에 타므로, 영역은 텍스트가 깜빡이지 않으면서도 무슨 일이 일어나는지 계속 안내합니다.

모든 값은 복사 배지입니다: 클릭하면 복사되고, 호버하면 그렇게 말합니다. 기술적 id(시간대 id, IP, ASN)는 모노 서체를 쓰고, 긴 산문 값(도시 목록, 지역 체인)은 필이 아니라 부드럽게 줄바꿈되는 칩으로 렌더링합니다.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```

## Rust 진입점

Rust 미러는 prop으로 같은 표면을 마운트합니다: `open`이 Vue의 `modelValue`이고, `draft_strategy` / `draft_time_zone` / `draft_hemisphere`가 시드 ref이며, `detected` / `resolved_geo`가 표시를 싣습니다. Cancel과 모달의 ✕는 `on_close`를 발생시키고, Apply는 먼저 `on_close`를 발생시킨 뒤 초안으로 정한 전략과 함께 `on_apply`를 발생시킵니다 — Vue 자신의 순서(`update:modelValue(false)` 다음에 `applied`)와 같습니다.

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## 수동 창: 지구와 반구

manual 단은 표시를 IANA 지구 선택기로 교체합니다 — 회전하는 테두리 없는 세계 지판 구체 위의 24개 동일 시간 구역 쐐기와 항상 켜진 상단 중앙 표시 — 에 더해 명시적인 반구 분할 그룹을 둡니다. 지구는 지연 로딩됩니다: Three.js 지구와 그 보드는 호스트가 실제로 수동 창을 열 때만 번들 그래프에 들어옵니다.

**반구는 결코 시간대에서 추론하지 않습니다.** 시간대를 고르면 시간대만 바뀌고, 반구는 사용자의 명시적 선택으로 남으며 기본값은 북반구 값입니다. 페어 아래에는 엔진이 태양 시계에 공급하는 것과 같은 해석기가 계산한 해석 좌표 줄이 있어서, 사용자가 여기서 읽는 위도와 경도가 곧 테마를 구동하는 숫자입니다.

적용은 고정된 순서로 엔진을 호출합니다: 수동 위치는 manual 단에서만 저장되고, 그다음 전략이 설정되고, 그다음 `refreshThemeClock()`이 다시 해석하며, 그다음 모달이 닫히고 `applied`가 발생합니다. setter는 엔진의 메모를 버리지만 스스로 다시 해석하지는 않으며, 그래서 명시적 새로 고침이 호스트의 일이 아니라 컴포넌트의 일부입니다.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**속성** — `SolarLocationEditor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->

## 접근성

- 모달은 이름 있는 대화 상자(“태양 시계 위치”)이며, 그 안의 전략 띠는 `ariaLabel`에 같은 제목을 실어므로 라디오 그룹이 이름 붙은 팝오버 안의 이름 없는 그룹이 되는 일은 없습니다.
- 띠는 `aria-checked`와 이동하는 tabindex를 가진 `radio` 버튼의 `radiogroup`이므로, 세 전략은 화살표 키로 닿는 하나의 Tab 정지점입니다 — 라이브러리의 다른 모든 분할 띠와 같은 계약입니다.
- 조회의 진행 중 행은 `aria-live="polite"`가 붙은 `role="status"`입니다: 스피너는 장식이고 이를 설명하는 문장은 없는 것이 아니라 시각적으로 숨겨져 있으므로, 스크린 리더 사용자는 조회가 실행 중이라는 안내를 받은 뒤 그 결과를 안내받습니다.
- 실패 줄은 실제 “Retry” 버튼 옆의 보이는 텍스트이므로, 상태 영역을 읽지 않고도 복구 경로에 닿을 수 있습니다.
- 복사 배지는 자체 호버 문구로 복사 의도를 안내하며 실제 버튼입니다; 모노와 줄바꿈 변형은 서체만 바꿀 뿐 의미는 바꾸지 않습니다.
- 반구 그룹은 레이블이 붙은 분할 띠(“Hemisphere”)이고, 해석 좌표 줄은 평범한 산문입니다 — 컨트롤이 아니라 표시이며 role을 갖지 않습니다.
- 지구 선택기는 상호작용하는 3D 표면입니다. 수동 창 안의 포인터 도구이며, 그것이 쓰는 시간대는 국제화된 시간대 목록이 썼을 같은 값이므로, 키보드 전용 경로가 필요한 호스트는 지구에 의존하지 말고 자체 목록을 제공해야 합니다.

## 관련 컴포넌트

- [SolarLocationSetting](./solar-location-setting.md) — Edit 버튼으로 이 모달을 여는 설정 카드이며, 테마 패널을 렌더링하지 않는 호스트에게는 유일한 진입로입니다.
