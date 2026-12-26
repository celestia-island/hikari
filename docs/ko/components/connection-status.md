---
title: 연결 상태
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus 연결 상태

`HkConnectionStatus`는 배터리 포함 연결 푸터입니다. 링크를 진술하는 상태 필, 백엔드를 위한 선택적 두 번째 신호등, 그리고 admin 상태 바의 세 밴드(왼쪽, 가운데, 오른쪽)로 이루어집니다. `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar`를 조합하므로, 호스트가 모든 face에서 같은 푸터를 직접 조립할 필요가 없습니다.

중요한 성질은 그것이 **하지 않는** 일입니다. 결코 네트워크를 건드리지 않습니다. 탐침은 주입됩니다. 부모가 `HK_CONNECTION_PROBE`를 제공하면 그 탐침과 그 `retryNow`가 그대로 쓰이고, 주입이 없으면 셸은 무력한 알 수 없음 상태를 렌더링하고 결코 요청을 내지 않습니다. 엔진 상태 절반도 같은 형태입니다. 호스트가 `HK_ENGINE_HEALTH`를 통해 `/api/health` 봉투의 ref를 제공합니다.

- 버전도, 탐침도, 밴드도 없는 상태 표시등은 `StatusPill`이고, 키/값 쌍의 단일 행은 `StatusRow`입니다.
- 페이지 액션 행은 [ActionBar](./action-bar.md)입니다. 이 컴포넌트는 툴바가 아니라 푸터입니다.
- Rust 형태 `ConnectionStatus`는 주입이 **props로 평탄화된** 같은 셸입니다. 그게 대표 델타이고, 아래에 문서화되어 있습니다.

## 임포트

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

Vue 배럴은 컴포넌트(또한 `HConnectionStatus`로)와 두 주입 키를 내보내므로, 호스트가 탐침 공급원을 제공할 수 있습니다. Rust 쪽은 `rsx!`에 컴포넌트를 쓰기 전에 `theme::`에서 블록 수준 `use`가 필요합니다. `ConnectionStatus`는 크레이트 루트에 없고, 그 탐침 열거형 `ConnectionStateInput`도 prelude에 없습니다. **둘 다** `hikari_components::theme`에서 옵니다. `ConnectionStatusProps`와 `ConnectionBackendStatus`는 크레이트 루트에서 옵니다.

## 밴드와 백엔드 표시등

`standalone`(기본값 `true`)은 세 밴드를 셸 자체의 `footer.s-status-bar`로 감싸고, `standalone={false}`는 맨 프래그먼트를 돌려줍니다. 호스트가 이미 소유한 밴드에 푸터를 조합할 때 원하는 것입니다. 안쪽에서 왼쪽 밴드는 `HkStatusBar`의 상태 필(`standalone={false}`로 넘김)을 담고, 그다음 선택적 `backendStatus` 태그, 그다음 `left` 슬롯을 담습니다. 가운데 밴드는 언제나 있고 언제나 비어 있으며, 시트의 그리드가 쓰는 스페이서입니다. 오른쪽 밴드는 `right` 슬롯을 담습니다.

`backendStatus`는 `{ label, state }`이고 `state`는 `ok` / `warn` / `error` / `unknown` 중 하나입니다. 색 점과 레이블, 상태 단어가 있는 `.s-status-bar-tag`를 렌더링하며, 점 색은 상태에서 오고, 단어는 `hikari::statusBar.backend.<state>`(OK / Degraded / Error / Unknown)에서 오므로 현지화된 호스트가 넘길 필요가 없습니다.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

두 카드를 함께 읽으면 페이지의 중심 델타가 한눈에 보입니다. TSX 카드는 **탐침이 없고**(미리보기에서는 `HK_CONNECTION_PROBE`를 제공하는 것이 없습니다) 필이 무력해서 중립/알 수 없음 정지 상태를 보여 주지만, 옆의 백엔드 태그는 — 그 절반은 평범한 prop이라 — 여전히 렌더링됩니다. Rust 카드는 탐침이 말했을 것을 알려 주므로(`probe_state: ConnectionStateInput::Connected`, `latency_ms: Some(12.0)`) 연결됨 표시등과 지연 줄을 그립니다. **같은 컴포넌트, 반대되는 소비자입니다.** Vue는 주입된 탐침에서 상태를 읽고, Rust는 열세 개의 명시적 props로 받습니다.

## 상태 유도와 idle 오버라이드

