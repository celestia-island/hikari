---
title: 메뉴
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu 메뉴

`HkMenu`는 라이브러리의 계단식 메뉴입니다. 동작마다 항목 하나를(`children`이 있는 항목에) 주면 메뉴를 렌더링합니다. 데스크톱에서는 고정된 팝아웃, 모바일에서는 바텀 시트 더미로, 한 번에 한 단계씩이고, 깊은 단계는 그것을 연 행에 고정됩니다. 표현은 이 컴포넌트의 것이 아닙니다. 모든 단계가 라이브러리 select가 쓰는 같은 드롭다운 표면인 `HkSelectPanel`을 통해 렌더링되므로, 외부 클릭 닫기, Escape, 팝업 z 스택, 단계별 뒤로 가기 방지 항목이 재구현이 아니라 공유됩니다.

- 다른 변형인 `variant="sidebar"`는 팝업이 전혀 아닙니다. 열 것이 없는 서랍이나 설정 레일을 위한, 접을 수 있는 그룹이 있는 인라인 세로 내비게이션 목록입니다.
- 행은 이 컴포넌트가 그립니다. 단일 행 문법은 [MenuActionItem](./menu-action-item.md)(동작 행), [MenuIdentityItem](./menu-identity-item.md)(사람 / 워크스페이스 헤더 행), [MenuSection](./menu-section.md)(캡션이 붙은 묶음)에 속하고, 그 행들이 사는 평범한 컨테이너는 [MenuPanel](./menu-panel.md)입니다.
- Rust 크레이트의 `Menu`는 이 페이지와 이름을 공유하지만 다른 컴포넌트입니다. [Menu (Rust)](./menu-rust.md)를 참조하십시오.

## 임포트

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu`는 Vue 전용입니다. Rust 크레이트에는 이에 대한 미러가 없습니다(그쪽 `Menu`는 Rust 크레이트 고유 컴포넌트, 미러 이전의 원본입니다). 공개 `HkMenuItem` 타입은 컴포넌트 옆에서 내보내집니다.

## 항목, 계단식 표시, 활성 행

항목은 `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`입니다. `icon`은 이름이 아니라 **컴포넌트**이고(가져온 글리프를 넘기십시오. 예: `Settings`), 행의 아이콘 셀에 16px로 그려집니다. `iconNoScale`은 크기가 의미를 지닌 글리프(상태 점)를 표시해, 사이드바의 레일 전환이 트윈 없이 그 크기를 그대로 옮기게 합니다. `badge`는 오른쪽 정렬 개수 필이고 사이드바 변형만 이를 렌더링합니다. `children`이 비어 있지 않은 항목은 동작이 아니라 분기입니다.

`open`은 필수이고 제어됩니다. 메뉴는 참인 동안 패널 트리를 렌더링하고, 거짓으로 뒤집힌 뒤 한 번의 퇴장 윈도(320ms) 동안 마운트된 채로 남아 패널이 닫히며 애니메이션될 수 있게 합니다. 닫기 — 외부 클릭, Escape, 잎 선택 — 는 `false`와 함께 `update:open`을 발생시키고, 호스트가 그 값을 되돌려 씁니다. 잎 누름은 항목의 키와 항목 자체와 함께 `select`도 발생시킵니다.

`checked`는 단계를 선행 체크 열에 옵트인시킵니다. `checked: true`는 표시를 그리고, `false` 항목은 빈 자리 표시자를 그려 레이블이 정렬된 채로 유지되며, `"auto"`는 그 단계의 어떤 항목이든 `checked`를 설정했을 때만 열을 예약합니다. 그래서 평범한 동작 메뉴에는 체크 열이 없습니다.

`activeKey`(사이드바 변형)는 현재 행을 표시합니다. 이를 담은 그룹은 마운트 시 스스로 열리므로, 새 사이드바가 사용자의 현재 위치를 보여 줍니다.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

사이드바 변형은 `HkMenu`에서 고정 표면 없이 렌더링되는 부분이므로, 미리 보기에 보이는 것이 바로 이것입니다. `checked`가 설정된 항목은 체크 셀을 렌더링하고(위의 `Check` 글리프가 같은 표시입니다), `checked`의 두 값 모두 그 열을 그립니다.

## 고정, 배치 그리고 패널 상한

팝업 변형은 결코 인라인으로 렌더링되지 않습니다. `HkMenu`는 `HkSelectPanel`들을 렌더링하고, 각각이 스스로를 문서 body로 텔레포트합니다. 세 가지 결과가 있습니다.

- **호스트가 기준점을 공급해야 합니다.** `anchorRef`는 `{ getBoundingClientRect(), contains() }` 객체입니다. 실제 요소가 자격을 갖추고, 합성 기준점도 그렇습니다. `null`이면 패널이 매달릴 배치 면이 없어 뷰포트 안으로 클램프될 뿐이므로, 메뉴가 트리거에 매달릴 때는 항상 기준점을 넘기십시오.
- `placement`는 기준 면을 고르고(기본값 `bottom-start`, 그 밖의 `*-start` 면 포함), `offset`은 간격(기본 6px)입니다. `autoFlip`(기본 `true`)은 배치 면이 패널을 담을 수 없을 때 반대 세로 면으로 옮기고, `matchAnchorWidth`는 팝아웃이 기준점의 폭을 차지하게 합니다.
- `maxHeight`는 **모든 단계의 데스크톱 팝아웃**을 제한합니다(`min(18rem, 45dvh)` 같은 CSS 길이). 모바일 시트는 이를 무시합니다. 시트는 패밀리의 뷰포트 80% 상한까지 콘텐츠에 맞춰 붙기 때문입니다. `aboveChrome`은 패널을 최상위 루트로 텔레포트해, 트리거가 창 캡션 띠에 있는 메뉴가 띠 아래가 아니라 위에 그려지게 합니다.

팝아웃이 텔레포트되므로, 팝업 변형의 예제는 **자기 상자 안에 아무것도 보여 주지 않습니다**. 카드는 자기 서브트리를 캡처하는데 패널은 그 안에 없으므로, 문서 사이트에서는 페이지 위에 그려집니다. 이 페이지의 예제는 인라인으로 렌더링되는 사이드바 변형에 머무르며, 같은 항목 모델을 다룹니다.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups`는 아코디언을 목차로 바꿉니다. 모든 그룹이 열린 채로 시작하고 사용자가 접을 때만 닫힙니다. `collapsed`는 사이드바를 아이콘 레일 모드로 바꿉니다. 행은 레이블이 툴팁에 있는 가운데 정렬 아이콘 버튼이 되고, 배지는 모서리 점으로 퇴화하며, 그룹 헤더는 자식을 재귀적으로 여전히 여는 캐럿 행이 됩니다. 아이콘이 없는 잎은 레이블의 첫 글자로 대체되므로, 글리프가 없어도 목적지가 사라지지 않습니다.

