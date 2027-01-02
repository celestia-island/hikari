---
title: 상태 바
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar 상태 바

`HkStatusBar`는 바닥 밴드의 상태 필입니다. 신호등 점, 제공되는 패널 버전, 선택적으로 엔진 버전을 보여 주며, 요청 시 링크 상태와 지연 시간을 나열하는 상세 카드를 열며, 밀리초 바로 아래 줄에 프로토콜 tier·네트워크 리전·AS 번호를 적습니다. 재시도 진행 상황과 호스트가 추가한 여분 행도 함께 나열합니다. 콘솔 운영자가 보고 있는 대상이 뒤에 있는 대상과 아직 대화하고 있는지 알려 주는 바입니다.

- [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md)의 `footer` 슬롯으로, 즉 프레임 아래쪽에 예약된 고정 밴드로 사용하거나, 호스트가 이미 소유한 밴드 안에 맨 필로(`standalone={false}`) 넣어 사용하십시오.
- `compact`는 휴대폰과 좁은 바닥 영역을 위해 점만 남기고 접습니다. 그러면 상태는 접근 가능한 이름으로 옮겨지고 상세 행들은 카드 안으로 들어갑니다.
- 버전 행 없이 *링크* 상태만 말하는 필은 `StatusPill`이고, 키/값 쌍의 단일 행은 `StatusRow`입니다.

