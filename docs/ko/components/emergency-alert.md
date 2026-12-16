---
title: 긴급 경보
icon: siren
component:
  layer: layer3
  group: status-feedback
  order: 120
  vue: HkEmergencyAlert
---

# EmergencyAlert 긴급 경보

`HkEmergencyAlert`는 토스트 패밀리의 전체 화면 점령입니다: 어떤 조건이 해결될 때까지 정상 작업을 무효화할 때 — 할당량 소진, 모든 플랫폼 링크 다운 — 어두워지는 레이어와 하나의 신호 줄무늬 밴드가 톤 아이콘, 마이크로 킥커, 헤드라인, 선택적 설명, 심각도의 코드 칩, 호스트 액션, 그리고 내장된 "Hide for now" 스누즈와 함께 화면을 차지합니다.

이것은 긴급 경보 컨텍스트의 **렌더러/호스트**이지 스스로 상태를 지닌 컴포넌트가 아닙니다: 경보는 `useEmergencyAlert`(또는 모듈 수준 함수)를 통해 올리고, 스누즈하고, 해제되며, 이 컴포넌트는 그 컨텍스트가 현재 지닌 것을 그릴 뿐입니다. 토스트 옆, 셸 수준에 **한 번** 마운트하십시오.

- 조건이 작업 자체를 막을 때 컨텍스트를 사용하십시오. 닫을 수 있는 공지는 [Toast](./toast.md)나 [Alert](./alert.md)이고, 영역 단위의 실패는 [ErrorBoundary](./error-boundary.md)입니다.
- 밴드는 결코 막지 않습니다: 레이어는 `pointer-events: none`이고 밴드 자체만 상호작용하므로, 경보가 떠 있는 동안에도 아래의 작업은 계속됩니다(의도된 사용자 방향입니다 — 작업을 이어 갈 수 없는 경보는 모달이지 이것이 아닙니다).
- 이 컴포넌트는 **Vue 전용**입니다 — Rust 크레이트에는 긴급 밴드가 없습니다.

## 임포트

```tsx
import {
  HEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  useEmergencyAlert,
  type EmergencyAction,
  type EmergencyAlertOptions,
  type EmergencySeverity,
} from "@celestia-island/hikari";
```

`HEmergencyAlert`는 **prop을 받지 않고** 아무것도 발생시키지 않습니다. API 전체가 읽어 들이는 컨텍스트입니다: `raiseEmergencyAlert(opts)`, `clearEmergencyAlert(id)`, `snoozeEmergencyAlert(id)`, `unsnoozeEmergencyAlert(id)`, 또는 반응형 `useEmergencyAlert()` 뷰(`alerts`, `raise`, `clear`, `snooze`)입니다.

## 경보 올리기

경보는 **호출자가 고르고 네임스페이스가 붙은 id**로 식별됩니다. 같은 id로 다시 올리면 기존 항목이 그 자리에서 갱신됩니다 — 심각도, 제목, 설명, 코드, 킥커, 액션, 닫기 가능 여부 — 하지만 갱신으로 스누즈가 되살아나지는 않습니다: 사용자가 숨긴 경보는 그 사건이 해제될 때까지 숨겨진 채로 남습니다.

`EmergencyAlertOptions`가 입력 전체입니다: `id`, `severity`(`"danger"` 또는 `"warning"`), `title`, 그리고 선택적인 `description`, `code`, `kicker`, `actions`, `dismissible`(기본값 `true`), `onSnooze` 훅입니다. 제목과 설명은 미리 번역되어 들어올 것으로 기대됩니다 — 컴포넌트가 번역하는 것은 자체 레이블과 기본 킥커뿐입니다.

`kicker`가 비어 있을 때 기본 킥커는 심각도 단어입니다("CRITICAL ALERT" / "WARNING"). 선택 필드는 정말로 선택 사항입니다: `code` 없이 올린 경보는 칩을 보여 주지 않고, `description`이 없는 경보는 설명 줄을 보여 주지 않습니다.

```hikari tsx
import { HNotificationBell, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  description: "Sessions cannot be relayed until at least one link returns.",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
    <HEmergencyAlert />
  </div>
);
```

