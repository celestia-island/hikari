---
title: 에러 보고 오버레이
icon: bug
component:
  layer: layer3
  group: status-feedback
  order: 100
  vue: HkErrorReportingOverlay
---

# ErrorReportingOverlay 에러 보고 오버레이

`HkErrorReportingOverlay`는 다른 무엇도 잡지 못한 에러를 위한 전체 뷰포트 점령입니다: Vue 앱의 크래시, 잡히지 않은 `window` 에러, 처리되지 않은 프로미스 거부, 또는 앱이 부팅하기 전에 **서버**가 문서에 주입한 판정을 위해 [ErrorLanding](./error-landing.md) 카드 하나를 담고 있는, 어두워진 전체 화면 레이어입니다.

이를 손으로 마운트하는 일은 드뭅니다. 정상 경로는 설치 시 한 줄 — `app.use(createErrorReporting())` — 이며, 이것이 포착 채널을 연결하고 `document.body` 위의 자체 작은 앱 인스턴스에 이 오버레이를 마운트합니다. 그래서 호스트 트리 자체가 크래시한 경우에도 여전히 보입니다.

- 요구 사항이 "어떤 맨 에러도 방문자에게 도달하지 않게"일 때 사용하십시오: 부팅 후 크래시하는 것과 서버가 그 전에 말한 것 모두입니다.
- 스스로 실패할 수 있는 영역은 대신 [ErrorBoundary](./error-boundary.md)로 감싸야 합니다 — 경계는 패널 하나의 비용이고, 점령은 페이지의 비용입니다.
- 오버레이는 에러 패밀리의 런타임 절반입니다; 카드는 [ErrorLanding](./error-landing.md)이고, 패밀리의 세 번째 멤버는 [ErrorBoundary](./error-boundary.md)입니다.

이 컴포넌트는 **Vue 전용**입니다 — Rust 크레이트에는 보고 플러그인의 미러도, 오버레이도 없습니다.

## 임포트

```tsx
import {
  HkErrorReportingOverlay,
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkReportedError,
} from "@celestia-island/hikari";
```

`HkErrorReportingOverlay` 자체는 **prop을 받지 않습니다**: 모듈 수준 보고 상태와 가장 최근 설치의 옵션으로 렌더링합니다. 공개 표면은 이를 둘러싼 함수들입니다.

## 플러그인 설치

`createErrorReporting(options)`는 평범한 Vue 플러그인을 반환하므로, 포착 스택 전체가 `app.use(...)` 한 번입니다:

- `app.config.errorHandler`는 렌더 트리, 감시자, 수명 주기 훅, 비동기 컴포넌트 로드가 던진 것을 잡습니다. 기존 핸들러는 **연결**되며 버려지지 않습니다: 먼저 실행되고, 그것이 던지면 보고는 여전히 발생합니다.
- `window` `error` 이벤트는 Vue 밖의 스크립트 에러를 잡습니다. 한 가지 경우는 의도적으로 버립니다: 브라우저가 `error` 객체가 null인 `"Script error."`로 가린 에러는 경고로 기록하고 무시합니다. 교차 출처 스크립트(사용자 스크립트, 브라우저 확장)는 이 페이지의 크래시가 아니며, 레코드에 실질적인 내용이 담기지 않기 때문입니다.
- `unhandledrejection`은 아무도 기다리지 않은 프로미스를 잡습니다.
- 설치하면 **이 문서에 대한 서버의 판정**도 확정됩니다: 내비게이션이 에러로 응답되었을 때 서버는 JSON 섬으로 그것을 넘겨주고, 설치는 이를 한 번 읽어 소비한 뒤 곧바로 랜딩을 올립니다 — 호스트 트리가 무언가를 그리거나 리다이렉트하기 전에 말입니다.

