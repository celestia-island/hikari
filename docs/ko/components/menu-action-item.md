---
title: 메뉴 동작 항목
icon: square-mouse-pointer
component:
  layer: layer2
  group: menus-tabs
  order: 60
  vue: HkMenuActionItem
---

# MenuActionItem 메뉴 동작 항목

`HkMenuActionItem`은 메뉴의 선택 가능한 행 하나입니다. 선택 사항인 선행 아이콘 셀, 레이블, 선택 사항인 후행 접미사를 담은 `<button type="button" role="menuitem">`입니다. 자체 리스트 래퍼가 없는 맨 버튼으로 렌더링하므로 어떤 메뉴 호스트 — 팝오버, 서랍 푸터, 직접 만든 메뉴 리스트 — 안에서도 동작하며, 여기에 붙인 모든 속성(`class`, `ref`, `aria-*`)은 버튼 요소로 폴스루됩니다.

- 그 치수는 자체의 것이 아닙니다. 이 행은 라이브러리의 통일된 메뉴 항목 문법(행 높이, 아이콘 셀, 호버 워시, 활성 얼굴, 위험 색조, 비활성 흐림, 인셋 포커스 링)을 따르는 하나의 채택자이므로, 이 행들로 만든 메뉴는 select 옵션과 주변의 다른 행 패밀리와 정렬됩니다.
- 작은 캡션 아래의 행 묶음은 [MenuSection](./menu-section.md)이고, 사용자 메뉴 위의 아바타/이름 행은 [MenuIdentityItem](./menu-identity-item.md)입니다. 셋 다 하나의 패딩을 공유해 메뉴가 하나의 리스트로 읽힙니다.
- `<a>`나 아코디언 그룹일 수 있는 내비게이션 행은 [NavItem](./nav-item.md)이고, 내비게이션 띠 전체는 [NavSidebar](./nav-sidebar.md)입니다. 이 행은 항상 버튼이며, 스스로 어디로도 링크하지 않고, 메뉴를 만들지도 않습니다. 누름을 보고하고 나머지는 호스트에 맡깁니다.

## 임포트

```tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
```

컴포넌트는 `HkMenuActionItem`으로, 그리고 짧은 별칭 `HMenuActionItem`으로 내보내집니다. 이 행의 Rust 미러는 없습니다. 크레이트의 메뉴 코드는 `Menu`, `MenuPanel`, `MenuItem`이며 어느 것도 이 컴포넌트가 아니므로, 이 페이지는 Vue 전용입니다.

`role="menuitem"`은 조건 없이 모든 행에 붙지만, 컴포넌트는 그 주위에 메뉴를 만들지 않습니다. `role="menu"` 컨테이너도, 로빙 `tabindex`도, 화살표 키 처리도 없습니다. 그것들은 호스트에 속합니다. 메뉴의 키보드와 스크린 리더 계약은 행 하나가 아니라 컨테이너에서 옵니다.

## 아이콘, 레이블 그리고 접미사 슬롯

`icon`은 등록 이름이 아니라 선행 *노드* 입니다. 글리프 요소(예: `iconByName("Camera")`, 또는 직접 임포트한 lucide 컴포넌트)를 넘기면 행이 그것을 문법의 고정 16px 아이콘 셀에 감쌉니다. 따라서 어떤 글리프 크기든 한 열에 가운데 정렬되고, 행의 상태가 행 자체의 잉크로 색조를 입힙니다(위험 행에서는 빨강). prop은 의도적으로 느슨하게 타입이 지정되어(`Object`) 있어, hikari 자체와 다른 Vue 사본 위에서 만드는 호스트도 VNode 타입 동일성 오류를 만나지 않습니다.

`label`은 필수이며 행의 텍스트입니다. 스타일시트는 행을 넓히는 대신 말줄임합니다. `suffix`는 레이블 뒤에 렌더링되는 슬롯으로 — 개수, 키보드 힌트, 체크 표시 — 여러분의 콘텐츠입니다. 컴포넌트는 여기에 아무 스타일도 더하지 않으므로, 부차적으로 읽혀야 한다면 차분한 잉크를 주십시오.

```hikari tsx
import { HkMenuActionItem, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const hint: CSSProperties = { color: "#8a929e", font: "inherit" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuActionItem label="Take a screenshot" icon={iconByName("Camera")} />
        <HkMenuActionItem label="Copy link" icon={iconByName("Copy")} />
        <HkMenuActionItem
          label="Rename"
          v-slots={{
            suffix: () => <span style={hint}>⇧R</span>,
          }}
        />
      </div>
    );
  },
};
```

## 상태: active, danger, disabled

행은 셋의 상태 prop을 소유하며, 모두 시각적입니다.

- `active`는 현재 행을 표시합니다. 문법의 활성 얼굴로, 옅은 primary 워시, 강한 테두리, primary 텍스트, 더 무거운 레이블입니다. 하나의 행을 고르는 리스트를 위한 "현재 위치" 얼굴이며, 토글이 아니고 행은 스스로 다시 꺼지지 않습니다.
- `danger`는 파괴적 동작(로그아웃, 삭제)을 위해 행에 색조를 입힙니다. 문법의 상태 훅인 `data-danger`(스타일시트가 실제로 그리는 것)과 레거시 `hk-menu-action-item--danger` 클래스를 모두 씁니다. 후자는 tsx가 여전히 내보내지만 호환성을 위해서만 유지되며, 그것을 대상으로 하는 스타일시트는 없습니다(`HkMenuActionItem.scss` 헤더에 선언됨). 호버 워시도 함께 빨갛게 됩니다.
- `disabled`는 네이티브 `disabled` 속성을 쓰므로 행이 45%로 흐려지고, 누름을 무시하고, Tab 순서를 벗어납니다.

