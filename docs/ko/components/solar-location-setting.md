---
title: 일광 위치 설정
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting 일광 위치 설정

`HkSolarLocationSetting`은 일광 위치 카드입니다: 본문이 태양 시계가 현재 따르는 전략을 명명하고, 살아 있는 요약과 [SolarLocationEditor](./solar-location-editor.md)를 여는 아이콘 전용 Edit 버튼 하나를 갖춘 표준 카드 하나입니다. hikari의 태양 기반 테마가 사용자가 보고 바꿀 수 있는 전략을 통해 지리적 위치를 해석하므로 theme-toggle 복합체에 속합니다.

전략 래더에는 세 단이 있고 카드는 어느 단이 적용 중인지 명명합니다: **timezone**(기본값, 완전 오프라인 — 경도를 기기의 IANA 시간대에서 도출하며 요청도 권한 프롬프트도 없습니다), **ip**(고전적인 웹 연쇄: 이미 허용된 브라우저 지오로케이션 → IP 조회 → 시간대 추정), **manual**(명시적으로 고른 IANA 시간대와 반구)입니다.

### 사용 시점

- 호스트가 태양 시계를 보이게 하고 편집 가능하게 두려 할 때 설정 페이지 맨 아래에 두십시오; 카드와 편집기 모달이 상호작용 전체를 맡습니다.
- 대신 모드 띠에 항목을 얹고 싶다면 — 테마 패널이 쓰는 형태 — [ThemePanelContent](./theme-panel-content.md)에 `solarEditor`를 넘기고 이 카드는 건너뛰십시오.
- 일반 비즈니스 부품이지 폼 컨트롤이 아닙니다: Vue에서는 테마 상태를 스스로 읽으므로 모드 스위치 아래에 두는 데 배선이 필요 없습니다.

## 임포트

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Rust 컴포넌트는 값 타입과 함께 크레이트 루트에 있습니다 — `SolarLocationSetting`이 `theme`가 아니라 `layout`에 살기 때문에 theme-toggle 복합체에서 `theme::` 임포트가 필요 없는 유일한 페이지입니다. `SolarLocationSettingProps`도 프렐루드에 있으므로 위의 두 줄은 평범한 형태입니다.

호스트가 직접 명명하는 네 열거형은 `SolarLocationStrategy`(`Timezone` / `Ip` / `Manual`), `SolarHemisphere`(`North` / `South`), `SolarManualLocation`, `SolarGeo`입니다; 각 전략에는 Vue가 저장하는 유니온 문자열(`"timezone"`, `"ip"`, `"manual"`)을 반환하는 `token()`도 있으며, 이것이 카드가 쓰는 `data-strategy` 속성이기도 합니다.

## 요약 줄과 전략 아이콘

본문은 한 행입니다: 글리프, 요약 텍스트, Edit 동작입니다. 글리프는 전략을 따르며 — timezone에는 시계, IP에는 지구, manual에는 지도 핀 — 요약 텍스트가 이미 같은 말을 하므로 `aria-hidden`입니다.

요약은 일관되게 읽히도록 고정된 형태를 가집니다: `Auto · By time zone`, `Auto · IP location`, 또는 `Manual · {zone} · {hemisphere}`입니다. 그 줄에 구체적인 시간대를 고정하는 것은 manual 단뿐이며, timezone 단의 기기 시간대는 편집기의 감지된 값 표시에 있으므로 카드가 이를 반복하지 않습니다.

`title`은 카드 헤더를 오버라이드합니다; **빈 문자열**은 헤더를 완전히 숨기며, 카드 위에 자체 섹션 레이블을 두는 호스트를 위한 것입니다.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## Edit 어포던스와 자동 모드 게이트

Edit은 연필 글리프를 담은 크기 28의 표준 고스트 아이콘 버튼이며 텍스트 필이 아닙니다. 자동 모드에서 게이트됩니다: 태양 시계는 모드가 `system`일 때만 테마를 구동하므로, 수동 밝은 모드나 어두운 모드에서는 버튼이 비활성화되고 회색으로 표시됩니다.

게이트는 의도적으로 두 번 설명됩니다. 래퍼가 네이티브 `title`을 소유하며, 비활성화된 버튼은 포인터 이벤트를 받지 못해 툴팁이 결코 나타나지 않기 때문입니다. 그리고 같은 문장(“Switch to Auto mode to change the daylight location”)이 버튼이 `aria-describedby`로 참조하는 시각적으로 숨겨진 span에 실리는데, 네이티브로 비활성화된 컨트롤은 포커스할 수 없어 키보드 사용자는 그렇지 않으면 이유를 결코 알 수 없기 때문입니다.

