---
title: RowActions 행 동작
icon: ellipsis
component:
  layer: layer2
  group: tables-lists
  order: 50
  vue: HkRowActions
---

# RowActions 행 동작

`HkRowActions`는 데이터 행 후미의 표준 `⋯`입니다. 로스터 크기 단계의 고스트 아이콘 버튼 하나에 지역화된 접근 가능한 이름이 붙고, 두 모드로 옵니다. 누름만 보고하는 **트리거**(창이 닫힐 때 포커스를 되돌릴 수 있도록 버튼 자체를 `open`에 담아 전달)와, 넘긴 항목들 위에 `HkMenu` 팝업을 얹고 선택을 보고하는 **메뉴**입니다. 같은 `HkIconButton` + `MoreHorizontal`이 화면마다 손으로 만들어졌기 때문에 이 컴포넌트가 존재하며, 표준화하는 것은 글리프, 크기 단계, 레이블, 클릭 격리입니다.

- 행의 옵션 메뉴가 그 행 옆에서 열려야 할 때 쓰십시오. 테이블 행, 패널 행, 카드 리스트가 아닌 모든 리스트 등입니다.
- 어포던스만 소유하고 목적지는 결코 소유하지 않습니다. 트리거 모드에서는 사용자가 무엇이 열릴지 정하고, 메뉴 모드에서는 팝업이 라이브러리 자체 것이므로, 메뉴 대신 창이 필요한 행은 트리거 모드를 원합니다.
- 누름은 조상에 도달하지 않도록 막히므로, 클릭 가능한 셀이나 행 안에 놓인 트리거는 그것만 엽니다. [CopyBadge](./copy-badge.md)가 따르는 같은 계약이며, 행 수준 드릴스루가 두 번 발화하지 않는 이유입니다.
- **Vue 전용.** Rust 형태가 없습니다. `packages/components/src`는 `RowActions`를 배포하지 않고, 미러의 카드 리스트 행은 행별 컨트롤을 [ListRow](./list-row.md) 자체의 `actions` 배열로 표현합니다. Rust 페이지는 자체 `⋯` 버튼과 메뉴를 렌더링합니다.

## 임포트

```tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
```

컴포넌트는 배럴의 단일 기본 내보내기이므로, 임포트 경로 하나가 컴포넌트와 `items` prop이 받는 항목 타입 둘 다를 덮습니다.

## 두 모드

`label`은 트리거의 접근 가능한 이름이고, 메뉴 모드에서는 팝업의 제목입니다. 생략하면 라이브러리의 지역화된 "Row actions"(`hikari::table.rowActions`)로 폴백하므로, 이름 없는 케밥이 페이지에 도달하는 일은 없습니다.

`size`는 `HkIconButton`의 사다리에서 단계를 고릅니다. `16 | 24 | 28 | 32 | 36 | 40`이고 기본값은 `28`, 행 관리 패턴이 표준으로 삼은 로스터 단계입니다. 글리프는 상자를 따릅니다. `28`까지는 14 단위, `32`부터는 16이라, 큰 트리거가 큰 링 안의 작은 케밥이 되지 않습니다. `disabled`는 트리거를 흐리게 하고, 누름을 삼키며, 메뉴를 열지 못하게 막습니다.

```hikari tsx
import { HkRowActions } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const step: CSSProperties = { display: "flex", alignItems: "center", gap: "12px" };
const name: CSSProperties = { flex: "1 1 auto" };
const opened: string[] = [];

export default () => (
  <div style={page}>
    <div style={row}>
      <span style={name}>api-prod-01</span>
      <HkRowActions
        label="Actions for api-prod-01"
        onOpen={(opener: HTMLElement) => { opened.push(opener.tagName); }}
      />
    </div>
    <div style={step}>
      <HkRowActions size={24} label="Small" />
      <HkRowActions size={28} label="Default" />
      <HkRowActions size={32} label="Medium" />
      <HkRowActions size={40} label="Large" />
      <HkRowActions disabled label="Unavailable" />
    </div>
  </div>
);
```

그 예제에서 `opened`가 트리거 모드의 요점입니다. `open` 페이로드는 트리거 자체 `<button>` 요소이므로, 호출자가 그것을 관리 창에 넘겨 창이 닫힐 때 포커스를 되돌릴 요소로 쓸 수 있습니다. 그것은 결코 `null`이 아닙니다. 컴포넌트 자체 ref가 아직 자리 잡지 않았으면 클릭된 요소로 폴백합니다.

## 메뉴 모드

`items`를 넘기면 같은 버튼이 메뉴의 앵커가 됩니다. 트리거에 `aria-haspopup="menu"`와 `aria-expanded`가 나타나고, 누르면 팝업을 토글하며, 행을 고르면 (팝업이 스스로 닫힌 뒤) 전체 `HkMenuItem`과 함께 `select`를 발생시킵니다. 팝업이 축소 사본이 아니라 실제 `HkMenu`이므로 `key`, `label`, `icon`, `danger`, `disabled`, `checked`, `badge`, 중첩 `children` 등 모든 `HkMenuItem` 필드를 쓸 수 있습니다.