어느 것도 없으면 행은 쉬는 얼굴입니다. 포인터 호버에서는 문법의 은근한 primary 워시와 중간 테두리를 취합니다. 활성이면 호버를 이기고, 비활성이면 워시를 완전히 옵트아웃합니다. 바텀 시트나 모바일 모달 body 안에서는 같은 클래스가 시트 맥락 문법에 등록되어, 자체 미디어 쿼리 없이 행이 터치 기하(최소 높이 44px, 20px 아이콘 셀)로 넓어집니다.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list} role="menu" aria-label="Workspace">
        <HkMenuActionItem label="Overview" active />
        <HkMenuActionItem label="Connections" />
        <HkMenuActionItem label="Log out" danger />
        <HkMenuActionItem label="Delete workspace" danger disabled />
      </div>
    );
  },
};
```

## 상호작용

누르면 원본 `MouseEvent`를 담은 `click` 이벤트 하나를 발생시킵니다. 컴포넌트는 상태를 보관하지 않고 어디로도 탐색하지 않으며, 비활성 행은 결코 발생시키지 않습니다. 네이티브 버튼이 핸들러가 실행되기 전에 누름을 삼키기 때문입니다.

키보드 동작은 버튼 자체의 것입니다. Tab이 행에 닿고(비활성이 아니면), Enter나 Space가 누르며, `:focus-visible`이 문법의 2px 포커스 링을 2px 인셋으로 그려 행 상자 안에 머물게 합니다. 메뉴 이동 키 — 화살표, Home/End, 타입어헤드 — 는 여기서 구현되지 않습니다. 이를 필요로 하는 메뉴 호스트는 행 사이에서 포커스를 직접 옮겨야 합니다.

```hikari tsx
import { HkMenuActionItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const column: CSSProperties = { display: "grid", gap: "12px" };
const note: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };

export default {
  setup() {
    const picked = ref("Copy link");

    return () => (
      <div style={column}>
        <div style={list} role="menu" aria-label="Row actions">
          {["Copy link", "Move to folder", "Archive"].map((label) => (
            <HkMenuActionItem
              key={label}
              label={label}
              active={picked.value === label}
              onClick={() => {
                picked.value = label;
              }}
            />
          ))}
        </div>
        <p style={note}>Last pressed: {picked.value}</p>
      </div>
    );
  },
};
```

행은 호스트가 눌린 레이블을 현재 레이블과 비교하기 때문에만 스스로를 활성으로 표시합니다. 누름이 행에서 무엇도 토글하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `icon` | `Object` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `danger` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `active` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 접근성

- 행은 실제 `<button type="button">`이므로 포커스 가능하고, Enter나 Space로 눌리며, 버튼으로 알려집니다. 그 접근 가능한 이름은 레이블 텍스트에 접미사 슬롯이 담은 것 전부를 더한 것입니다. 레이블 뒤에 읽히는 개수("Share shift S")는 정상이고, `aria-hidden` 글리프는 아무것도 보태지 않습니다.
- `role="menuitem"`은 컴포넌트가 만들지 않는 메뉴를 약속합니다. `role="menu"` 컨테이너 안에서 menuitem은 화살표 키로 닿고 컨테이너가 포커스를 관리할 것으로 기대되지만, 이 행은 그것을 호스트에 맡깁니다. 그런 컨테이너 바깥에서도 역할은 여전히 알려지므로, 행은 메뉴 의미론이 없는 그룹의 메뉴 항목으로 읽힙니다. 그래서 여기 모든 예제가 행을 이름이 붙은 `role="menu"` 리스트에 넣습니다.
- `active`는 시각적일 뿐입니다. 행은 `aria-current`, `aria-selected`, `aria-pressed`를 쓰지 않으므로 보조 기술은 현재 행을 다른 행과 구별할 수 없습니다. 중요할 때는 레이블에 상태를 밝히거나 호스트 쪽에서 행을 표시하십시오.
- `danger`는 색이지 단어가 아닙니다. 파괴적 의도는 레이블을 통해서만 보조 기술에 도달하므로, 레이블은 무슨 일이 일어나는지 말해야 합니다("Delete"가 아니라 "Delete workspace").
- `disabled`는 네이티브 속성을 쓰므로 행이 Tab 순서를 벗어나고 사용 불가로 알려집니다. 비활성 행은 사용자가 시도할 수 있는 오류가 아니라 닿을 수 없는 것입니다.
- 포커스 링은 행 안쪽에 그려지므로(`outline-offset: -2px`), 행이 패널 가장자리에 붙어 있을 때도 보입니다.

## 관련 컴포넌트

- [MenuIdentityItem](./menu-identity-item.md) — 이 동작 행들 위의 아바타/이름 행으로, 같은 패딩을 가지며 자체 상호작용이 없습니다.
- [MenuSection](./menu-section.md) — 이 행이 보통 사는, 캡션이 붙은 `role="group"` 행 묶음입니다.
- [NavItem](./nav-item.md) — 행이 어딘가로 링크하거나 하위 목록을 펼쳐야 할 때의, 앵커와 아코디언 형태를 가진 내비게이션 행입니다.
- [NavSidebar](./nav-sidebar.md) — 리스트가 팝업 메뉴가 아니라 앱 사이드바일 때의, 미리 만들어진 내비게이션 행 띠입니다.
