# 개요

hikari 런타임은 작은 공유 컨텍스트 묶음을 제공한다: 모듈 스코프 싱글턴,
provide/inject 저장소, 문서 수준 설치 훅, 그리고 그것들을 보관하는 레지스트리다. 이것들은
표면이 다른 표면과 공유하는 상태이며, prop을 계속 아래로 내려 보내거나 사설 사본을
구독하는 대신 쓰인다. 이 섹션은 그 컨텍스트들의 지도다; 섹션의 다른 모든 페이지는
컨텍스트 하나를 처음부터 끝까지 소유한다.

## 네 가지 형태

컨텍스트는 네 가지 형태 중 하나이고, 형태가 누가 그것을 소유할 수 있는지 정한다:

- **provide/inject 컨텍스트** — 컴포넌트가 setup에서 제공하고 후손이 `use*` hook으로 읽는
  `InjectionKey`. 스크롤 스코프, 스크롤 창, 스크롤 진행 레지스트라, 액션 바, 메뉴 그룹 상태,
  컨텍스트 메뉴, 두 연결 탐침이 여기 산다. 한 페이지의 서로 독립된 두 셸은 이 중 어느 것도
  공유하지 않는다.
- **설치 훅** — 문서나 앱에 한 번 설치하고 해제자를 반환하는 진입점: 툴팁과 터치 힌트
  브리지, 이미지 폴백, 탭 하이라이트, 히스토리와 내비게이션 안전망, 소프트 내비게이션,
  오류 보고, reduced-motion 래치. 페이지를 한 번 패치하거나 관찰하며, 두 번 설치해도 무해하다.
- **모듈 수준 반응형 싱글턴** — 제공자 없이 export된 함수를 통해 모든 소비자가 도달하는
  페이지 전체 저장소: i18n, 테마, 폰트, 클립보드 허브, 링크 코디네이터, 토스트 패밀리,
  스케줄러들, 페이지 생명주기.
- **레지스트리와 호스트 공유 테이블** — 모듈 수준 Map과, 컨텍스트 자체를 나열하는 런타임
  레지스트리: 테마 토큰 그룹, 데코와 셰이더 프리셋, 배경화면 표면 소스, 아이콘 팩, 메시징
  트랜스포트, 그리고 컨텍스트들의 컨텍스트(`reportHkRuntime`과 그 리더들).

## 런타임 레지스트리: 컨텍스트들의 컨텍스트

모든 모듈 수준 컨텍스트는 처음 설치되거나, 처음 사용되거나, import되는 순간 하나의
레지스트리에 스스로 보고한다: id, kind(`context`, `hook`, `bus`, `plugin`), 설명, 등록과
펄스 타임스탬프, 살아 있는 `read()` 스냅샷, 선택적 `write()` 면. 각 서브시스템의 등록 API는
바뀌지 않았다 — 보고는 내부 부수 효과다 — 그래서 레지스트리는 어떤 컨텍스트가 살아 있고
무엇을 지니는지 한곳에서 답한다.

`useHkRegistry()`는 반응형 `entries` 목록을 저수준 헬퍼들과 함께 반환한다:
`listHkRuntime()`(순수 상태 클론), `getHkRuntimeEntry(id)`, `readHkRuntime(id)`(import하지
않고도 다른 서브시스템의 살아 있는 상태), `writeHkRuntime(id, op)`(플러그인 방식으로 조종),
`hkRuntimeSnapshot()`(JSON 안전 전체 덤프), 그리고 컨텍스트 자신을 위한
`reportHkRuntime(id, report)`. 아래 예제는 `useToast()`를 호출해 지연 등록되는 토스트
컨텍스트가 읽기 전에 존재하게 만든 다음, 이 실행 중 페이지의 레지스트리가 지닌 것을
나열한다.

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