## 슬롯: header, pinned header, before-item

루트 단계는 세 개의 슬롯을 받습니다.

- `header`는 패널의 스크롤 영역 안, 행 **위**의 스크롤되는 띠입니다. 섹션 레이블이나 정체성 카드를 두는 자리입니다.
- `pinnedHeader`는 스크롤되면 안 되는 크롬입니다. 라이브 필터 검색 필드를 여기에 넘기면 리스트가 그것을 끌고 가는 대신 그 아래로 스크롤됩니다.
- `before-item`은 스코프가 있으며(`{ key }`) **각 루트 행** 바로 앞에서 호출됩니다. 그 노드는 그 행의 바로 앞 형제로 끼워 넣어지고, 래퍼도 구분선도 없으므로 호스트가 행 마크업을 공급합니다. 바로 다른 행 위에 있어야 하는 일회성 행 — "Log out" 위의 계정 동작 — 을 위해 존재합니다. 계단식 단계, 모바일 하위 시트, 그리고 기본 슬롯이 항목 모델을 대체하는 경우에는 무효입니다.

계단식 단계와 모바일 하위 시트는 `header`도 `pinnedHeader`도 지니지 않습니다.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

사이드바 변형은 같은 `header` 슬롯을 읽으므로(행 위의 자체 띠, 같은 래퍼 클래스), 계정 메뉴가 데스크톱에서 팝업되든 서랍에 있든 하나의 문법을 유지합니다. **`pinnedHeader`와 `before-item`은 팝업 변형의 루트 단계에만 속하며**, 사이드바는 이를 무시합니다.

## 패널 기계 장치가 주는 동작

여러 동작은 `HkMenu` 자체가 하는 일이 아니라 `HkSelectPanel`을 통해 렌더링하는 데서 나옵니다.

