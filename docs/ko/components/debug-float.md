---
title: 디버그 플로팅 창
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat 디버그 플로팅 창

`HkDebugFloat`는 디버그 표시값 — FPS, 틱 카운터, 캐시 통계 — 이 다른 제품 크롬으로 흘러가지 않도록 상류에서 제공하는 패널 독립적인 자리입니다. 호스트가 **한 번** 마운트하는 뷰포트 고정 창이고, 기본 슬롯을 통해 임의의 콘텐츠를 받으며 `<body>`로 직접 텔레포트됩니다.

그 텔레포트 대상은 의도적입니다: 창은 `#hk-overlay-root`가 **아니라** `document.body`로 갑니다. 디버그 오버레이는 기능적 팝업이 아니므로 팝업 매니저의 밴드, 스크롤 잠금, 우리쳐진 쌉킹 공간에 들어가서는 안 되므로 `--hk-z-debug-float`(기본 80000)에 칠해지고, 모든 콘텐츠 크롬 단계 위이며 오버레이 루트의 90000 보다는 엄격히 아래입니다. 사용자가 여는 모든 모달, 토스트, 툴팁은 여전히 이것보다 우선합니다.

- **DebugFloat는 Vue 전용입니다.** Rust 쌍이 없습니다: `packages/components/src`에는 `DebugFloat` `#[component]`도 없고 prelude에도 `DebugFloatProps`가 없습니다. 디버그 HUD가 필요한 wasip2 호스트는 자기 고정 패널을 직접 만듭니다 — 이 컴포넌트의 핵심은 포인터와 뷰포트 동작(드래그, 호버 양보, 클릭 통과)이고 서버 쪽 스냅샷으로는 표현할 수 없습니다.
- 역할, 브레드크럼, 스크롤 잠금을 가져야 하는 **기능적** 팝업은 `Popover` / `Modal`이고 그들은 `#hk-overlay-root`에 속합니다.
- 페이지나 캔버스 위에 걸리며 제품 크롬의 일부인 독은 `DockBar`입니다. 디버그 표시값은 완전히 사라질 수 있어야 합니다.
- 장문 로그는 [LogWindow](./log-window.md)에 속합니다. 이 창은 몇 개의 실시간 숫자를 위한 것입니다.

## 임포트

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

배럴은 컴포넌트를 `HkDebugFloat`로 내보내고, 그것이 사용하는 세 타입도 함께 내보냅니다: `HkDebugFloatCorner`(고정 모서리), `HkDebugFloatSection`(`{ key, label }`), `HkDebugFloatPersisted`(localStorage 레코드). 이 페이지에 `rust` 행이 없는 이유는 Rust 쪽에서 임포트할 것이 없기 때문입니다.

## 크롬, 모서리, 너비

`chrome`은 창의 스킨을 고릅니다. `"header"`(기본값)는 전통적인 제목 표시줄입니다: 제목 span을 가진 드래그 손잡이와, `closable={false}`가 아니면 닫기 ×입니다. `"none"`은 발가지 HUD입니다 — 제목 표시줄이 전혀 없고 본문 전체가 드래그 손잡이이며, 닫기 컨트롤과 섹션 칩이 창 모서리에 고정된 호버 표시 오버레이로 옮겨갑니다.

`position`은 창을 뷰포트 모서리(`bottom-right`가 기본값)에 고정하고 `offset` px의 여백을 둘며, `width`는 px 숫자(기본 280) 또는 문자열 `"auto"`입니다. `"auto"`는 `max-content`로 콘텐츠에 맞추어 크기를 정하고 뷰포트 가드를 두므로, 긴 고정폭 줄 — GPU 어댑터 문자열, 전체 백분위 목록 — 이 자리에 잘리지 않습니다.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

창은 `<body>`로 텔레포트되므로 미리보기에서는 카드 안에 인라인으로 들어가는 대신 *미리보기 프레임의* 뷰포트 모서리에 고정된 채로 보입니다 — 이는 레이아웃이 깨진 것이 아니라 컴포넌트가 설계대로 동작하는 것입니다. `persistKey`가 설정되었다면 닫으면서 지속 레코드와 함께 사라집니다.

## 호버 양보, 드래그, 클릭 통과 잠금

창에 호버하면 `hoverOpacity`(기본 0.45, 약 150ms의 투명도 전환)로 흐려져서 아래 페이지가 읽힐 수 있게 되고, 벗어나면 전체 투명도가 되돌아옵니다. 드래그하는 동안은 불투명을 유지합니다 — 잡는 중에 흐려지면 손이 잡은 것이 가려져 버리기 때문입니다. 페이드는 내부 `[data-el="fade"]` 카드에 붙어 있고 루트에는 붙지 않으므로, 그 하위 트리 밖의 호버 크롬은 내용이 어두워지는 동안에도 읽힐 수 있습니다.

드래그는 포인터 캐프처되고 뷰포트로 클램프되며(`clampDebugFloatPosition`), `button`, `a`, `input`, `select`, `textarea` 위의 누름은 드래그를 절대 시작하지 않습니다. 잡은 위치는 창 자체 스타일에 지속되어 모서리 고정을 완전히 덮어씁니다.

`interactive={false}`는 클릭 통과 잠금입니다: 창은 자체의 모든 포인터 어포던스 — 호버 양보, 드래그, 닫기, 오버레이 표시 — 를 정지하고 `pointer-events: none`을 칠하므로 포인터가 그것이 측정하는 페이지로 통과합니다. 호스트가 `data-hk-debug-float-pointer`로 표시한 하위 트리는 `pointer-events: auto`를 유지하므로, 잠긴 HUD 안에서 하나의 잠금 해제 컨트롤만 활성으로 남습니다.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