양쪽 모두 같은 여섯 가지 원시 탐침 상태(`connected`, `degraded`, `disconnected`, `connecting`, `reconnecting`, `failed`)를 필의 네 가지(`connected`, `degraded`, `reconnecting`, `disconnected`)로 접고, 둘 다 `idle`에 마지막 발언권을 줍니다. `degraded`는 `disconnected`의 변종이 아니라 그 자체로 하나의 판정입니다. 링크가 여전히 응답하므로 필은 노란색("연결 저하")이고 결코 빨강이 아닙니다. 빨강은 "어떤 레인도 전혀 동작하지 않음"을 위해 남겨 둡니다. `idle`은 표시등과 상태 줄을 중립 회색 정지 상태 — "셸은 살아 있고 아직 세션이 없다" — 로 고정하며, 탐침이 무엇을 보고하든 그렇습니다. 그것은 링크에 대한 판정이 아니라 셸에 대한 진술이기 때문입니다. 세션이 없는 인증 표면이 이를 설정하고, 로그인한 표면은 결코 설정하지 않습니다. 나머지 — 버전, 정보 행, 액션 — 는 하나의 연결 방식을 유지합니다.

연결 *정보*(tier, 품질, 지연, 지역, 재시도 카운터)는 Vue 쪽에서 넘겨받는 것이 아니라 유도됩니다. `useConnectionInfo`가 상태를 접고, localhost를 인지하는 전송 tier(`?? (isLocalhostUrl() ? "local" : "ws")`)로 대체하며, 품질(먼저 탐침 자체의 판정, 다음으로 공유 지연 사다리, 마지막으로 tier 표)과 저하 판정(탐침의 플래그, 상태 자체, 또는 poor 품질)을 유도하고, 카운터를 `?? 0` / `?? 3` / `?? null`로 기본 설정하고, `asn`은 언제나 null로 보고합니다. 미러는 그 단계들을 순수 함수로 이식합니다. `connection_info`, `connection_tier`, `connection_quality`, `connection_quality_from_latency`, `connection_quality_derived`, `connection_is_degraded`, `connection_info_state`, `connection_status` / `connection_status_with_probe`, `connection_is_localhost`, `connection_detect_region`이라서, Rust 호스트가 어느 것이든 정확히 재현할 수 있습니다.

저하 판정은 문장 하나를 더 받을 자격이 있습니다. 운영자가 가장 자주 보는 상태이고, 탐침이 스스로 분류할 필요가 없어야 하는 상태이기 때문입니다. 셸은 탐침의 상태가 `degraded`일 때, 연결된 탐침이 `degraded: true`(대체 레인이 경쟁에서 이겼음)를 표시할 때, 또는 유도된 품질이 `poor`일 때 저하를 그립니다. 왕복만 아는 탐침은 두 판정을 비워 두고 공유 사다리가 답합니다 — `<= 120ms` 우수, `<= 350ms` 양호, `<= 900ms` 보통, 그보다 느리면 나쁨 — 상태 바의 지연 칩이 타는 것과 같은 사다리입니다.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

미러는 같은 세 가지 사실을 props로 받아(`probe_state: ConnectionStateInput::Degraded`, `degraded: bool`, `quality: Option<String>`) `connection_status_with_probe`로 접으므로, Rust 호스트는 탐침 객체를 소유하지 않고도 노란 표시등을 재현합니다.
엔진 상태 오버레이는 서버가 로컬 추측을 이기는 유일한 곳입니다. 백엔드의 `"XX"` 알 수 없음 표지가 아닌 비어 있지 않은 `region`이 감지된 지역을 대체하고, nullish가 아닌 `asn`이 로컬 것을 대체합니다. 미러에서는 `merge_engine_network`, Vue에서는 `mergedInfo` 계산 속성입니다.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

이것이 오버라이드를 증명하는 쌍입니다. Rust 카드는 살아 있는 재시도 카운트다운을 가진 *재연결 중* 탐침을 받지만, TSX 카드가 보여 주는 것과 같은 중립 idle 표시등을 그립니다. 양쪽 모두에서 `idle`이 탐침을 이기기 때문입니다. 미러에서 `idle: false`를 설정하면 그 재시도 카운터가 드러납니다. 그 불리언 하나가 "로그인할 준비가 됐다"와 "다시 시도 중이다"의 차이입니다.

## 델타

