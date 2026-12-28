# 클립보드: 패밀리 유일의 컨텍스트

클립보드 쓰기는 착지했거나 그렇지 않거나 둘 중 하나이며 — 피드백은 어느 쪽인지 말해야
한다. 패밀리에는 **하나**의 클립보드 컨텍스트만 있다: hikari의 클립보드 허브. 모든 복사
경로 — Vue hooks, DOM 위임 문서 셸, 내장 런타임 — 는 이것을 통해 쓰고, 그 히스토리를
공유하며, 각자의 `navigator.clipboard` / `execCommand` 시퀀스를 결코 만들지 않는다.

## 정직한 쓰기 계약

쓰기는 **착지가 검증된** 경우에만 성공을 보고한다:

- `navigator.clipboard.writeText`는 반드시 기다린다. promise가 이행된다는 것은
  브라우저 자신이 클립보드에 이제 그 텍스트가 실렸음을 인정한 것이다.
- 비 secure 컨텍스트에서는 textarea + `execCommand("copy")` 폴백이 돌고,
  `execCommand`가 반환하는 FALSE는 실패로 읽는다.

이 계약이 근절하는 결함 — 재발을 허용하지 않는 형태: 아무것도 기다리지 않고 true를
반환하는 fire-and-forget 쓰기(`writeText(text).catch(() => {}); return true`)와 falsy
반환을 무시하는 폴백. 둘 다 실제로 출하된 적이 있다 — lagrange의 `lagrangeCopy`는 거부된
쓰기에 몇 달을 성공을 보고했고, hikari 자체의 폴백도 #409 전까지 같았다. 한 번도 바뀌지
않은 클립보드에 "복사됨" 토스트를 띄우는 것은 독자가 근거로 삼아 행동하는 거짓말이며,
다시는 출하하지 않는다.

동기 bool의 한계: 이후 결과를 실을 수 없는 시그니처의 슬롯(tairitsu 경계의
`ClipboardOps::copy_to_clipboard -> bool`)은 비동기 쓰기에 대해 정직할 수 없다 — 거기서
`true`는 "브라우저에 넘겼다"는 뜻이고, 슬롯 문서에 그렇게 적혀 있다. 새 계약은 모두
비동기 형태를 취한다.

## 유일한 컨텍스트

`getClipboardHub()`는 bundle 내 모든 호출자가 공유하는 모듈 스코프 싱글턴이다:

- `copy(text, { source, record })` — 유일한 쓰기 시퀀스에 호출별 히스토리 옵션을 더한다.
- `history()` — 확인된 쓰기, 최신 순: `{ text, at, source }`의 링 버퍼(기본 50).
  연속 중복은 접힌다(최신 타임스탬프가 이긴다). 실패한 쓰기는 결코 기록하지 않는다.
- `configureClipboardHub({ historyLimit, recordHistory })` — 페이지 전체 노브.
  `recordHistory: false`는 기록 자체를 끈다: 클립보드 내용을 메모리에 남기는 것이 옳지
  않을 만큼 민감한 페이지에서는, 그 결정을 쓰는 쪽이 각자 내려서는 안 된다.
  `historyLimit`을 0으로 하는 것은 같은 의미의 전역 스위치다 — 호출별 `record: true`로는
  우회할 수 없다.
- `subscribe(listener)` — 확인된 쓰기와 클리어 때마다 통지되므로, 호스트는 "무엇을
  복사했는지" UI를 폴링 없이 내놓을 수 있다.
- `clearHistory()` — 기록된 모든 항목을 버린다.
- `writeClipboardText(text)` — 히스토리를 건드리지 않는 벌거벗은 쓰기 시퀀스(테스트와, 이
  원시 시퀀스가 정말 필요한 드문 호출자를 위해 export).
- `clipboardHubConfig()` — 현재 활성 설정의 읽기 위주 뷰.

## 동작하는 예제

