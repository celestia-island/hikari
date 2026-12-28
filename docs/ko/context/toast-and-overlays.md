# 토스트와 오버레이: 피드백 컨텍스트

피드백 패밀리는 하나의 저널과 하나의 스택 레지스트리를 공유하는 네 모듈 스코프
컨텍스트다: 토스트 저장소, 차단 토스트 게이트, 긴급 경보 밴드, 알림 센터 저널이 무엇이
표시되었는지 기록하고, 팝업 관리자와 오버레이 레지스트리가 모든 팝업이 어떻게 쌓이고 닫히는지
결정한다. 호스트는 각 시각적 절반을 한 번 마운트하고, export된 함수들로 모두를 구동한다;
어떤 표면도 스택, z 순서, 원장의 사설 사본을 소유하지 않는다.

## 토스트 패밀리

`useToast()`는 반응형 슬롯 목록 `toasts`와 `show`, `error`, `success`, `warning`, `info`,
`loading`, `remove`를 반환한다. 푸시는 타입별(또는 명시적 `key`별)로 하나의 슬롯에 모이고,
스택 메시지를 다섯 개로 제한하며, 연속으로 동일한 메시지를 접고, 자동 해제 시계를 다시
시작한다(`TOAST_DURATION`: error와 warning 30초, success와 info 3초, loading은 영원히; 타이머는
`cronBus`에서 돈다). error와 warning 슬롯은 기본으로 저널에 기록되고; `copyable`, `action`,
`journal`은 슬롯별 속성이다. `useBlockingToast()`는 `queue`와 `show`를 반환한다;
`showBlockingToast(message, options)`는 확인 시 `true`로, 취소나 시간 초과 시 `false`로
해소되며, `resolveBlockingToast(id, value)` / `clearBlockingToasts()`가 대기 중인 프롬프트를
정산한다. `useEmergencyAlert()`는 `alerts`, `raise`, `clear`, `snooze`를 반환한다;
`raiseEmergencyAlert({ id, severity, title, ... })`는 스누즈를 되살리지 않고 제자리에서 다시
올리며, 스누즈된 id는 sessionStorage에 지속된다. `useNotificationCenter()`는 저널(`entries`,
`record`, `setState`, `forget`, `markAllRead`, `reset`)을 반환한다; sessionStorage에 100개
항목을 보관하고, 벨을 여는 것이 곧 읽음 영수증이다. 시각적 절반은 `HToast`, `HBlockingToast`,
`HEmergencyAlert`다; 각각 셸 수준에서 한 번 마운트한다. 알림 설계(무엇이 저널에 들어가는지,
보존, 재생, 배치)는 [알림 센터: 닫힘 문법](../design/notification-center.md)에 있다; 이
페이지는 API 모양만 진술한다.

## 오버레이와 팝업 컨텍스트

- **팝업 관리자** — `usePopupManager()`는 `registry`(읽기 전용 map),
  `register(kind, locksScroll?, title?, blocking?, requestClose?)`(반환 `{ id, zIndex }`),
  `setTitle`, `setBlocking`, `unregister`, `closeAbove`를 반환한다. 밴드는 `POPUP_Z_BANDS`에서
  오고 `POPUP_Z_STEP`만큼 계단식이다; 파생 ref `hasLiveWindow`와 `topWindowZ`를 다이얼 크롬이
  읽으며, 관리자는 창이 살아 있는 동안 `<html>`에 `data-hk-window-open`을 게시한다.
- **오버레이 레지스트리** — `useOverlay({ name, group?, onCloseRequested? })`는
  `{ isOpen, open, close, toggle, onUpdate }`를 반환하고 열려 있는 동안 등록된다; `closeAll()`은
  등록된 모든 표면을 닫고 `isOverlayOpen(name)`은 그것들을 조회한다. 항목은 인스턴스별로
  키가 잡히므로, 같은 이름의 두 셀렉트가 서로를 덮어쓸 수 없다.
- **오버레이 루트와 팝업 경계** — Teleport는 `ensureOverlayRoot()`
  (`OVERLAY_ROOT_SELECTOR`, `OVERLAY_Z`)를 대상으로 한다; HUD 레이어는 `#hk-hud-root`를 탄다.
  `/runtime`의 `configurePopupInsets({ top, right, bottom, left } | null)`은 JS 위치 지정
  팝업이 차지할 수 있는 영역을 줄이고, `--hk-popup-inset-*`를 비추며, `popupViewportRect()`에
  먹인다.
- **전역 팝업 슬롯** — `HkPopupSelect`는 모듈 수준의 단일 활성 인스턴스다; `isAnyPopupOpen()`과
  `closeAllPopups()`가 그것을 조회하고 닫는다.