밴드는 `<body>`로 텔레포트되므로 예제 상자는 호스트가 마운트된 위치일 뿐입니다 — 독자가 보는 카드는 어두워진 스크림 위, 페이지 맨 위에 있습니다.

`dismissible: false`는 사용자가 안전하게 작업을 이어 갈 수 없는 조건의 형태입니다: 스누즈 버튼이 없고 Escape도 아무것도 하지 않습니다. 항상 가능한 탈출구는 `clearEmergencyAlert`입니다.

## 밴드: 우선순위, 톤, "+N" 줄

밴드를 차지하는 경보는 하나뿐입니다. `danger`가 `warning`보다 우선하고, 같은 심각도 안에서 동률은 더 이른 발생(`seq`)이 가립니다. 스누즈된 경보는 결코 밴드를 차지하지 않습니다.

활성 상태이며 스누즈되지 않은 나머지는 조용히 사라지지 않습니다: 밴드가 "+N · more alert(s) pending" 줄을 인쇄하고, 그 줄 자체가 polite 라이브 영역이므로, 독자는 밴드가 유일한 조건이 아니라 여러 조건 중 최악의 것을 보여 주고 있음을 압니다.

톤은 심각도입니다: 레이어에는 `is-danger` 또는 `is-warning`, 첫 번째 액션에는 `danger` 또는 `primary`, 코드에는 error 또는 warning 배지가 붙습니다. 루트는 `role="alert"`에 `aria-live="assertive"`이며, 이는 패밀리에서 유일하게 assertive인 표면입니다.

`[D]` `.hk-emergency` 레이어는 `--hk-z-emergency`(기본값 96000)에서 z 밴드를 읽습니다: 에러 랜딩(95000)보다 위이고 창 타이틀바(100001)보다는 엄격히 아래입니다. 윗변은 `--hk-chrome-band-inset`만큼 안쪽으로 들어가는데, 모달이 쓰는 것과 같은 두 다리 계약이므로 네이티브 셸에서 타이틀바는 보이고 드래그할 수 있습니다 — 경보는 결코 타이틀바를 덮지 않습니다. 스크림은 고정된 55% 검정으로, 의도적으로 테마와 무관합니다: 테마의 배경 토큰을 읽는 스크림은 밝은 테마에서 흰 장막이 되어 점령처럼 읽히지 않았습니다.

```hikari tsx
import { HEmergencyAlert, clearEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:links-down",
  severity: "danger",
  title: "Every platform link is down",
  code: "ALL_PLATFORMS_DOWN",
  dismissible: false,
});
raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume next cycle.",
  code: "QUOTA_EXHAUSTED",
});
clearEmergencyAlert("demo:links-down");

export default () => <HEmergencyAlert />;
```

불릿은 밴드이고, "+1 · more alert(s) pending" 줄은 그 뒤에서 기다리는 할당량 경고이며, 모듈 범위의 clear 호출이 스냅샷에 danger 밴드 하나만 남기는 원인입니다.

## 밴드 테마 입히기

밴드는 테마 패키지가 **통째로** 다시 그려야 하는 표면 중 하나입니다 — 배경, 경고 아이콘, 모션. 테마가 선택자 명도로 컴포넌트 규칙을 이길 필요가 없도록 두 종류의 훅을 둡니다. 아래 표의 재질 / 모션 변수는 모두 사용 지점에서 `var(--…, fallback)` 로 읽히고 어디에도 선언되지 않으므로, 테마는 `:root[data-theme="…"]` 에 한 번만 설정하면 body 에 마운트된 레이어까지 상속됩니다:

| 훅 | 그리는 것 | 기본값 |
| --- | --- | --- |
| `emergency.icon` (데코 슬롯) | 배지 안의 글리프 | `HkEmergencyIcon` — lucide 삼각형. 밴드는 현재 `severity` 를 데코러에 전달합니다 |
| `--hk-emergency-icon-radius` / `-icon-bg` / `-icon-border` / `-icon-shadow` | 글리프 아래의 배지 원반 | 원형: 톤 그래디언트, 헤어라인 링, 헤일로 |
| `--hk-emergency-band-texture` (+ `-texture-size` / `-position` / `-repeat`) | 톤 워시와 밴드 색 위에 겹쳐지는 추가 칠하기 층 | 없음 |
| `--hk-emergency-band-border-top` / `-border-bottom`, `--hk-emergency-band-shadow` | 신호 가장자리와 입체 그림자 | 2px 톤 선, 깊고 부드러운 드롭 섀도 |
| `--hk-emergency-hairline` / `-hairline-glow` | 각 가장자리 안쪽의 FUI 이중 선 (`transparent` 는 퇴역) | 부드러운 선과 그 글로우 |
| `--hk-emergency-action-*` (bg / border / color / hover-bg / hover-shadow / hover-filter) | 경고 밴드의 주 액션 칩 | 워시 채움, 선 테두리, 테마 글자색 |
| `--hk-emergency-title-*` / `-kicker-*` (font / tracking; `weight` is title-only) | 제목과 마이크로 라벨 서체 | 페이지 산세리프, mono 킥커 |
| `--hk-emergency-scrim`, `--hk-emergency-scrim-filter` | 밴드 뒤의 베일 | 55% 검은 잉크, 2px 블러 |
| `--hk-emergency-enter-transform` / `-enter-filter` / `-enter-opacity` / `-enter-origin`, `--hk-emergency-band-transition`, `--hk-emergency-fade-duration` / `-fade-ease` | 입장 / 퇴장 안무 | 320ms 의 `scaleY(0.72)` 리프트, 240ms 레이어 페이드 |
| `--hk-emergency-icon-idle`, `--hk-emergency-edge-idle` | 정상 상태 루프 (`animation` 약자. `none` 은 정지) | 배지 숨쉬기와 가장자리 신호 펄스, 2.8s |

심각도 패밀리(`--hk-emergency-tone` / `line` / `line-soft` / `edge-glow` / `wash` / `band-bg` / `scrim`)는 기존 형태를 유지합니다. 이들은 `.hk-emergency` 에 선언되고 밴드 상태별로 (`.hk-emergency.is-warning`) 다시 가리키므로 테마는 **거기서** 바꿉니다. 기하(전체 폭 밴드, 72px 배지 상자, 인셋, z 밴드), 포인터 투명성, 두 reduced-motion 킬 스위치는 컴포넌트 소유로 남습니다. 킬 규칙은 모든 훅 뒤에 속성을 `none` 으로 설정하므로, 다시 가리킨 루프는 `prefers-reduced-motion` 이나 `.reduce-motion` 을 넘겨 살아남지 못합니다.

```css
:root[data-theme="hazard-paper"] {
  --hk-emergency-icon-radius: 4px;
  --hk-emergency-icon-bg: linear-gradient(135deg, #e8e8e2, #f6f6f0);
  --hk-emergency-icon-border: 1px solid #4a4d49;
  --hk-emergency-band-texture: repeating-linear-gradient(135deg, rgb(255 245 0 / 18%) 0 8px, transparent 8px 16px);
  --hk-emergency-band-texture-size: 100% 6px;
  --hk-emergency-band-texture-position: 0 0;
  --hk-emergency-band-border-top: 0;
  --hk-emergency-enter-transform: translateY(-14px);
  --hk-emergency-icon-idle: none;
}
```

자체 `emergency.icon` 데코러를 등록한 테마는 바뀌지 않는 72px 상자 안에 글리프를 그립니다. 배지를 내장한 글리프는 `--hk-emergency-icon-bg: none; --hk-emergency-icon-border: 0;` 로 원반을 퇴역시킵니다. `HkEmergencyAlert.theme.contract.test.ts` 가 이 훅 형태를 고정합니다.

## 스누즈, 포커스, 키보드 계약

내장 스누즈 버튼("Hide for now")은 항목이 닫을 수 있을 때만 렌더링되고, 스누즈는 **조건이 해제될 때까지** 밴드를 숨깁니다 — 고정된 시간 동안이 아닙니다. 이것이 사건 계약입니다: 스누즈는 id별로 기억되고, 해제된 뒤 그 경보의 다음 발생은 다시 경보하며, `onSnooze`는 상태 기계의 일부가 아니라 호스트의 훅(분석, 배너 개수)입니다.