`placement`는 데스크톱 팝아웃을 배치하며 기본값은 `bottom-end`입니다. 행이 테이블 후미에 있으므로 `bottom-start` 패널은 화면 밖으로 매달릴 것입니다. 라이브러리 전역 768px 브레이크포인트 아래에서는 같은 팝업이 공유 패널 표면 위의 모바일 바닥 시트로 도킹하고, 배치는 더 이상 적용되지 않습니다.

같은 `⋯`를 두 번째로 누르면 메뉴가 닫힙니다. 의도된 것입니다. 이 컴포넌트가 대체하는 손으로 만든 케밥-플러스-메뉴 쌍은 다시 클릭하면 토글했고, 팝업 안의 앵커 적중 컨테인먼트가 그렇지 않으면 누름을 삼킬 것입니다.

```hikari tsx
import { HkCardList, HkListRow, HkRowActions } from "@celestia-island/hikari";
import type { HkMenuItem } from "@celestia-island/hikari";
import { ExternalLink, KeyRound, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const picked = ref("nothing yet");

const servers = [
  { name: "api-prod-01", address: "10.0.0.11", state: "Running" },
  { name: "api-prod-02", address: "10.0.0.12", state: "Degraded" },
];

const itemsFor = (name: string): HkMenuItem[] => [
  { key: "open", label: `Open ${name}`, icon: ExternalLink },
  { key: "rotate", label: "Rotate key", icon: KeyRound },
  { key: "delete", label: "Delete", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.map((server) => (
        <HkListRow
          key={server.name}
          title={server.name}
          subtitle={`${server.address} · ${server.state}`}
          v-slots={{
            trailing: () => (
              <HkRowActions
                label={`Actions for ${server.name}`}
                items={itemsFor(server.name)}
                onSelect={(item: HkMenuItem) => { picked.value = `${server.name}: ${item.label}`; }}
              />
            ),
          }}
        />
      ))}
    </HkCardList>
    <p>Picked: {picked.value}</p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `28` | — |
| `disabled` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | `undefined` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-end"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `open` | `HTMLElement` |
| `select` | `HkMenuItem` |

<!-- api:end -->

## 접근성

- 트리거는 `label`(또는 지역화된 "Row actions")에서 `aria-label`을 받는 `HkIconButton`의 실제 `<button type="button">`이므로, 보이는 텍스트가 없는 `⋯`도 이름을 가집니다. 화면에 여러 행이 있을 때는 행별 레이블("Actions for api-prod-01")을 주십시오. "Row actions"를 스무 번 반복하는 것은 아무것도 이름 붙이지 않습니다.
- 메뉴 모드에서 트리거는 `aria-haspopup="menu"`와 살아 있는 `aria-expanded`를 지니므로 열린 상태가 알려지고 팝업이 열리기 전에 식별됩니다. 팝업 자체는 `label`(모바일에서는 시트 헤더, 데스크톱에서는 팝아웃 레이블)로 이름이 붙고, 그 행은 `role="menu"` 구조가 아니라 Tab으로 도달하는 평범한 버튼입니다. 계약 전체는 [Menu](./menu.md)에 있습니다.
- `disabled`는 (`HkIconButton`을 통해) 트리거의 `<button>`에 네이티브 `disabled` 속성을 주므로, 사용할 수 없음으로 알려지고 누름을 조용히 삼키는 대신 활성화를 건너뜁니다. 트리거는 도달 가능하게 유지하고 일부 항목만 사용할 수 없게 하려면 메뉴 자체의 항목별 `disabled`를 쓰십시오.
- 트리거는 클릭 전파를 멈추므로, 행 수준 동작이 행 수준 내비게이션도 발화시키지 않습니다. 키보드 이벤트는 멈추지 않습니다. 자체 keydown 핸들러에서 Enter를 듣는 행은 여전히 그 키를 봅니다. 그런 행에는 [ListRow](./list-row.md)가 문서화한 대상 검사를 주십시오.
- 글리프는 이름 있는 버튼 안의 장식입니다. 글리프에 대해 알려지는 것은 없고, 글리프의 모양에 상태가 실리지 않습니다.

## 관련 컴포넌트

- [ListRow](./list-row.md) — 카드 리스트 행으로, 자체 `actions` 배열이 이 어포던스의 리스트 형태 버전입니다.
- [Table](./table.md) — `RowActions` 트리거가 습관적 후미 셀이 되는 컨테이너입니다.
- [Menu](./menu.md) — 메뉴 모드가 마운트하는 팝업으로, 항목, 배치, 키보드 계약을 갖습니다.
- [IconButton](./icon-button.md) — 이 컴포넌트가 조합하는 버튼으로, 행 컨트롤이 `⋯`가 아닐 때 직접 쓰십시오.
- [CopyBadge](./copy-badge.md) — 셀 안에서 같은 "누름 멈추기" 규칙을 따르는 다른 상호작용 요소입니다.