`[D]` Vue는 `useTheme().currentMode`에서 게이트를 스스로 도출하므로 카드에 배선이 필요 없습니다. Rust 미러에는 테마 엔진이 없어 `editor_disabled`를 prop으로 받습니다; `current_mode != System`을 넣어 주는 호스트가 Vue 동작을 정확히 재현합니다.

`[D]` 이유 span의 id는 Rust 쪽에서 고정되어 있고(`hk-solar-edit-reason`), Vue는 카드 두 개가 있는 페이지에서 충돌하지 않도록 인스턴스별 카운터 id를 할당합니다. 여러 카드를 마운트하는 Rust 호스트는 자체 id 범위를 정해야 합니다.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## 여는 편집기와 엔진 경계

Edit을 누르면 [SolarLocationEditor](./solar-location-editor.md)가 작은 모달로 열립니다. 열 때마다 엔진에서 임시 값을 다시 시드하므로, 둘 다 마운트해 둔 호스트는 방문할 때마다 새 임시 값을 얻습니다. 적용 시 편집기는 엔진의 setter를 호출하고, 테마 시계를 새로 고치고, 닫은 뒤 `applied`를 발생시킵니다 — 이 카드가 그것을 다시 발생시킵니다. 단독 편집기에는 자동 모드 게이트가 없습니다: *어포던스*를 게이트하는 것은 호스트의 판단이고, 이 카드가 게이트하는 호스트입니다.

`[D]` 엔진은 전혀 미러되지 않습니다. Rust 카드는 전략, 저장된 수동 위치, 시스템 표준 시간대 id를 prop으로 받고, 편집기의 감지된 값 표시는 `detected` prop으로 완성된 채 들어오며, IP 조회와 그 재시도는 호스트가 소유합니다. 그 결과 하나는 이름을 붙일 만합니다: 크레이트는 `detected`가 `Some`이면 **어떤** 임시 전략에 대해서도 표시 블록을 렌더링하는데, 수동일 때 Vue는 항상 그것을 숨깁니다. Vue를 미러링하는 호스트는 수동 임시 값에 `None`을 넘겨야 합니다.

`[D]` 적용 시 Vue는 `refreshThemeClock()`도 호출합니다. Rust 쪽에서는 그런 호출이 없습니다; 호스트가 `on_apply`를 통해 임시 전략을 적용하고 자체 시계를 새로 고칩니다.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**속성** — `SolarLocationSetting`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## 접근성

- Edit 컨트롤은 접근 가능한 이름 “Edit”을 가진 실제 `<button>`입니다; 비활성 상태는 네이티브(`disabled`)이므로 Tab 순서에서도 빠집니다 — 바로 그래서 설명이 다른 곳에 반드시 존재해야 합니다.
- 그 설명은 두 채널로 제공됩니다: 포인터 사용자를 위한 래퍼 span의 `title`, 그리고 키보드와 보조 기술 사용자를 위한, `aria-describedby`로 참조되는 시각적으로 숨겨진 텍스트 노드입니다. 두 번째 채널이 중요한 쪽이며, 카드를 다시 스타일링하는 호스트는 참조되는 노드를 DOM에 유지해야 합니다.
- 요약 글리프는 `aria-hidden`이므로, 행은 전략 단어를 한 번만 안내하며 이름 없는 이미지로도 안내하지 않습니다.
- 카드 헤더는 표시될 때 실제 카드 제목(카드 헤더 안의 `h3`)입니다; `title=""`이면 제목이 아예 없어 주변 섹션 자체 레이블이 유일한 제목이 되며, 이것이 그 prop의 의도된 사용입니다.
- 여는 모달은 Cancel / Apply 푸터를 가진 이름 있는 대화 상자입니다; 그 자체의 접근성 사실(분할 전략 띠, 복사 가능한 감지 배지, 조회 상태 영역)은 [SolarLocationEditor](./solar-location-editor.md)에 속합니다. 그 페이지는 Vue 전용 쪽을 문서화합니다; 이 카드의 Rust 미러는 포커스 동작이 프레임의 것이고 트랩이 없는 미러된 모달을 내장합니다.

## 관련 컴포넌트

- [SolarLocationEditor](./solar-location-editor.md) — 이 카드가 여는 전략 모달이며, 호스트가 자체 진입점을 소유할 때 직접 마운트할 표면입니다.
