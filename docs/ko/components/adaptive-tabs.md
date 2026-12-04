---
title: AdaptiveTabs 적응형 탭
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs 적응형 탭

`HkAdaptiveTabs`는 하나의 탭 목록에 두 가지 렌더링을 제공합니다. 넓은 뷰포트에서는 이것이 곧 탭 스트립입니다: 슬라이딩 인디케이터가 있는 표준 필 그룹, 방향키 탐색, 키별 아이콘 슬롯을 갖춥니다. 768px 아래에서는 같은 목록이 활성 탭의 아이콘, 레이블, 캐럿을 보여 주는 select 스타일 트리거로 접히고, 그 팝업은 옵션을 행으로 나열합니다 — 휴대폰에서는 이 팝업이 하단 시트로 올라옵니다.

- 값 계약은 절대 형태가 바뀌지 않습니다: `modelValue`와 `update:modelValue`가 두 형태를 모두 구동하므로, `?tab=` 딥 링크나 스토어에 바인딩된 값도 브레이크포인트를 넘어 계속 동작합니다.
- 페이지 크롬이 헤더나 푸터의 가운데 슬롯에 붙이는 버튼 그룹에 사용하십시오. 휴대폰에서 열 개 탭 스트립을 눌러 담으면 공간을 낭비하게 됩니다. 스크롤 동작과 끝 동작을 유지한 채 스트립으로 남아야 하는 경우는 `HkTabs` 자체이고, 평범한 드롭다운 필드는 `HkSelect`입니다.
- 이것은 조합하며, 다시 구현하지 않습니다: 넓은 쪽은 `HkTabs`, 좁은 쪽은 `HkButton`과 `HkSelectPanel`이며, 이 컴포넌트는 분기와 옵션 행만 소유합니다.

## 임포트

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

컴포넌트는 `HkAdaptiveTabs`와 짧은 별칭 `HAdaptiveTabs`로 내보내집니다. 이 페이지는 Vue 전용입니다: Rust 미러가 없으며, 크레이트의 탭 표면은 데스크톱 `HkTabs` 스트립만 미러하는 `SegmentedTabs`로, 브레이크포인트도, 트리거도, 시트도 없습니다.

`tabs`는 `TabItem`(`{ key, label, icon?, badge?, disabled? }`, `HkTabs`가 받는 것과 같은 타입)의 배열입니다. 중복 키는 중복 행을 렌더링하는 대신 버려지며(첫 번째가 이깁니다), `ariaLabel`이 없을 때와 접근 가능한 `label`이 없는 배지 모두 개발 환경에서만 콘솔 경고를 발생시킵니다 — 시트 행과 스트립이 이 규칙을 공유합니다.

예제는 `ref`를 보유하기 때문에 블록 기본 내보내기(`export default { setup() { return () => … } }`)로 작성되었습니다. 상태가 없는 예제는 화살표 함수로 작성됩니다. 어느 형태든 문서 셸의 모듈 계약을 만족합니다.

## 하나의 목록, 두 개의 분기

분기는 `useBreakpoint().isMobile`, 즉 뷰포트 너비가 768px 미만인 경우입니다 — 라이브러리의 시트 계열이 쓰는 것과 같은 임계값이라, 좁은 형태는 시트가 나올 바로 그 순간 도착합니다. 값, 아이콘, 배지는 두 쪽 사이에 아무 차이가 없습니다:

- 넓은 쪽은 `<HkTabs>`를 렌더링하며 `variant`, `block`, `renderPanels`, `ariaLabel`을 전달하고, 모든 슬롯(키별 `icon-<key>` 슬롯 포함)을 그쪽으로 전달합니다;
- 좁은 쪽은 활성 탭의 아이콘, 레이블, 그리고 선택기가 열려 있을 때 회전하는 `ChevronDown` 캐럿을 담은 `HkButton`(ghost, small)을 렌더링합니다. 이 버튼은 `aria-haspopup="dialog"`이며 `aria-expanded`가 열림 상태를 따릅니다;
- 좁은 쪽의 행은 버튼으로, 현재 옵션에는 `data-checked`, 비활성화된 탭에는 `disabled`가 붙습니다. 하나를 누르면 선택기가 닫히고, 그 탭이 비활성화되어 있거나 이미 현재 탭인 경우가 아니면 `update:modelValue`를 발생시킵니다.