- **메시징** — `useMessaging()`, `registerTransport(transport)`, `registerNativeBridge()`가
  피드백을 내장 `toast` 및 `browser` 트랜스포트와 호스트가 등록한 것들로 라우팅한다; 토스트
  트랜스포트는 토스트 저장소를 통해 밀어 넣는다.
- **화면 식별과 진행 대화 상자** — `showScreenIdentify({ number, name?, durationMs? })`와
  `useScreenIdentify()`가 `HkScreenIdentifyHost`를 구동한다; `/runtime`의
  `showProgressDialog({ title })`는 `HkProgressDialog`의 핸들을 반환한다. 둘 다 런타임
  레지스트리에 보고한다.

## 동작하는 예제: 토스트, 저널, 벨

카드는 error 토스트 하나(기본으로 저널에 기록), success 토스트 하나(저널 없음), 호스트가
저널에 기록한 항목 하나를 밀어 넣은 다음, 토스트 스택과 벨을 마운트한다. error 토스트와
호스트 항목은 벨에 들어가고, success 토스트는 결코 들어가지 않는다.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

error와 그 기록은 벨에 들어간다; success 토스트는 3초 동안 모서리 스택에만 산다. error의 복사
버튼을 누르면 클립보드 허브를 통해 쓰고, 벨을 열면 아무것도 재생하지 않고 모든 항목을 읽음으로
표시한다.

## 동작하는 예제: 팝업 관리자 속의 모달

모달은 열려 있는 동안 스스로 팝업 관리자에 등록하고, 아래의 파생 ref들은 살아 있는 스택을
읽는다: `hasLiveWindow`가 true로 뒤집히고 `topWindowZ`가 창이 차지하는 밴드 슬롯을 가리킨다.
카드는 `usePopupManager().register`를 직접 호출하지 않는다 — `HModal`이 그 등록을 소유한다.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

모달을 열면 창 항목이 등록된다; 그 줄은 `hasLiveWindow=true`로 뒤집히고 `topWindowZ`가 슬롯을
보고한다. ✕, 마스크, Escape로 닫으면 항목이 제거되고 줄은 `false`와 `null`로 돌아간다.

## Rust 측: use_toast와 Toast

Rust 미러는 스레드 로컬 토스트 저장소다: `use_toast()`는 복사 가능한 `ToastStore` 핸들을
반환하며 `success`, `error`, `warning`, `info`, `loading`, `show`, `push`, `remove`, `slots`,
`displayed_message`, `clear`를 지닌다; `Toast { on_copy }`가 스택을 렌더링하고 `ToastItemView`가
한 슬롯을 렌더링한다. 아래 펜스는 두 메시지를 밀어 넣고 스택을 제자리에 렌더링한다 — error
슬롯 하나와 success 슬롯 하나다.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Rust 차이, 소스에 선언됨.** Rust `Toast`는 제자리에 렌더링되고
> (`.hk-toast-container`가 `position: fixed`라 레이아웃을 벗어난다) 오버레이 루트의 스택
> 울타리를 잃는다; crate가 클립보드 연산을 노출하지 않으므로 `on_copy`는 내장 복사 버튼이
> 아니라 호스트의 `Callback<String>`이다. 알림 저널, 긴급 경보, 오버레이와 팝업 컨텍스트,
> 팝업 경계, 메시징은 컴포넌트 crate에 Rust 미러가 없다.

## 여기에 속하지 않는 것

이 페이지는 피드백과 오버레이 컨텍스트의 API 모양을 소유한다; 알림 설계 문법, 보존, 배치
규칙은 [알림 센터: 닫힘 문법](../design/notification-center.md)에 있고, 각 표면의 props와
slots는 해당 컴포넌트 페이지에 있다. 호스트는 이미 스스로 등록하는 컴포넌트를 위해
`usePopupManager().register`를 호출하지 않고, 두 번째 `<HToast />`를 마운트하지 않으며, 자기
팝업을 닫으려는 뜻일 때 `closeAll()`을 호출하지 않는다 — `closeAll()`은 전역 긴급 출구다.

## 관련 페이지

- [알림 센터: 닫힘 문법](../design/notification-center.md) — 알림 저널 설계의 소유자.
- [토스트](../components/toast.md) — 이 카드들 옆에 앉은 일시적 스택.
- [차단 토스트](../components/blocking-toast.md) — 흐름을 막는 게이트.
- [긴급 경보](../components/emergency-alert.md) — 전체 화면을 넘겨받는 표면.
- [모달](../components/modal.md) — 팝업 관리자가 쌓는 창 표면 중 하나.
- [플로팅 레이어](../components/floating-layer.md) — 레지스트리를 읽고 팝업을 올바른 깊이에
  렌더링하는 컴포넌트.