## 임포트

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar`는 Vue 배럴에 자기 이름과 `HStatusBar` 두 이름으로 있습니다. 이 바는 페이지의 데이터 신선도 판정과 상태 메시지 저장소를 직접 읽으므로, 대부분의 호스트는 버전과 연결 상태 외에는 아무것도 넘기지 않습니다. Rust 쪽의 `StatusBar`는 props가 프렐류드에 있는 **크레이트 루트** 컴포넌트입니다. `StatusBarConnection`(여섯 상태)와 여분 상세의 형태도 크레이트 루트에 있습니다.

## 필, 버전, 연결 상태

`version`은 패널 자체의 버전 행이며 기본값은 `0.1.0`입니다. `engine_version`은 레이블이 붙은 두 번째 셀을 추가하며 없으면 숨겨지고, `panel_build_hash`와 `engine_build_hash`는 패밀리의 집합 기반 규칙으로 각자의 행에 병합됩니다. 버전 행의 모든 공백 토큰과 그다음 스탬프가 키가 되고 중복은 버려지므로, 어떤 입력 조합도 같은 식별자를 두 번 출력할 수 없으면서 *다른* 커밋은 항상 보이게 됩니다(그 드리프트가 바로 볼 가치가 있는 오래된 임베드 신호입니다).

`connection_status`는 `connected`, `degraded`, `reconnecting`, `connecting`, `disconnected`(기본값), `idle` 중 하나이며 점이 칠하는 색을 결정합니다. 건강한 링크는 녹색, 저하된 링크는 **노란색**, 재연결 중이거나 연결 중인 링크는 황색, 끊긴 링크는 빨강, `idle`은 중립 회색입니다. `idle`은 셸은 살아 있지만 세션이 없는 안정 상태의 등으로, 로그인 페이지가 지니는 빛입니다.

`degraded`는 "링크는 여전히 동작하지만 상태가 나쁘다"를 뜻하는 일급 상태입니다. 대체 레인이 경쟁에서 이겼거나 왕복이 느린 경우입니다. 빨강은 "어떤 레인도 전혀 동작하지 않음"을 위해 남겨 둡니다. 예전에는 느리지만 동작하는 링크도 빨갛게 칠해져서, 운영자가 고칠 수 없는 고장처럼 읽혔습니다.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

첫 번째 카드는 건전한 형태로, 버전 셀 두 개와 녹색 점입니다. 두 번째는 재연결 중이며, 카드가 시도 한도와 돌아가는 카운트다운이 있는 재시도 행을 보여 주는 상태입니다. 미러는 같은 필드를 스네이크 케이스로 표기하고 병합된 값을 직접 받는데, 그곳에서는 `connectionInfo`가 평탄화되어 있기 때문입니다.

## 저하 표시등

저하된 링크는 감추지 않고 드러냅니다. 필은 **노란색**으로 바뀌고, 상태 단어는 "연결 저하"로 읽히며, 상세 카드는 그 단어 아래에 설명 행을 더하지 않습니다(기울임꼴 힌트 행은 2026-12-29에 폐지됨: 제목 단어 자체가 판정을 전달합니다). 이 표시등은 누르면 의도적으로 **재시도하지 않습니다**(재시도할 것이 없습니다. 레인은 이미 응답했습니다). 재시도 사다리도 "클릭하여 재시도" 행도 자라지 않고, 복구 깜박임은 여전히 녹색 표시등만의 몫입니다. 저하에서 건강으로 돌아오는 것은 실제 복구이므로 깜박이고, 컴포넌트 생애의 첫 연결은 여전히 조용합니다.

판정은 탐침의 것이고, 두 런타임 모두 같은 방식으로 그것을 접습니다. Vue는 탐침의 상태가 `degraded`일 때, 연결된 탐침이 `degraded: true`(대체 레인이 경쟁에서 이겼음)를 표시할 때, 또는 유도된 품질이 `poor`일 때 저하를 그립니다. `useConnectionInfo`는 `HkConnectionInfo.state`에 대해 같은 접기를 수행합니다. 미러는 같은 세 상태(`StatusBarConnection::Degraded`, `ConnectionStateInput::Degraded`, `ConnectionInfoState::Degraded`)와 같은 두 탐침 판정을 props로 지닙니다(`degraded: bool`, `quality: Option<String>`). 밀리초 왕복만 아는 호스트는 그것을 분류할 필요가 없습니다. 공유 지연 사다리가 분류합니다 — `<= 120ms` 우수, `<= 350ms` 양호, `<= 900ms` 보통, 그보다 느리면 나쁨 — 그리고 그것은 지연 칩의 잉크가 타는 것과 같은 사다리입니다.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

위 카드는 노란색의 형태입니다. 필 하나, 640ms 왕복 한 번, 어디에도 재시도는 없습니다.

## 상세 카드: 상태, 지연 요약과 재시도

카드는 호스트가 요청할 때만 열립니다. `popup_open`은 미러에서 제어되고 Vue에서는 내부에서 소유되며, 필을 누르는 것은 양쪽에서 같은 "열기를 요청하고 모드가 허용하면 재시도까지" 의미입니다. 카드 안에서 제목은 언제나 확정된 상태이고("가져오는 중" 플레이스홀더가 아닙니다), 버전 행이 먼저 보이며, 프로브에 의존하는 요소(재시도, 지연 아래의 전송 행, 여분 상세)는 그 사실이 생긴 뒤에야 함께 나타납니다.

`transport_tier`는 이제 독립된 행이 아니라 지연 배지 아래 요약 행의 프로토콜 레이블입니다. 센티널 값 `none`(및 `unknown`)은 전송 행 전체를 숨기며, 데스크톱 셸이 "연결됨"이 로컬 면이 살아 있고 설명할 전송 계층이 없다는 뜻일 때 넘기는 값입니다. `region`, `asn`, `is_localhost`는 그 두 번째 행에 `region · AS<n> · Local` 형태로 사실을 유지합니다. 리전은 호출자의 ASN 기반 분석 그대로이며, 이번 변경은 표시 위치만 옮기고 판정이나 데이터 출처를 바꾸지 않습니다. `attempt_number` / `max_retries` / `countdown`이 재시도 행을 채웁니다. `extra_details`는 버전 행 뒤에 호스트 행(게이트웨이 엔드포인트, 레지스트리)을 덧붙입니다.

메타데이터 열은 `min(200px, 45vw)`로 제한되어 오른쪽 정렬됩니다. 프로토콜 레이블은 폭을 유지하고 네트워크 셀이 말줄임표로 잘리며, 전체 문장은 `title`로 읽을 수 있습니다. 연결 중에는 레이블이 `Probing...`로 표시되고 경고 색을 띱니다. `none`/`unknown` 센티널에서는 전송 행 전체가 전과 같이 숨겨지고, 지연 배지가 있으면 혼자 남습니다.

지연 칩의 잉크도 저하 판정이 쓰는 같은 사다리를 탑니다. `<= 120ms`와 `<= 350ms`는 건강으로 읽히고, `<= 900ms`는 경고 색조를 띠며, 그보다 느린 왕복만 빨강이 됩니다. 느린 업링크 위의 100ms 패널은 고장이 아닙니다.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

위의 카드는 "사실이 도착하는 중"인 형태입니다. 지연 시간과 그 아래의 프로토콜 요약, 카운트다운이 붙은 재시도 예산, 그리고 호스트가 제공한 행 하나입니다. 연결 행은 항상 제목이고, 나머지는 모두 그 사실이 생기는 대로 나타납니다.

## 독립 밴드, 압축과 델타

`standalone`(기본값 `true`)은 필을 셸 자체의 `footer.s-status-bar` 밴드로 감쌉니다. 이 밴드는 뷰포트 아래쪽에 툴바 z-index로 고정되며, 셸의 `footer` 슬롯이 원하는 형태입니다. `standalone={false}`는 필만 반환하므로, 자체 바닥 영역을 가진 호스트가 자기 바에 앉힐 수 있습니다.

`compact`는 필을 점으로 접습니다. 인라인 상태 텍스트가 없어지고(변함없는 방침이며, 상태는 대신 접근 가능한 이름으로 옮겨집니다) 버전 행들이 카드로 이동합니다. `inline_versions`는 compact 상태에서도 버전 행을 다시 보여 주며, 가운데 전환기와 밴드를 공유하는 넓은 바닥 영역을 위한 것입니다. 시트는 1024px 아래에서 전환기의 폭이 이기는 지점부터 다시 이들을 접습니다.

**[D]** 미러의 델타는 미러 자체 헤더가 밝히는 대로 다음과 같습니다. `connectionInfo`가 호스트가 병합하는 props로 평탄화됩니다. **호버 열기/닫기 타이머도 터치 엔진도 없습니다.** 미러는 탭 의미를 `click`에 유지하고 `popup_open`은 호스트가 자체 포인터 이벤트로 구동합니다. 복구 플래시는 1200ms 내부 타이머가 아니라 `status_bar_recover_flash`가 계산하는 제어된 `recovered` 플래그입니다. 재시도 카운트다운은 미러링된 숫자 컴포넌트를 쓰지만, 버전 셀에는 마퀴 미러가 없어서 긴 브랜치 식별자는 스크롤되지 않고 잘립니다. 리전 이름은 i18n 키로 먼저 해석하고 그다음 원시 코드를 씁니다. 그리고 Vue의 lucide 글리프는 `MdiIcon` 이름이 그리는, 패키지에 들어 있는 lucide 구성원에 매핑됩니다. Vue는 상태 메시지 저장소도 직접 읽지만, 미러는 `actions`를 요소 슬롯으로 받습니다.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

Vue 카드는 오래된 데이터 판정이 붙은 compact-but-inline 형태입니다. 노란 등과 재실행 동작은 Vue의 신선도 채널에 속하며 미러는 이를 담지 않습니다(레인 props가 없습니다). Rust 카드는 밴드 없는 같은 필로, 인라인으로 유지한 두 행을 보여 줍니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**속성** — `StatusBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## 접근성