위의 제목 없는 HUD는 잠금 패턴의 두 쪽을 모두 보여 줍니다: 창 자체는 발가지 본문(제목 표시줄 없음, 어디든 드래그 가능)이고, `data-hk-debug-float-pointer`로 표시된 하나의 `<button>`은 나중에 호스트가 자기 상태에서 `interactive`를 false로 바꿀 때도 클릭 가능한 컨트롤입니다. `width="auto"`는 자리를 가장 긴 줄에 맞추는 크기로 만듭니다.

## 섹션, 지속성, 닫기

`sections`(`{ key, label }[]`)를 전달하면 본문이 기본 슬롯에서 섹션마다 같은 키의 슬롯으로 바뀌고, 모든 섹션에 호버 크롬에서 `aria-pressed`를 가진 토글 칩이 생깁니다. 슬롯이 없는 섹션은 아무것도 렌더링하지 않으므로(빈 래퍼가 아닙니다) 칩 목록과 렌더링된 목록이 달라질 수 있습니다. 표시 여부는 `visibleSections`(**보이는** 키 목록)와 `update:visibleSections`로 제어할 수 있습니다. 비제어 상태에서는 내부 상태를 **숨겨진** 키로 관리하고, 토글은 섹션 순서대로 다시 쓰므로서 지속성이 결정론적으로 유지됩니다.

`persistKey`가 있으면 열림 상태, 드래그된 위치, 숨겨진 섹션이 `localStorage`의 `hk-debug-float:<persistKey>` 아래에서 왕복되고 재마운트 시 복원됩니다. 지속 레코드가 숨겨진 키를 저장하므로, 나중에 `sections`에 추가된 섹션은 기본적으로 보이는 상태가 됩니다. `open`은 `v-model:open`이 가능하고, `defaultOpen`을 쓸 때는 지속된 값이 우선합니다.

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

여기서 `visibleSections`는 제어되며 `["perf"]`로 시작하므로 Perf 칩만 눌린 상태이고 그 슬롯만 칠해집니다. "Cache"를 누르면 prop을 바꾸지 않고 다음 도출 목록을 발생시킵니다. `v-model`을 뒤집으면 같은 토글이 `hk-debug-float:docs-example` 아래에 지속됩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## 접근성

- 창은 `aria-label`로 이름 붙은 `role="group"`이고 그 값은 `title` prop 또는 현지화된 "DEBUG" 폴백입니다. 가드는 역할이 아니라 `aria-label`에 걸리므로 빈 `title`도 엘리먼트에 `role="group"`을 남깁니다. 그러면 창은 **이름 없는 그룹**이 됩니다. 그룹은 랜드마크가 아니고 Tab 정지점도 더하지 않으므로 실질 비용은 작지만, 그래도 제목은 전달하십시오. "DEBUG"는 괜찮은 기본값이고 빈 이름이 더 나은 경우는 없습니다.
- 섹션 칩은 `aria-pressed={on}`을 가진 실제 `<button type="button">`입니다. 눌린 상태를 텍스트에도 쓰지 않으므로 보조 기술은 "Perf, 토글 버튼, 눌림"을 알리고 호스트는 레이블에 상태를 복제할 필요가 없습니다.
- 닫기 컨트롤은 `HIconButton`이고 유일한 이름은 i18n 키 `hikari::alert.close`("닫기")의 `aria-label`이며 글리프는 `aria-hidden`입니다. 제목이 있는 닫기와 없는 닫기가 같은 이름을 공유하므로 둘 이 동시에 나타나지 않고 충돌하지도 않습니다.
- 호버 크롬 — 섹션 칩과 제목 없는 닫기 — 는 호버 중, 드래그 중, 그리고 **키보드 포커스 위듬** 에 나타납니다. 마지막 경우가 포인터 없이도 제목 없는 HUD를 도달 가능하게 유지합니다: Tab으로 창에 들어가면 오버레이가 올라오고 그 안의 컨트롤이 보이고 포커스될 수 있게 됩니다.
- 카드 자체는 스크롤 영역도, 랜드마크도, 라이브 영역도 아닙니다. 변하는 숫자(틱 카운터)는 호스트가 표시해야만 알려지며 컴포넌트는 어디에도 `aria-live`를 더하지 않습니다.
- 드래그는 포인터 전용입니다. 창은 키보드 이동이나 크기 조절을 노출하지 않고, 위치가 지속되므로 키보드 사용자는 마지막으로 포인터가 드래그해 둔 곳에서 시작합니다. 디버그 HUD를 일급 표면으로 제공하는 호스트는 본문 안에 초기화나 "모서리로 붙이기" 컨트롤도 제공해야 합니다.
- `interactive={false}`이면 창 전체가 포인터의 손길에서 벗어나지만 키보드에서는 아닙니다: `data-hk-debug-float-pointer`로 표시된 하위 트리는 여전히 탭 대상입니다. 이것이 의도된 잠금 해제 경로이고, 잠금 마커를 래퍼가 아니라 실제 컨트롤에 둘러야 하는 이유입니다.

## 관련 컴포넌트

- [LogWindow](./log-window.md) — 디버그 데이터가 몇 개의 실시간 숫자를 넘어 누적 된 줄로 커질 때 쓰는 탭 형태 로그 뷰어입니다.
