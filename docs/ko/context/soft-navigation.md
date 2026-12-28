# 소프트 내비게이션: 패밀리 유일의 라우터 컨텍스트

사이트 내 점프는 페이지를 제자리에서 바꾸거나 완전한 내비게이션이거나 둘 중 하나이며 —
모든 실패는 완전한 내비게이션에 착지해야 하고, 죽은 페이지에 착지해서는 안 된다. 패밀리에는
**하나**의 소프트 내비게이션 컨텍스트만 있다: hikari의 `runtime/softNavigation.ts`. 흰 깜빡임
없는 점프를 원하는 모든 MPA 호스트 — 오늘의 lagrange 문서 셸, 앞으로의 어떤 호스트 런타임이든
— 는 이것을 설치하고, 두 콜백을 배선하며, 각자의 fetch/swap/폴백 시퀀스를 결코 만들지 않는다.

## 폴백 사다리

소프트 내비게이션은 최적화이고, 결코 정확성의 의존이 아니다. 모든 실패는 완전한 브라우저
내비게이션(순수 MPA 경로)에 착지한다:

- **설치 이전** — 호스트가 부팅되기 전의 프로그램적 `navigateTo`는 `location.assign`을 탄다.
- **게이트** — 같은 오리진의 문서가 아닌 URL(교차 오리진, 비 `.html`)은 자기 게이트에서 순수
  내비게이션을 탄다.
- **fetch/파싱 실패** — 옛 페이지는 아직 살아 있다. `location.assign`이 다시 내비게이트한다.
- **해체 후 swap 실패**(셸 마운트 소실, throw하는 update 콜백이며 그 재시도도 실패) —
  `location.assign`이 정직한 출구다: 대상 페이지 자신의 부팅 복구가 새 문서 위에서 실행된다.
- **swap 후 마운트 실패** — 역시 `location.assign`. 예전 동작(로그를 남기고 넘어감)은
  "URL은 전진했는데 페이지는 죽었다"를 남겼다: 부팅 계약은 이미 그것을 만족할 수 없는 문서에서
  실행을 마쳤고, 되살릴 것은 아무것도 없었다. 새 로드가 계약 전체를 다시 실행한다.

## 커밋 순서는 하중을 지탱한다