`variant`는 넓은 쪽의 동작 모드입니다 — `pill`(기본값, `tablist` / `tab` / `aria-selected` 시맨틱) 또는 `segmented`(`radiogroup` / `radio` / `aria-checked`)입니다. 좁은 쪽은 이를 무시합니다: 접힌 스트립은 어느 쪽이든 하나의 선택기입니다.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## 아이콘과 배지는 두 형태 모두에 실립니다

탭의 글리프는 `icon-<key>` 슬롯을 제공하면 그 슬롯에서, 그렇지 않으면 `TabItem.icon`에서 옵니다 — 두 쪽에서 같은 우선순위이므로 목록이 접혀도 탭은 아이콘을 잃지 않습니다. 이름 있는 슬롯이 항목의 vnode보다 우선하며, 이것이 호스트가 배열을 다시 만들지 않고 글리프를 교체할 수 있게 합니다.

`TabItem.badge`는 두 쪽 모두에서 [CornerBadge](./corner-badge.md)를 탑니다: 넓은 스트립에서는 레이블 옆에, 선택기에서는 행 레이블 옆에 붙습니다. 컴포넌트는 두 형태가 어긋나지 않도록 스트립 자체의 규칙을 행에도 적용합니다 — 0이라는 개수도 렌더링되고(`showZero`: 탭 개수는 알림 잡음이 아니라 존재 정보입니다), 오프셋 기본값은 배치를 따르며(측면 표시는 맞닿고, 모서리 표시는 4px 여백을 유지합니다), 레이블이 없는 탭에는 배지가 붙지 않습니다. 배지는 레이블에 앵커되기 때문입니다. 항상 `badge.label`(예: "3 active")을 넘기십시오. 그렇지 않으면 표시는 `aria-hidden` 장식이 되어 개수가 어디에도 알려지지 않습니다.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## 변형 선택, 그리고 의도적으로 없는 prop들

`block`은 넓은 스트립을 자기 행에 가득 채우고(폼 행 레이아웃), `placement`는 좁은 팝업이 트리거를 기준으로 어디에서 열릴지 정합니다 — 기본값은 `bottom-start`(아래로 열림)이며, `bottom-center`, `bottom-end`, 또는 뷰포트 하단에 고정된 트리거(예: 푸터 가운데 그룹)를 위한 `top-*` 대응값이 있습니다. 선택한 쪽이 팝업을 담을 수 없으면 자동으로 뒤집힙니다.

`renderPanels`의 기본값은 여기서 `false`이며, `HkTabs`의 `true`가 아닙니다: 이 컴포넌트는 트리거를 렌더링하고 패널 슬롯은 여기서 관리하지 않습니다 — 호스트가 넓은 쪽의 패널 슬롯을 제공할 때만 `true`를 넘기십시오. `HkTabs` 전용 표면 제어는 전혀 전달되지 않습니다: `disabled`(스트립 전체), `scrollable`, `scrollbar`, `startAction` / `endAction`, `mergeKeys`입니다. 페이지 크롬 그룹은 통째로 비활성화되지 않고 스트립 장식을 지니지도 않습니다. 그것들이 필요하다면 `HkTabs`를 직접 쓰는 것이 맞습니다.

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## 브레이크포인트 아래에서

좁은 쪽이 바로 이 컴포넌트의 요점이며, 데스크톱 뷰포트의 정지 화면으로는 보여 줄 수 없습니다: 분기는 `window.innerWidth`에서 읽히므로 창이 실제로 좁아야 형태가 바뀝니다. 768px 아래로 크기를 줄이면 스트립이 트리거로 접히고, 그것을 누르면 옵션 목록이 시트로 열립니다.