포커스는 밴드를 따릅니다:

- 밴드가 나타나면, 밴드 밖에서 포커스된 요소가 기억되고 `nextTick` 후에 포커스가 밴드의 첫 액션으로 이동합니다;
- 마지막 밴드가 사라지면 포커스는 그 요소로 돌아가는데, **밴드가 여전히 포커스를 소유하고 있을 때만** 그렇습니다 — 경보가 떠 있는 동안 사용자가 작업 쪽으로 포커스를 옮겼다면 끌려 돌아가지 않습니다;
- 이미 올라간 경보가 있는 상태로 호스트를 마운트하면 마운트 시 같은 동작을 한 번 수행하며, `document`가 없는 환경을 위해 가드가 붙습니다.

Escape는 스누즈하지만, 포커스가 밴드 안에 있고 항목을 닫을 수 있을 때만 그렇습니다; 키 핸들러는 밴드 범위로 한정되므로 모달 스택 자체의 Escape와 경합하지 않습니다. 스크림 자체는 `aria-hidden`이고 포인터 이벤트를 받지 않습니다.

```hikari tsx
import { HEmergencyAlert, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const trail = ref("idle");

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({
          id: "demo:relay",
          severity: "warning",
          title: "Relay degraded",
          description: "Latency above the 400 ms budget.",
          code: "RELAY_DEGRADED",
          onSnooze: () => { trail.value = "snoozed"; },
        });
      }}
    >
      Raise a warning
    </button>
    <button type="button" onClick={() => { snoozeEmergencyAlert("demo:relay"); }}>
      Snooze it
    </button>
    <span>{trail.value}</span>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 접근성

- 밴드 루트는 `role="alert"`에 `aria-live="assertive"`입니다: 경보가 올라오면 스크린 리더가 하던 낭독을 중단시킵니다. 그것이 긴급 표면의 요점이며, 동시에 작업을 무효화하는 조건에만 사용해야 하는 이유입니다 — 기다려도 되는 경고는 토스트에 속합니다.
- 킥커는 `aria-hidden`이고 아이콘 블록도 `aria-hidden`입니다; 헤드라인은 `h1`, 설명은 문단이므로 읽히는 내용은 장식 마이크로 레이블이 아니라 심각도 톤의 제목과 그 설명입니다.
- 코드 칩과 "+N more" 줄은 텍스트입니다. "+N" 줄은 자체 `aria-live="polite"` 영역이므로, 개수가 바뀌면 assertive 밴드 텍스트와 별도로 알려집니다.
- 포커스는 실제로 움직입니다: 경보 발생 시 밴드의 첫 액션이 포커스를 받고 해제 시 다시 돌려주지만, 밴드가 여전히 포커스를 지니고 있을 때만 그렇습니다. 스크림은 포커스를 가두지 않고, 아래 페이지는 설계상 포커스 가능한 채로 남습니다.
- Escape는 밴드 안에서만, 그리고 닫을 수 있는 경보에서만 스누즈합니다. 따라서 닫을 수 없는 밴드에는 키보드 단축키가 전혀 없고, 호스트 자신의 액션이 탈출구입니다.
- 스누즈 버튼의 문구는 "Dismiss"가 아니라 "Hide for now"로, 동작과 일치합니다: 경보는 버려지는 것이 아니라 최소화되며, [NotificationBell](./notification-bell.md) 패널과 [EmergencySnoozeTray](./emergency-snooze-tray.md)에 나타납니다. 스누즈한 뒤 벨 패널에서 경보를 찾는 스크린 리더 사용자는 그곳에서 "Show again" 액션을 발견합니다.

## 관련 컴포넌트

- [EmergencySnoozeTray](./emergency-snooze-tray.md) — 스누즈된 사건을 계속 닿을 수 있게 유지하는 크롬 바 트레이입니다.
- [NotificationBell](./notification-bell.md) — 복원 경로와 함께 스누즈된 사건도 나열하는 저널 패널입니다.
- [Alert](./alert.md) — 작업을 막지 않는 조건을 위한, 흐름 안에서 닫을 수 있는 메시지입니다.