두 옵션이 채널을 좁힙니다: `captureWindow`와 `captureRejection`(둘 다 기본값 `true`), 그리고 에러를 통째로 버리는 `shouldReport(err, source)` — 오버레이도 `onError`도 없음 — 와 텔레메트리 훅 `onError(err, source)`입니다. 후자는 랜딩이 이미 떠 있는 동안 도착한 에러를 포함해 받아들인 모든 에러에 대해 발생합니다.

마운트 자체도 가드됩니다: 오버레이를 마운트하는 중의 실패는 다른 보고로 재귀하지 않고 로그를 남기고 정리하며, window 리스너는 문서당 단 한 번, 영구히 설치됩니다.

```tsx
// Entry point — once, before the app mounts:
const app = createApp(Root);
app.use(createErrorReporting({ onError: (err, source) => report(err, source) }));
app.mount("#app");
```

예제는 의도적으로 아무 동작도 하지 않습니다: 문서 미리보기에서 플러그인을 설치하면 전역 리스너가 붙고 body 수준 앱이 마운트되는데, 미리보기는 이 둘 중 어느 것도 안전하게 정리할 수 없습니다. 아래 절들은 호스트가 하는 호출을 보여 줍니다.

## 직접 올리고, 지우고, 보고하기

세 함수가 명령형 경계입니다:

- `reportGlobalError(err, source = "manual")`는 어디서든 랜딩을 올립니다 — SPA가 이미 뜬 뒤에 결정하는 치명적 폴백 표면은 점령을 직접 만들지 않고 이곳으로 라우팅할 수 있습니다.
- `clearGlobalError()`는 랜딩을 닫고 오버레이 앱을 해체합니다.
- `resetErrorReportingForTests()`(테스트 전용)는 싱글턴, 리스너, 오버레이 앱을 초기화합니다. 제품 코드에서 호출하지 마십시오.

보고는 **첫 에러 우선**입니다: 랜딩이 떠 있는 동안 나중 에러는 여전히 기록되고 여전히 `onError`에 도달하지만, 카드를 바꾸지는 않습니다. 이것이 연쇄적으로 이어지는 후속 에러들이 에러마다 크래시 카드를 깜빡이게 하는 것을 막습니다.

지우기는 아무것도 설치 해제하지 않습니다: 리스너는 계속 붙어 있으므로 다음에 받아들인 에러가 랜딩을 다시 올립니다.

```hikari tsx
import { clearGlobalError, reportGlobalError } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const trail = ref("nothing yet");
const stack: CSSProperties = { display: "grid", gap: "8px", justifyItems: "start" };

export default () => (
  <div style={stack}>
    <button type="button" onClick={() => { trail.value = "raised"; reportGlobalError(new TypeError("boom"), "manual"); }}>
      Raise the landing
    </button>
    <button type="button" onClick={() => { trail.value = "cleared"; clearGlobalError(); }}>
      Clear it
    </button>
    <span>{trail.value}</span>
  </div>
);
```
첫 번째 버튼은 기록만 하고, 두 번째는 실제 랜딩을 올리며, 세 번째는 이를 지웁니다; 로컬 목록이 그 차이를 카드 하나로 보여 줍니다.

## 카드가 보여 주는 것, 그리고 호스트 자신의 카드

내장 카드는 `page` 모드의 랜딩이며, 정규화된 레코드에서 공급됩니다:

- `code`는 에러 이름이고, `status`는 **서버** 인계에만 존재합니다 — 던져진 객체가 우연히 `status` 필드를 지녀도 런타임 에러에는 결코 붙지 않는 `HTTP {n}` 칩입니다;
- `title`은 `options.title` 또는 "Something went wrong"이고; `description`은 `options.describe(err)` 또는 에러 자체의 메시지이며, 그것마저 없으면 "An unhandled error occurred"로 떨어집니다;
- `copyText`는 평문 레코드입니다: 헤드라인(서버 인계에는 `HTTP {status}` 접두사)에 스택, 출처, Vue의 `info` 문자열을 붙인 것, 또는 서버 인계에서는 예쁘게 출력한 응답 본문입니다;
- 상세 창에는 `{ name, message, source, stack?, info? }`의 [JsonTree](./json-tree.md)가, 서버 인계에서는 `{ status, code, message, response? }`가 들어갑니다;
- 액션은 "Back to home"과 "Retry"입니다. 홈은 기본값이 `window.location.assign("/")`이고 `homeHref: false`이면 숨겨집니다; 재시도는 기본값이 전체 `window.location.reload()`입니다. `onHome` / `onRetry`가 둘 다를 대체합니다.