View Transition 아래에서 update 콜백 — 따라서 DOM swap — 은 **지연**된다.
`updateCallbackDone`이 정착되기 전에 히스토리를 push하고 호스트의 mount를 다시 실행하면
**옛** 마크업을 수화한다: 독자는 아무것도 배선되지 않은 새 콘텐츠를 보게 되며, 이 라우터가
없애는 흰 깜빡임보다 엄밀히 더 나쁘다. 파이프라인은 `pushState` + `rerun` **전에**
`updateCallbackDone`을 기다린다(실제 Chromium에서 측정됨; happy-dom에는 View Transition이
없기에 이 결함은 lagrange #224에서 여섯 번의 전부 초록 리뷰를 살아남았다).

**resolve된** `updateCallbackDone`은 "콜백이 돌았다"는 뜻이지 "swap이 착지했다"는 뜻이 아니다 —
셸이 사라지면 완벽하게 resolve된 transition 안에서 swap이 false를 반환한다. 콜백의 판정은
await를 넘어 전달되고, 실패한 커밋은 폴백 사다리로 다시 넘겨진다.

## 유일한 컨텍스트

`installSoftNavigation(host, options)`는 페이지마다 한 번 파이프라인을 설치한다(두 번째 설치는
요란한 no-op이다 — 경고하고 **첫 번째**로 등록된 호스트를 유지한다):

- `applyPayload(payload)` / `applyMarkup(markup)` — 두 swap 라이터(실제 호스트는 payload와
  markup을 서로 다른 노드에 둔다). false를 반환하면 노드 소실을 보고한다. 라우터는 실패를
  제자리에서 삼키지 않고 폴백으로 간다.
- `unmountPage()` — 어떤 markup 쓰기보다도 **먼저** 떠나는 페이지의 살아 있는 앱을 해체한다.
- `rerun()` — swap된 문서를 살아나게 한다. rejection은 폴백 사다리를 탄다.
- `select(doc)` — 선택. 가져온 문서에서 조각들을 추출한다. 기본값은
  `#lagrange-page-data`(payload)와 `#app`(markup) — 문서 셸의 형태 — 를 읽는다.
- `applyMeta(doc)` — 선택. 기본값은 가져온 문서에서 `document.title`, `<html lang>`, meta
  description을 쓴다. 옛 페이지의 탭 제목과 언어를 남겨 두는 소프트 내비게이션은 결함이다(이
  기본값이 닫는 lagrange #224의 잔여물).
- `onPush()` — 선택. 기본값은 새 내비게이션에서 뷰포트를 맨 위로 스크롤한다(뒤로/앞으로 항목은
  브라우저의 `scrollRestoration`을 통해 각자의 스크롤 위치를 복원한다).
- `options.documentSuffix` — 소프트 내비게이션 가능한 pathname 접미사, 기본 `".html"`.

`navigateTo(href)`는 프로그램적 진입점이다(사이드바 링크, 로케일 선택기): 설치 전에는
`location.assign`을 타고, 설치 후에는 클릭과 같은 파이프라인을 실행한다. 가로채기는 수식 키
클릭, 비주 버튼, `target` != `_self`, `download` 링크, **프래그먼트를 가진 모든 대상**
(pushState 커밋은 프래그먼트 스크롤을 전달할 수 없다 — 브라우저의 hash-jump는 실제
내비게이션에서만 돈다. 그래서 프래그먼트 링크는 완전한 내비게이션을 타고, 스크롤은 네이티브로
처리된다), 교차 오리진 / 비문서 href를 제외한다.

파이프라인은 설치 시 런타임 레지스트리(`readHkRuntime("softNavigation")`)에 자신을 보고하고,
모든 소프트 내비게이션과 모든 완전한 내비게이션 폴백마다 펄스를 보내므로, 현장 발생 횟수를
셀 수 있다.

## 동작하는 예제

기본 형태들은 export되므로 호스트는 문서 셸 선택자를 다시 쓰는 대신 그것들을 재사용할 수 있다.
카드는 마운트 시 작은 샘플 문서를 파싱하고 `defaultSelect`가 추출하는 것을 보여 준다:
`#lagrange-page-data`의 payload JSON과 `#app` 안의 markup이다.

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

어느 노드라도 없는 문서는 `defaultSelect`가 `null`을 반환하게 만들고, 파이프라인은 그것을
페이지를 렌더링할 수 없는 호스트로 취급해 내비게이션을 완전한 내비게이션 폴백으로 넘긴다.
`doc` 인자는 파이프라인이 이미 가져온 파싱된 대상 문서다 — 콜백은 결코 가져오지 않는다.

문서화된 셸은 부팅 시 파이프라인을 설치한다; 라이브 카드는 `installSoftNavigation`을 다시
호출해서는 안 된다(두 번째 설치는 경고하고 첫 번째 호스트를 유지한다). `navigateTo`는 설치된
셸이 노출하는 프로그램적 진입점이고, 아래 버튼은 문서 셸 자신의 설치를 이용해 다른 페이지로
제자리 점프한다.

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

클릭은 이 페이지를 떠난다: 문서 셸이 이미 컨텍스트를 설치했으므로 `navigateTo`는 `location`을
할당하는 대신 그 fetch, swap, 커밋 순서를 탄다. 아직 라우터를 설치하지 않은 호스트에서는 같은
호출이 `location.assign`으로 폴백하며, 그것이 위 사다리의 첫 칸이다.

## 누가 소비하는가

- **lagrange 문서 셸** — `applyPayload`/`applyMarkup`을 `#lagrange-page-data` 스크립트 태그와
  `#app` 마운트 포인트에, `rerun`을 페이지 셋업에 배선하고, 사이드바와 로케일 선택기를 위해
  `navigateTo`를 import한다. 자체 fetch/swap 코드는 전혀 들고 있지 않다.
- **앞으로의 어떤 MPA 호스트** — 같은 모듈 스코프 파이프라인을 import하면 같은 폴백 사다리,
  같은 커밋 순서, 같은 가로채기 게이트를 지닌다.

## 여기에 속하지 않는 것

사이트 내 점프를 위해 `fetch` + `innerHTML` swap + `history.pushState`를 직접 import하는 호스트는
라우터의 분기다: 런타임이 이미 처리하는 VT 순서, 낡은 내비게이션 버리기, 폴백 사다리를 다시
배우고, 호출자가 늘 때마다 죽은 페이지 결함을 재무장한다. 예외는 bundle에 도달할 수 없는 호스트
경계 — 그리고 그 경우에도 계약을 큰 소리로 복사한다.

## 관련 페이지

- [개요](./overview.md) — 섹션 지도와 부팅 순서 체크리스트.
- [클립보드: 패밀리 유일의 컨텍스트](./clipboard.md) — 같은 단계에 옮겨 온 자매 MPA 컨텍스트.
- [페이스 셸](../components/face-shell.md) — 호스트 select가 바꾸는 마운트 포인트를 가진 셸.
- [페이지 크롬: 액션 바 문법](../design/page-chrome.md) — 소프트 내비게이션이 일관되게 유지해야
  하는 페이지 크롬.