이 표는 고정 픽스처가 아니라 살아 있는 레지스트리다: 문서 셸이 이미 설치한 컨텍스트들이
진짜 id와 펄스 수와 함께 나타나고, 이 섹션에서 서브시스템을 등록하는 다른 어떤 데모도
여기에 행을 하나 더한다.

## provide/inject 예제: 메뉴 그룹 상태

사이드바 그룹 접힘은 가장 작은 provide/inject 컨텍스트다. `HkFaceShell`은 조건 없이
`provideMenuGroupState()`를 호출하고; `HkSidebar`는 그것을 주입하며, 셸 밖에 있을 때는
스스로 하나를 제공하고; `HkMenu`는 그것을 읽어 레일 크로스페이드 재마운트를 넘어 그룹
접힘을 유지한다. 사이드바 슬롯을 소유하고 그 안에 자기 콘텐츠를 쓰는 호스트는 자기 setup
수준에서 사슬을 시작해야 한다. 슬롯 콘텐츠의 부모는 셸이 아니라 호스트이기 때문이다.
위에 저장소가 없으면 `useMenuGroupState()`는 `null`을 반환한다.

예제는 한 컴포넌트 setup에서 저장소를 제공하고 자식에서 그것을 읽는다; 버튼들은 사용자의
의사를 그 저장소에 기록하며, `HkMenu`가 사이드바 레일 뒤집기를 넘어 유지하는 바로 그
접힘이다.

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

판독자는 `members = undefined`에서 시작하며, 이는 건드리지 않은 상태를 뜻한다: 버튼 중
하나가 쓰기 전까지 접힘은 없고, 저장소는 레일 뒤집기가 마운트하는 모든 세대에 대해 하나의
객체다.

## 인덱스

모든 컨텍스트에는 정확히 하나의 소유 페이지가 있다. 표는 컨텍스트를 그 페이지에
매핑한다; 이 섹션 밖을 가리키는 행들은 문법이 이미 다른 곳에 집이 있어 여기서 복사하지
않는 컨텍스트들이다.

| 컨텍스트 | 소유 페이지 |
| --- | --- |
| 스크롤 스코프, 중재자, 스크롤 창 | [스크롤: 하나의 스코프, 하나의 중재자](./scroll.md) |
| 클립보드 허브와 복사 계약 | [클립보드: 패밀리 유일의 컨텍스트](./clipboard.md) |
| MPA 호스트의 소프트 내비게이션 | [소프트 내비게이션: 패밀리 유일의 라우터 컨텍스트](./soft-navigation.md) |
| i18n 싱글턴과 로케일 카탈로그 | [i18n: 로케일 컨텍스트](./i18n.md) |
| 테마, 폰트, 배경화면, 그리고 테마 레지스트리 | [테마: 문서 컨텍스트와 그 폰트](./theme.md) |
| 토스트 패밀리, 오버레이, 팝업 관리자, 메시징 | [토스트와 오버레이: 피드백 컨텍스트](./toast-and-overlays.md) |
| 프레임, cron, 간격 버스와 페이지 생명주기 | [프레임과 타이머 버스: 공유 스케줄러](./frame-bus.md) |
| 하이퍼링크 코디네이터 | [하이퍼링크: 패밀리 유일의 코디네이터](./hyperlink.md) |
| 액션 바(provide/inject) | [페이지 크롬: 액션 바 문법](../design/page-chrome.md) 및 `useActionBar.ts` |
| 알림 저널 설계 | [알림 센터: 닫힘 문법](../design/notification-center.md) |
| Rust `ThemeProvider`와 `ThemeContext` | [테마 시스템](../system/theme.md) |
| 폰트 토큰 규칙 | [Font Stacks](../guides/fonts.md) |
| Rust i18n과 `use_i18n()` 가이드 | [I18n](../guides/i18n.md) |
| 애니메이션 라이브러리와 프리셋 | [애니메이션 시스템](../guides/01-animation-system.md) 및 [Animation 시스템](../system/animation.md) |
| 컴포넌트별 계약 | 각 컨텍스트 페이지의 소비자 목록이 링크하는 컴포넌트 페이지 |

