# 스크롤: 하나의 스코프, 하나의 중재자

조합된 뷰는 독립된 스크롤 상자의 더미가 아니라 하나의 표면으로 스크롤한다: 포인터 아래의
스크롤러가 먼저 가고, 그 끝을 지나는 제스처는 같은 이벤트에서 primary 뷰포트에 착지한다.
hikari는 그 중재를 하나의 컨텍스트 — `provideScrollScope`와 그 중재자 — 로 소유하며,
조합된 뷰의 모든 스크롤 영역은 각자의 `overflow-y: auto`로 페이지와 싸우는 대신 그것에
합류한다. 대체된 primary 우선 판정(#1791)은 죽었다: 2026-12-28부터 포인터 아래의 panel이
범위가 남아 있는 동안 제스처를 가져간다.

## 컨텍스트

`provideScrollScope({ id?, root? })`는 스크롤 표면을 소유하는 뷰의 setup에서 한 번
호출된다(`HkFaceShell`은 document 모드에서 자기 셸 루트를 위해 그것을 호출한다; stage 모드는
아무것도 제공하지 않는데, 각 face가 자기 스크롤을 소유하기 때문이다). 그것은 하나의
`ScrollScope`를 제공한다: `HTMLElement -> role`의 읽기 전용 레지스트리, `primary` ref(가장
최근의 살아 있는 primary 등록이 자동으로 채운다), `register(el, role)`(호출한 effect 스코프가
죽을 때 자동으로 등록 해제된다), 그리고 직렬화 가능한 `debugState()`. `root` 옵션은 ref를 읽는
getter다: capture 단계의 non-passive 휠 리스너가 그 요소에 설치되어 함께 옮겨 가므로, 템플릿
ref가 setup 이후에 풀릴 수 있다. `useScrollScope()`는 가장 가까운 스코프 또는 `null`을
반환한다; 컴포넌트 인스턴스 밖에서 경고하지 않는다.

세 가지 역할이 있다: `primary`는 뷰의 주요 내용 뷰포트이자 릴레이 대상이고, `panel`은
포인터가 중재하는 측면 영역이며, `overlay`는 나머지 전부(팝오버, 셀렉트, 모달, 테이블)다 —
오버레이 스크롤바 엔진이 자동으로 등록하며 결코 중재되지 않는다.
`installScrollScopeArbitration(root, scope)`는 얇은 DOM 셸이고;
`arbitrateWheel(registry, primary, event)`는 레지스트리 스냅샷과 이벤트 숫자에 대한 순수
결정이라 결정 표는 DOM 이벤트 없이 단위 테스트할 수 있다. `wheelDeltaPixels(event, pagePx)`는
휠 델타를 정규화하며(라인 모드는 `SCROLL_WHEEL_LINE_PX`를 곱한다), 스크롤된 거리에만 먹이고
결정에는 결코 쓰이지 않는다.

## 중재자 결정표

첫 번째로 걸리는 항목이 이기고, 모든 native 판정은 브라우저를 그대로 둔다:

- ctrl 또는 meta가 눌림 → native(브라우저 확대/축소 조합).
- `deltaY`가 0이거나 `|deltaX|`가 `|deltaY|`를 지배 → native(가로 의도; 세로 지배
  제스처만 중재된다).
- `composedPath()`에 등록된 요소가 없음 → native.
- 가장 깊은 히트의 역할이 `panel`이 아님 → native(`primary`와 `overlay`는 이미 포인터의
  최선 의도다).
- panel이 제스처 방향으로 소진됨(최대 0.5px 이동) → primary에 범위가 있으면 **변환된 거리
  전체**가 primary로 간다; 쓸 만한 primary가 없으면 panel이 이벤트를 네이티브로 유지한다.
- panel에 여유가 있음 → panel이 **먼저** 가고, 제스처 거리를 남은 범위로 클램프한 만큼
  구동하며, 잔량은 **같은** 이벤트에서 primary로 릴레이된다.

## 오버레이 엔진, 스크롤 창, 레지스트라

`HkScrollContainer`는 스크롤러를 만드는 표준 방식이고, 그 `scopeRole` prop은 역할을 오버레이
엔진 attach에 전달한다: `HkFaceShell`은 document 모드 내용 뷰포트를 위해 `primary`를,
`HkSidebar`는 `panel`을 넘기고, `scopeRole`을 생략하면 `overlay`가 기본값이다. 스코프를
무시하는 뷰도 안전하다: `attachOverlayScrollbars`는 자기가 붙는 모든 뷰포트를 `overlay`로
등록하므로, 어떤 스크롤 영역이든 원칙적으로 중재되지 않더라도 컨텍스트에 매달려 있다.

스크롤 창은 `HkScrollContainer mode="windowed"`의 가상화 컨텍스트다: 자식 트리를 위해
`provideScrollWindow(viewportRef, overscanScreens)`를 호출하고, `HkWindowedItem`이
`useScrollWindow()`로 그것을 주입한다(윈도 컨테이너 밖에서는 `null`을 반환한다). 두 함수는
루트 배럴이 아니라 `@celestia-island/hikari/runtime`에 산다. 스크롤 진행 레지스트라는 세 번째
스크롤 컨텍스트다: `HK_SCROLL_PROGRESS_REGISTRAR`는 `HkScrollProgressDock`이 제공하고
`HkTable`과 `HkCardList`가 주입한다; dock은 컨테이너 뷰포트와 호스트 키도 주입하며,
`HkFaceShell`은 `ALLOWED` 키(그 `scrollProgress` prop)로 기능을 여닫는다.

## 동작하는 예제: 하나의 스코프, 두 개의 스크롤러

이 카드는 래퍼 요소 위에 자신의 스코프를 제공하고 그 안에 panel 하나와 primary 하나를
넣는다. 포인터를 왼쪽 창 위에 두고 스크롤해 보라: panel은 범위가 있는 동안 제스처를 소비하고,
panel이 끝에 닿으면 같은 제스처가 primary로 이어진다 — 경계에서 여분의 한 칸도 잃지 않는다.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

각 창은 자기 오버레이 스크롤바와 자기 키보드 스크롤을 유지한다; 중재자는 휠 이벤트가 어디에
착지하는지만 바꾼다. 스코프는 `primary`를 마지막으로 살아 있는 primary 등록에서 읽으므로,
두 역할은 DOM 순서에 묶이지 않는다.

## 동작하는 예제: 윈도 행

같은 컨테이너가 `windowed` 모드일 때 스크롤 윈도 컨텍스트를 제공한다; 각 `HkWindowedItem`은
뷰포트에 overscan 버퍼를 더한 범위 안에서만 실제 콘텐츠를 렌더링하고, 나머지 위치에는 측정된
플레이스홀더를 렌더링한다. 먼 행들이 사라진 콘텐츠가 아니라 플레이스홀더이므로 이백 행도
값싸게 유지된다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

윈도 밖의 행들은 한 번 측정될 때까지 추정 높이의 플레이스홀더를 렌더링한다; 컨테이너는
측정 후 타이머가 아니라 `onceFrame`을 통해 그 실제 높이를 배운다.

## 누가 소비하는가

- **셸** — `HkFaceShell`은 document 모드에서 스코프를 제공하고 셸 루트에 중재자를 설치한다;
  `HkAdminShell`은 그것을 합성하고 같은 컨텍스트를 물려받는다.
- **스크롤하는 컴포넌트** — `HkScrollContainer`, `HkSidebar`, `HkDrawer`, `HkModal`,
  `HkPopover`, `HkSelectPanel`, `HkTable`, `HkMasterDetail`, `HkNotificationBell`,
  `HkSearchTrigger`, `HkMarkdownEditor`, `HkMarkdownRenderer`, `HkTemplateField`,
  `HkErrorLanding`이 `useScrollScope`를 읽는다.
- **윈도 패밀리** — `HkWindowedItem`이 스크롤 창을 주입한다; 창 자체는 `windowed` 모드의
  `HkScrollContainer`가 제공한다.
- **스크롤 진행 dock** — `HkScrollProgressDock`이 레지스트라를 제공한다; `HkTable`과
  `HkCardList`가 그것을 주입하고 자기 행 지오메트리를 보고한다.
- **하류 호스트** — lagrange와 chest는 `useScrollScope`를 직접 호출하지 않고 `HkFaceShell`을
  통해 스코프를 물려받는다.

## 여기에 속하지 않는 것

어느 창이 스크롤될지 결정하려고 자기 문서 수준 휠 리스너를 추가하는 호스트는 중재자의
분기다: 포인터 우선 판정, 엡실론 범위 검사, 같은 이벤트 릴레이를 다시 배우며, 한 페이지의
두 중재자는 서로 싸운다. 중재되어서는 안 되는 창은 그냥 `overlay`로 남으면 된다 — 오버레이
스크롤바가 이미 그것을 등록한다. 이 컨텍스트의 Rust 미러는 아직 없다: Rust의 `face_shell.rs`는
스크롤 스코프를 Vue 전용으로 명시적으로 선언하며, 미러에는 tairitsu 레지스트리와 휠 훅
작업이 필요하다; 그것이 착지하기 전에는 Rust 펜스를 약속하지 마라.

## 관련 페이지

- [스크롤 컨테이너](../components/scroll-container.md) — 스코프의 컴포넌트 표면, `scopeRole`,
  `mode`, 오버레이 크롬 포함.
- [윈도 항목](../components/windowed-item.md) — 윈도 컨텍스트의 한 행.
- [스크롤 진행 도크](../components/scroll-progress-dock.md) — 레지스트라 제공자와 그 점프 표면.
- [사이드바](../components/sidebar.md) — `panel` 등록.
- [페이스 셸](../components/face-shell.md) — 스코프를 제공하고 중재자를 설치하는 문서 소유자.
- [페이지 크롬: 액션 바 문법](../design/page-chrome.md) — 스크롤 컨텍스트가 사는 셸 문법.