- **데스크톱 계단식 표시.** 분기 누름은 그 행에 고정된 중첩 패널을 열거나(전환하거나) 합니다. 오른쪽에 열리고, 뷰포트가 모자라면 왼쪽으로 뒤집힙니다. 형제 분기에 호버하면 열린 하위 메뉴가 그쪽으로 바뀌고, 어떤 단계의 행에 호버하면 그보다 깊은 모든 것이 접힙니다. 잎 누름은 `select`를 발생시키고 메뉴를 닫습니다.
- **모바일 시트.** 라이브러리 전체의 768px 브레이크포인트 아래에서는 루트를 포함한 모든 단계가 스크림, 그리퍼, 패널 제목을 가진 자체 바텀 시트로 고정됩니다. 각 단계는 뒤로 가기 방지 기록 항목 하나를 소유하므로, 시스템 뒤로 가기 제스처는 정확히 한 단계만 닫습니다.
- **외부 클릭은 깊이로 귀속됩니다.** 캡처 단계 리스너가 클릭이 떨어진 가장 깊은 메뉴 단계를 기록하고, 클릭이 분명히 더 깊은 패널에 속할 때는 패널 자신의 닫기 요청이 무시됩니다. 패널들은 중첩된 DOM이 아니라 텔레포트된 형제이므로, 그렇지 않으면 얕은 패널들이 깊은 패널 아래에서 무너져 내릴 것입니다.
- **잎 누름은 닫기 전에 뒤로 가기 방지 되감기를 취소합니다.** 비동기 탐색이 지연된 `history.go(-n)`에 되돌려지면 안 되기 때문입니다.

`mobileBreakpoint`는 API 호환을 위해 유지되며 더 이상 아무것도 결정하지 않습니다. 그 결정은 공유 패널 표면이 소유합니다. `title`은 시트의 헤더와 팝아웃의 접근 가능한 이름을 정하고, `collapsed`, `defaultExpandGroups`, `activeKey`는 사이드바 전용입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## 접근성

- 팝업 변형의 단계는 `HkSelectPanel`입니다. 루트는 `title`을 접근 가능한 이름으로 받고, 계단식 단계는 그 단계를 연 분기 행의 이름을 받으며, 모바일 시트는 행의 레이블을 헤더로 받습니다. `title`이 없으면 데스크톱 팝아웃은 이름이 없습니다.
- `HkMenu`는 그 패널 안에 행을 평범한 버튼(`button.hk-menu-row`)으로 렌더링하지, `role="menu"` / `role="menuitem"` 구조로 렌더링하지 않습니다. 패널이 컨테이너 의미론(모바일 시트에서는 제목을 이름으로 가진 대화 상자)은 공급하지만 메뉴 화살표 키 탐색은 없으므로, 메뉴 키 동작을 약속하지 마십시오. 행에는 Tab으로 닿습니다.
- 사이드바 변형은 `title`로 이름이 붙는(없으면 문자 그대로 "menu") `<nav>`입니다. 그 행은 버튼이고, 그룹 토글은 `aria-expanded`와 `aria-haspopup="true"`를 지닌 버튼이라 열림/닫힘 상태가 알려지며, 접기는 동작 줄이기와 전역 애니메이션 스위치를 존중하는 높이 전환입니다.
- 레일 모드에서 모든 행은 툴팁을 통해 레이블(더하기 배지 개수)을 `aria-label`로 받고, 활성 행은 `aria-current="page"`도 지니므로 아이콘만 있는 열도 읽을 수 있습니다.
- 사이드바 행의 `checked`는 `aria-hidden`인 체크 셀을 그리며, 그 상태는 행의 접근 가능한 이름에 명시되지 않습니다. 상태가 중요하다면 시각적 체크에 레이블의 문구를 함께 쓰십시오.
- `disabled` 행은 네이티브로 비활성화된 버튼이고, `danger`는 색뿐이므로 파괴적 행에는 그렇다고 말하는 문구가 필요합니다.

## 관련 컴포넌트

- [Menu (Rust)](./menu-rust.md) — Rust `Menu` / `MenuItem` / `SubMenu`: 같은 이름의, 미러링되지 않은 다른 컴포넌트입니다.
- [MenuPanel](./menu-panel.md) — 두 언어 모두 제공하는 평범한 메뉴 컨테이너로, 항상 열린 메뉴를 위함입니다.
- [MenuActionItem](./menu-action-item.md), [MenuIdentityItem](./menu-identity-item.md), [MenuSection](./menu-section.md) — 이 메뉴의 문법이 만들어지는 행들과 캡션이 붙은 묶음입니다.
- [NavSidebar](./nav-sidebar.md)와 [NavItem](./nav-item.md) — 리스트가 동작이 아니라 라우트일 때의 내비게이션 띠와 행입니다.