톤은 상태를 따릅니다: 4xx는 크래시가 아니라 요청의 문제이므로 카드가 `warning`으로 뜹니다; 5xx와 상태가 없는 모든 런타임 에러는 `error`로 남습니다.

`options.landing(err)`은 카드 전체를 호스트 자신의 것으로 교체합니다. 점령 셸, 포착 채널, 크래시를 견디는 마운트는 모두 남습니다; 내장 카드와 그 액션은 완전히 물러나고, `title`, `describe`, `homeHref`, `onHome`, `onRetry`는 모두 무시됩니다.

`[D]` 오버레이는 점령 안에 자체 `<HToast teleport={false} />`를 렌더링합니다. 점령이 패밀리 오버레이 루트 위에 있어 텔레포트된 토스트는 불투명한 배경 아래에 그려지기 때문입니다. 호스트가 조합한 `landing`이 토스트를 띄운다면 자체적인 제자리 토스트를 마운트해야 합니다.

```tsx
// Opting into a host card: the shell, the channels and the takeover stay hikari's.
app.use(
  createErrorReporting({
    landing: (err) => <ConsoleErrorCard report={err} />,
    onError: (err, source) => report(err, source),
  }),
);
```

<!-- api:start -->
## API

### Vue

<!-- api:end -->

## 접근성

- 점령 루트는 `role="alertdialog"`, `aria-live="assertive"`, `aria-modal="true"`를 지닌 `div.hk-error-reporting-overlay`입니다. `aria-label`도 `aria-labelledby`도 없으므로 셸은 자체 이름을 알리지 않습니다; 셸이 담은 내용은 카드의 `h1` 헤드라인으로 시작합니다.
- `aria-modal="true"`는 뒤 페이지를 비활성으로 선언하고, 실제로도 점령이 그것을 덮습니다. 여기서는 Escape로도 배경 누름으로도 닫을 수 없습니다: 탈출구는 카드 자신의 액션이며, 그 액션은 호스트의 것(또는 기본값인 홈과 재시도)입니다.
- 오버레이는 포커스 관리를 하지 않습니다: 포커스를 안으로 옮기지도, 가두지도 않습니다. 크래시한 트리에 포커스가 있던 키보드 사용자는 더 이상 존재하지 않을 수 있는 요소에 남고, 다음 Tab은 문서에서 시작합니다. 진짜 대화 상자 계약이 필요하다면 그것은 호스트 자신의 관심사입니다.
- 카드의 액션 행은 `aria-live="polite"`이며, 자기 영역이 assertive인 셸 안에 있습니다; 따라서 액션 행에 들어오는 메시지는 polite 행이 알리는데, 그 주위의 셸은 이미 주의를 요구하고 있는 상태입니다.
- 교차 출처로 가려진 스크립트 에러는 의도적으로 무시됩니다; 그것에 대해 알리는 것은 없고, 콘솔에는 경고 한 줄이 남습니다.
- 보고는 첫 에러 우선이므로, 연이은 후속 에러들이 assertive 영역으로 쏟아지지 않습니다: 카드는 사건당 한 번 올라갑니다.

## 관련 컴포넌트

- [ErrorLanding](./error-landing.md) — 점령 안의 카드입니다.
- [ErrorBoundary](./error-boundary.md) — 페이지 전체를 대가로 치르지 않아야 하는 에러를 위한 하위 트리별 가드입니다.
- [JsonTree](./json-tree.md) — 원시 상세 창의 뷰어입니다.