hook 경로는 모든 Vue 컴포넌트가 쓰는 그 길이다: `useClipboardWithToast`는
`useClipboard`를 감싸고, 쓰기를 허브에 위임하며, 활성 언어로 현지화된 성공 또는 실패
토스트를 띄운다. 아래 카드는 한 줄을 복사하고, 토스트는 그 쓰기가 실제로 착지했는지
활성 언어로 말해 준다.

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

카드 안 어디에서도 `navigator.clipboard`나 `execCommand`를 직접 건드리지 않는다: 허브가
쓰기를 수행하고, 페이지 전체 히스토리에 기록하며, 구독자에게 통지한다.
`useClipboardWithToast`는 호출 지점이 덮어쓰지 않는 한
`hikari::clipboard.copied`와 `hikari::clipboard.copyFailed`에서 두 메시지를 가져온다.

비 Vue 소비자도 같은 인스턴스를 읽는다. 다음 카드는 `getClipboardHub()`를 구독하고 실시간
히스토리와 활성 설정을 어느 쪽도 바꾸지 않은 채 보여 준다; `clipboardHubConfig()`는 페이지
전체 노브의 읽기 위주 복사본이다.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

목록은 페이지 전체 링이므로 문서 셸의 다른 카드에서 일어난 복사도 여기에 나타난다.
`history()`는 확인된 쓰기의 스냅샷을 최신 순으로 반환한다; `false`를 반환한 쓰기는 절대
여기 없고, `clearHistory()`(이 카드가 아니라 호스트가 호출)는 모든 것을 버린다.

## 누가 소비하는가

- **Vue 호스트** — `useClipboard` / `useClipboardWithToast`는 내부에서 허브에 위임한다.
  hooks의 공개 면은 변하지 않으므로, 기존 소비자는 편집 없이 히스토리와 정직한 쓰기를
  물려받는다.
- **비 Vue 소비자** — `getClipboardHub`를 직접 import하면 페이지의 모든 Vue hook과 같은
  인스턴스를 얻는다: 하나의 히스토리, 하나의 쓰기 시퀀스. (lagrange 문서 셸의 DOM 위임
  핸들러는 `useClipboardWithToast` hook — 그 배후에 허브가 있다 — 을 통해 같은 싱글턴에
  도달하므로, 호스트는 어느 문으로든 들어올 수 있다.)
- **내장 vanilla 런타임**(bundle을 import할 수 없는 inline 스크립트) — 같은 계약의 같은
  쓰기 시퀀스를 내장하고, 분기는 양쪽 끝에 문서화한다(lagrange의
  `src/comments/clipboard.ts` 참조).
- **오른쪽 클릭 메뉴** — `clipboardContextMenuDefault`는 클립보드를 지닌 필드의 모듈 수준
  기본 기여다; [컨텍스트 메뉴 프로바이더](../components/context-menu-provider.md) 참조.

## 여기에 속하지 않는 것

`navigator.clipboard.writeText`나 `document.execCommand("copy")`를 직접 import하는 호스트는
쓰기 경로의 분기다: 허브가 이미 처리하는 브라우저 기이함을 다시 배우고, 히스토리를 우회하며,
새 호출자가 늘 때마다 가짜 성공 결함을 재무장한다. 예외는 bundle에 도달할 수 없는 호스트
경계(위의 내장 런타임 경우) — 그리고 그 경우에도 계약을 큰 소리로 복사한다.

## 관련 페이지

- [컨텍스트 메뉴 프로바이더](../components/context-menu-provider.md) — 클립보드의 기본
  오른쪽 클릭 메뉴 기여.
- [토스트](../components/toast.md) — 복사 피드백이 착지하는 렌더러.
- [복사 배지](../components/copy-badge.md) — 이미 이 컨텍스트 위에 올라탄, 바로 쓸 수 있는
  복사 컨트롤.
- [소프트 내비게이션: 패밀리 유일의 라우터 컨텍스트](./soft-navigation.md) — 같은 단계에
  이 섹션으로 옮겨 온 자매 MPA 컨텍스트.