- **주입 → props.** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH`가 미러에서 명시적 props(`probe_state`, `transport_tier`, `latency_ms`, `degraded`, `quality`, `attempt_number`, `retry_total`, `countdown`, `engine_version`, `engine_build_hash`, `engine_region`, `engine_asn`, `locale`, `localhost`, `on_retry`)가 되고, 기본값은 무력한 탐침 그대로입니다. 컨텍스트 조회도, 가져오기도 결코 없습니다.
- **그대로 유지한 특이점.** Vue 셸은 `attemptNumber`를 정보 훅의 `retryCount`로도 넘깁니다(`ProbeResult.retryCount`는 더 이상 권장되지 않는 별칭입니다). 미러는 그 연결 — `retry_count: Some(props.attempt_number)` — 을 재현하므로, 재시도 카운터를 읽는 호스트는 양쪽에서 같은 숫자를 봅니다.
- **호스트의 두 가지 사실이 props가 됩니다.** Vue에서 `detectRegion()`은 `navigator.language`를 읽고 `isLocalhostUrl()`은 `window.location.hostname`을 읽습니다. wasip2 호스트에는 둘 다 없으므로, 미러가 `locale`(기본값 `"en"`)과 `localhost`(기본값 `false`)를 받습니다.
- **네트워크 오버레이 형태.** Vue는 상태 봉투에 `network` 객체가 실리면 그것을 병합하고, 미러는 `engine_region` / `engine_asn`을 선택적 prop 둘로 받으며 둘 중 하나라도 있으면 network 객체가 존재했다는 뜻입니다. 어느 필드도 없는 network 객체는 어차피 아무것도 병합하지 않으므로 결과가 일치합니다.
- **[D] `inlineVersions`는 Vue 전용입니다.** `HkStatusBar`에는 1024px 아래에서 버전 행을 인라인으로 유지하는 컴팩트 모드 옵션이 있고 `HkConnectionStatus`가 그것을 전달하지만, 미러의 `ConnectionStatusProps`에는 그런 필드가 없고 `StatusBar` 호출도 넘기지 않습니다. 따라서 컴팩트 모드의 Rust 푸터는 호스트가 무엇을 원했든 기본처럼 버전을 접습니다.
- **[D] i18n 키.** 백엔드 단어는 Vue의 `hikari::statusBar.backend.*`에 대해 Rust에서 `components.hk.statusBar.backend.{ok,warn,error,unknown}`을 읽고, 영어 대체값(OK / Degraded / Error / Unknown)은 같습니다.
- **오래됨.** Vue 셸은 페이지의 데이터 신선도 저장소(`useDataFreshness`)를 읽어 `dataStatus`와 스테일 레인을 전달해서, 폴링 레인이 뒤처지면 필이 노랗게 바뀔 수 있습니다. 미러에는 저장소가 없어 아무것도 모델링하지 않습니다. Rust 푸터는 페이지의 데이터가 아니라 링크를 보고합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**속성** — `ConnectionStatus`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## 접근성

- 상태 필은 장식이 아니라 실제 컨트롤입니다. 태그는 세부 팝오버를 여는 `<span role="button" tabindex="0">`입니다. Enter와 Space를 자체적으로 처리하므로(`preventDefault` 포함) 필 전체가 키보드로 닿고 조작됩니다.
- `compact` 모드에서 필은 점으로 접히고 상태와 두 버전을 풀어 쓴 `aria-label`을 얻습니다. 전체 모드에서는 레이블이 보이는 텍스트라 `aria-label`이 더해지지 않고 이름이 내용에서 옵니다. 그 분리가 접힌 형태가 이름 없는 버튼이 되는 것을 막습니다. 그 이름은 보이는 상태 줄이 쓰는 것과 같은 단어이므로, 저하된 링크는 "연결 저하"로 낭독되고 결코 연결됨으로도, 결코 끊김으로도 읽히지 않습니다.
- 백엔드 점은 상태를 **색으로만** 지닙니다. 점 스팬에는 `aria-hidden`이 없지만 텍스트도 없고, 상태 단어가 옆의 `.s-status-bar-tag-value`에 있으므로 낭독은 색조에 의존하지 않고 "Backend, Degraded"로 읽힙니다. `label`은 짧게 두고 상태 단어가 일을 하게 하십시오.
- 가운데 밴드는 role도 내용도 없는 빈 `<div>`입니다. 순전한 그리드 스페이서이고 접근성 트리에 아무것도 보태지 않습니다.
- `left`, `right`, `actions` 슬롯은 그대로 전달됩니다. 이름, role, 포커스 순서는 모두 호스트가 안에 넣은 것에서 옵니다. `actions` 슬롯은 상태 행의 오른쪽 가장자리에 실리며, 레이블이 붙은 재시도가 은퇴한 뒤 팝오버에서 유일한 복구 편의입니다.
- 폴이 연결 끊김 상태이고 호스트가 액션을 연결하지 않았을 때, 팝오버는 Enter와 Space를 처리하는 `role="button" tabindex="0"`의 "Click to retry" 줄을 렌더링합니다. 따라서 호스트 슬롯이 없어도 재시도 경로가 존재합니다.
- idle 오버라이드는 그리기만이 아니라 낭독도 바꿉니다. idle 셸은 탐침이 재연결 중이어도 idle이라고 말하며, 그것이 이 prop의 핵심이고 스크린 리더 사용자에게도 맞게 읽힙니다.

## 관련 컴포넌트

- [ActionBar](./action-bar.md) — 이 레이어의 다른 `theme::` 컨테이너입니다. 상태의 푸터가 아니라 액션의 행입니다.