## 부팅 순서와 호스트 체크리스트

호스트는 공유 컨텍스트를 정해진 순서로 칠한다; 자세한 내용은 각 페이지에 있고, 이것은 요약
체크리스트다:

- 첫 페인트 전에 `initTheme()`과 `initFontContext()`; 호스트가 배경을 원하면 `initWallpaper(...)`.
- 호스트 언어와 자기 네임스페이스를 위해 `setLocale()`과 `mergeMessages()`.
- 문서 브리지 — `installHkTooltipBridge`, `installHkTouchHintBridge`, `installHkImageFallback`,
  `installHkTapHighlight` — 는 문서마다 한 번, 제목이나 이미지를 보여 줄 수 있는 첫 렌더 전에
  설치한다.
- 부팅 시 `useReducedMotion()`을 한 번; 이것은 컴포넌트별 hook이 아니라 래치다.
- MPA 페이지마다 `installSoftNavigation(host, options)`를 한 번, 라우터가 있는 곳에서는
  히스토리와 내비게이션 안전망, `createAuthGuard`와 함께.
- 피드백 호스트를 셸 수준에서 한 번 마운트한다: `<HToast />`, `<HBlockingToast />`,
  `<HEmergencyAlert />`, `<HkScreenIdentifyHost />`, `<HkProgressDialog />`,
  `<HkNotificationBell />`.
- 호스트 저장소를 제공한다: 헤더를 소유한 셸에서 `provideActionBar()`, 호스트가 소유한
  사이드바 슬롯 위에서 `provideMenuGroupState()`, 연결 위젯을 위해 `HK_CONNECTION_PROBE`와
  `HK_ENGINE_HEALTH`, 루트에 `<HkContextMenuProvider>`, 앱 크롬을 위해
  `provideHyperlinkCoordinator(...)`와 `configurePopupInsets(...)`.

## 여기에 속하지 않는 것

이 섹션은 컨텍스트를 인덱싱할 뿐, 컴포넌트 계약이나 액션 바 문법, Rust crate 튜토리얼을
되풀이하지 않는다. 액션 바 슬롯 순서는 [페이지 크롬: 액션 바 문법](../design/page-chrome.md)에
있고, 그 런타임 바이트 `SLOT_RANK`는 `useActionBar.ts`에 있다; 알림 저널 문법은
[알림 센터: 닫힘 문법](../design/notification-center.md)에; Rust 테마 제공자는
[테마 시스템](../system/theme.md)에; 폰트 토큰 규칙은 [Font Stacks](../guides/fonts.md)에;
Rust i18n 가이드는 [I18n](../guides/i18n.md)에; 애니메이션 API와 프리셋은 애니메이션
페이지들에 있다. 컨텍스트가 컴포넌트 표면을 함께 내놓으면, props와 slots는 그 컴포넌트
페이지가 소유하고 컨텍스트 페이지는 복사하는 대신 그것을 링크한다.

## 관련 페이지

- [페이지 크롬: 액션 바 문법](../design/page-chrome.md) — 액션 바 컨텍스트 문법과 슬롯
  소유자.
- [알림 센터: 닫힘 문법](../design/notification-center.md) — 알림 저널 설계의 소유자.
- [테마 시스템](../system/theme.md) — Rust 테마 crate의 제공자와 토큰.
- [Font Stacks](../guides/fonts.md) — 세 폰트 토큰의 역할.
- [I18n](../guides/i18n.md) — Rust i18n 가이드.
- [애니메이션 시스템](../guides/01-animation-system.md) 및 [Animation 시스템](../system/animation.md) —
  애니메이션 라이브러리와 그 프리셋.
- [페이스 셸](../components/face-shell.md)과 [관리자 셸](../components/admin-shell.md) —
  스크롤 스코프, 메뉴 그룹 상태, 액션 바를 제공하는 셸들.