이 전환을 안전하게 만드는 두 가지 세부 사항이 있습니다. 어느 방향으로든 브레이크포인트를 넘으면 **열림 플래그가 초기화**됩니다. 분기가 바뀌면 같은 플러시에서 패널이 언마운트되고, 패널 자체의 모바일 닫기 워처는 자기 언마운트를 거쳐 실행될 수 없기 때문입니다 — 초기화가 없다면 좁은 뷰포트로 돌아올 때 시트가 예고 없이 다시 열리고, 그 재열기가 불필요한 뒤로 가기 가드 히스토리 항목도 남기게 됩니다. 그리고 그 값과 일치하는 탭이 없으면 트리거의 레이블이 원시 `modelValue`로 대체되므로, 오래된 딥 링크에서 온 값이라도 빈 버튼 대신 무언가를 보여 줍니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 접근성

- `ariaLabel`은 좁은 쪽의 세 표면(트리거 버튼, 시트의 헤더 제목, 그리고 넓은 쪽의 `HkTabs`를 통해 스트립 자체)을 한꺼번에 이름 짓습니다. 이를 빠뜨리면 개발 경고가 발생하고, 트리거와 시트는 이름이 없게 됩니다.
- 넓은 쪽은 `HkTabs`의 시맨틱을 유지합니다: `pill` 모드에서는 `role="tablist"`에 `role="tab"`과 `aria-selected`, `segmented` 모드에서는 `role="radiogroup"`에 `role="radio"`와 `aria-checked`이며, 로빙 tabindex를 쓴 방향키/Home/End 탐색을 하고 비활성화된 탭은 건너뜁니다.
- 좁은 트리거는 `aria-haspopup="dialog"`와 실시간 `aria-expanded`를 가진 버튼이라, 캐럿의 회전이 시각적일 뿐이어도 열림 상태가 알려집니다. 캐럿 자체는 `aria-hidden`입니다.
- 좁은 쪽의 행은 `role="option"` 항목이 아니라 버튼입니다: 현재 행은 `aria-checked`가 아니라 `data-checked`(클래스 훅)를 지닙니다. 선택기는 리스트박스가 아니라 버튼들의 대화 상자이므로, 현재 옵션은 선택 상태가 아니라 위치와 레이블을 통해 알려집니다 — 레이블을 서로 구분할 수 있을 만큼 뚜렷하게 유지하십시오.
- `label`이 없는 배지는 `aria-hidden`이고 개발 경고가 발생합니다: 개수는 시각적으로만 존재하고 접근성 트리에는 어디에도 없게 됩니다. 개수를 포함한 `badge.label`(예: "12 unread")을 넘기십시오.
- 중복 키는 프로덕션에서 조용히 버려집니다(개발 경고가 어떤 키인지 알려 줍니다). 버리는 것이 같은 정체성을 공유하는 두 행을 렌더링하는 것보다 안전하지만, 키 충돌은 언제나 호스트 버그입니다.

## 관련 컴포넌트

- [CornerBadge](./corner-badge.md) — 두 형태 모두에서 `TabItem.badge`가 타는 개수 표시입니다.
- [NavSidebar](./nav-sidebar.md) — 전환이 탭이 아니라 페이지를 선택할 때 쓰는, 준비된 내비게이션 밴드입니다.
- [NavItem](./nav-item.md) — 전환 대상이 사이드바 항목일 때의 단일 내비게이션 행입니다.
- `HkTabs` — 넓은 뷰포트에서 이 컴포넌트가 감싸는 스트립으로, 의도적으로 전달하지 않는 스크롤 및 장식 옵션을 지닙니다.
- `HkSelect` — 접을 탭 스트립이 전혀 없을 때의 평범한 드롭다운 필드입니다.