- 필은 `tabindex="0"`과 링크 상태를 설명하는 `aria-label`을 가진 `role="button"` 요소입니다. compact 모드에서는 그 레이블이 상태 텍스트가 있는 자리이기도 하므로, 점이 유일한 의미 전달자가 되는 일은 없습니다. 그 이름은 저하 단어도 발음합니다("연결 저하 · 0.12.3"). 노란 점만으로는 스크린 리더 사용자에게 색만 남고 판정은 남지 않습니다.
- 버전 셀은 전체 텍스트를 담은 `title` 속성을 지니므로, 잘린 브랜치 식별자도 호버로 읽을 수 있고 title을 읽는 스크린 리더로도 읽을 수 있습니다. 마퀴가 스크롤하지 않는 경우에도 마찬가지입니다.
- 재시도 행 안의 카운트다운은 공유 롤링 숫자이며 화면 식별 카운트다운과 같은 방식으로 장식용입니다. 재시도 예산은 옆에 말로 적혀 있습니다.
- 상세 카드는 필에 앵커된 팝업 표면이며 모달이 아닙니다. 포커스를 가두지 않고 페이지를 차단하지도 않습니다. 탭으로 여는 호스트는 바깥 탭으로 닫기까지 동작하게 해야 합니다. 미러는 자체 호버 닫기 타이머를 담지 않기 때문입니다.
- 밴드는 툴바 z-index로 아래에 `position: fixed`를 씁니다. 셸을 통해 높이를 예약하는 것(채워진 `footer` 슬롯 또는 `footer_height`)이 마지막 콘텐츠 행이 그 아래로 들어가지 않게 하는 방법입니다.
- 호스트가 제공하는 경우 페이지의 데이터 판정은 아무것도 이기지 못합니다. 끊긴 링크는 그와 무관하게 빨강이고 연결 중인 링크는 황색이며, 오래된 판정은 그 밖에 건강한 상태에서만 나타납니다. 그래서 등이 링크에 대해 거짓말하면서 오래된 데이터를 보고하는 일은 없습니다. 저하된 링크가 저하 판정을 유지하는 것도 같은 이유입니다. 페이지의 데이터 레인은 동작하지만 느린 링크를 다시 녹색으로 만들 수 없습니다.

## 관련 컴포넌트

- [AdminShell](./admin-shell.md) — 이 밴드를 `footer` 슬롯에 앉히는 프레임이며, 스크롤 본문 아래에 밴드 높이를 예약하는 컴포넌트입니다.
