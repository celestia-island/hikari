# 클립보드: 패밀리 유일의 컨텍스트

클립보드 쓰기는 착지했거나, 그렇지 않거나 둘 중 하나다 — 피드백은 어느 쪽인지
정직하게 말해야 한다. 패밀리에는 **하나**의 클립보드 컨텍스트만 있다: hikari의
clipboard hub. 모든 복사 경로 — Vue hooks, DOM 위임 문서 셸, 내장 런타임 — 는
이것을 통해 쓰고, 그 history를 공유하며, 각자의 `navigator.clipboard` /
`execCommand` 시퀀스를 결군 만들지 않는다.

## 정직한 쓰기 계약

쓰기는 **착지가 검증된** 경우에만 성공을 보고한다:

- `navigator.clipboard.writeText`는 반드시 기다린다. promise가 이행된다는 것은
  브라우저 자신이 클립보드에 텍스트가 실렸음을 인정한 것이다.
- 비 secure 컨텍스트에서는 textarea + `execCommand("copy")` 폴백으로 가며,
  `execCommand`가 반환하는 FALSE는 실패로 읽는다.

이 계약이 근절하는 결함 — 재발을 허용하지 않는 형태: 아무것도 기다리지 않고
true를 반환하는 fire-and-forget 쓰기(`writeText(text).catch(() => {});
return true`)와 falsy 반환을 무시하는 폴백. 둘 다 실제로 출하된 적이 있다 —
lagrange의 `lagrangeCopy`는 거부된 쓰기에 몇 달을 성공을 보고했고, hikari 자체의
폴백도 #409 전까지 같았다. 한 번도 바뀌지 않은 클립보드에 "복사됨" 토스트를
띄우는 것은 독자가 근거로 삼아 행동하는 거짓말이며, 다시는 출하하지 않는다.

동기 bool의 한계: 이후 결과를 실을 수 없는 시그니처의 슬롯(tairitsu 경계의
`ClipboardOps::copy_to_clipboard -> bool`)은 비동기 쓰기에 대해 정직할 수
없다 — 거기서 `true`는 "브라우저에 넘겼다"로 한정되며, 슬롯 문서에 명시한다.
새 계약은 모두 비동기 형태를 취한다.

## 유일한 컨텍스트

`getClipboardHub()`는 bundle 내 모든 호출자가 공유하는 모듈 스코프 싱글턴이다:

- `copy(text, { source, record })` — 유일한 쓰기 시퀀스. 호출별 history 옵션을
  붙일 수 있다.
- `history()` — 확인된 쓰기, 최신 순. 링 버퍼(기본 50)에 `{ text, at, source }`.
  연속 중복은 접는다(최신 타임스탬프가 이긴다). 실패한 쓰기는 결코 기록하지
  않는다.
- `configureClipboardHub({ historyLimit, recordHistory })` — 페이지 전체
  노브. `recordHistory: false`는 기록 자체를 끈다: 클립보드 내용이 메모리에
  남기에 값어치가 없을 만큼 민감한 페이지에서, 쓰는 쪽이 각자 결정해서는 안 된다.
  `historyLimit`을 0으로 하는 것은 같은 의미의 전역 스위치다 — 호출별
  `record: true`로는 우회할 수 없다.
- `subscribe(listener)` — 확인된 쓰기와 클리어 때마다 통지된다. 호스트는
  "무엇을 복사했는지" UI를 폴링 없이 내놓을 수 있다.
- `clearHistory()` — 기록된 모든 항목을 지운다.
- `writeClipboardText(text)` — history를 건드리지 않는 벌거벗은 쓰기 시퀀스(테스트와, history가 정말 불필요한 드문 호출자에게 export).
- `clipboardHubConfig()` — 현재 활성 설정의 읽기 전용 뷰.

## 누가 소비하는가

- **Vue 호스트** — `useClipboard` / `useClipboardWithToast`는 내부에서 hub에
  위임한다. hooks의 공개 면은 변하지 않으므로, 기존 소비자는 편집 없이
  history와 정직한 쓰기를 물려받는다.
- **비 Vue 소비자** — `getClipboardHub`를 직접 import하면 페이지 위 모든 Vue
  hook과 같은 인스턴스를 얻는다: 하나의 history, 하나의 쓰기 시퀀스.
  (lagrange 문서 셸의 DOM 위임 핸들러는 `useClipboardWithToast` hook — 그
  배후에 hub — 를 통해 같은 싱글턴에 도달한다. 호스트는 어느 문으로든 들어올
  수 있다.)
- **내장 vanilla 런타임**(bundle을 import할 수 없는 inline 스크립트) — 같은
  쓰기 시퀀스와 같은 계약을 내장하고, 분기는 양쪽 끝에 적는다(lagrange의
  `src/comments/clipboard.ts` 참조).

## 여기에 속하지 않는 것

`navigator.clipboard.writeText`나 `document.execCommand("copy")`를 직접 import
하는 호스트는 쓰기 경로의 분기다: hub가 이미 처리하는 브라우저 기이함을 다시
배우고, history를 우회하며, 호출자가 늘 때마다 가짜 성공 결함을 재무장한다.
예외는 bundle에 도달할 수 없는 호스트 경계(앞서의 내장 런타임 경우) — 그 경우에도
계약을 큰 소리로 복사한다.
