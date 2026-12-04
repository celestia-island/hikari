---
title: Card List 카드 리스트
icon: layout-list
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkCardList
  rust: CardList
---

# Card List 카드 리스트

`HkCardList`는 표준 헤어라인 리스트입니다: 본문이 헤어라인으로 나뉜 `role="list"` 행 칼럼인, 패딩 없는 카드입니다. 각 행은 `HkListRow`입니다 — 선택적 톤 틴트 아이콘 칩, 메인 칼럼(제목, 부제, 자유 형식 콘텐츠), 그리고 배지·스위치·컨트롤을 위한 끝 레인입니다. 컴포넌트가 되기 전에 이 구성이 콘솔 화면 열 곳에 복사·붙여넣기 되어 있었기 때문에 존재합니다: 테두리 있는 표면, `px-4 py-3`의 행들, 12px 거터, 그사이의 헤어라인입니다.

- 레코드가 실제로 그리드일 때 — 너비를 가진 칼럼, 정렬, 선택, 일괄 동작 — 는 [HkTable](./table.md)을 쓰십시오. 리스트 행에는 칼럼도 헤더도 없습니다.
- 행에 편집기와 행별 검증 줄이 필요하면 [HkEditableTable](./editable-table.md)을 쓰십시오.
- 아이콘, 제목, 끝 상태를 가진 레코드 목록은 바로 이 컴포넌트의 일입니다. 그런 목록을 담는 제목 있는 섹션이 필요하면 [HkSectionCard](./section-card.md)에 넣으십시오.

## 임포트

```tsx
import { HkCardList, HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CardList, ListRow, MdiIcon, StatTone
use hikari_components::prelude::*; // CardListProps, ListRowProps, rsx!, VNode
```

Rust 형태는 두 개의 평범한 함수 `CardList(CardListProps { … })`와 `ListRow(ListRowProps { … })`입니다. `CardList`는 Vue와 정확히 같이 자식을 `padded: false`인 `Card`로 감쌉니다. 차이는 행이 있는지를 판단하는 방식이며, 이것이 두 번째 절의 주제입니다.

## 행: 아이콘, 제목, 부제, 끝 레인

`HkListRow`는 행 형태입니다: `icon`(`HkIconChip`으로 렌더링됩니다), `iconTone`(기본값 `primary`, `HkStatCard` 팔레트), `title`, `subtitle`, 메인 칼럼의 다른 모든 것을 위한 기본 슬롯, 배지·스위치·소형 버튼을 위해 오른쪽 가장자리에 고정되는 `trailing` 슬롯입니다. 모든 조각은 선택 사항입니다 — 제목만 있는 행도 정당하고, 기본 슬롯만 있는 행이 자유 형식 사례입니다.

행은 **버튼이 아니라 목록 항목입니다**. 행 전체가 드릴스루할 때는 `clickable`을 설정하십시오: `tabindex="0"`, `hk-list-row-clickable` 클래스(커서, 포커스, 호버 계약), 그리고 행 자체에 포커스가 있을 때 포인터 클릭 *및* Enter / Space에 발생하는 `click` emit이 추가됩니다 — 포커스 가능한 자식에서 버블링된 키는 건드리지 않습니다. Vue 형태에서는 끝 레인 안의 클릭이 그 래퍼에서 멈추므로, 그 레인에 있는 스위치나 삭제 버튼이 자기 누름을 소유하고 행의 드릴스루가 두 번 발생하지 않습니다. Rust 미러도 레인을 감싸지만(`div.hk-list-row-trailing`, 카드 리스트 시트에 스타일링됨) 그 래퍼에는 클릭 중지기가 없습니다: 끝 레인의 누름이 여전히 행 핸들러로 버블링되어 드릴스루까지 발생하며, Vue 형태는 이를 래퍼에서 멈춥니다. [ListRow](./list-row.md)에 같은 차이가 기록되어 있습니다.

```hikari tsx
import { HkCardList, HkListRow, HkBadge } from "@celestia-island/hikari";
import { AlertTriangle, Database, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        title="edge-proxy"
        subtitle="eu-west-1 · 3 replicas"
        v-slots={{ trailing: () => <HkBadge variant="default">healthy</HkBadge> }}
      />
      <HkListRow
        icon={Database}
        title="billing-db"
        subtitle="eu-central-1 · primary"
        v-slots={{ trailing: () => <HkBadge variant="success">synced</HkBadge> }}
      />
      <HkListRow
        icon={AlertTriangle}
        iconTone="warning"
        title="audit-archive"
        subtitle="us-east-1 · read-only replica"
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                title: Some("edge-proxy".to_string()),
                subtitle: Some("eu-west-1 · 3 replicas".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Package),
                title: Some("billing-db".to_string()),
                subtitle: Some("eu-central-1 · primary".to_string()),
                children: empty_vnode(),
            }
            ListRow {
                icon: Some(MdiIcon::Layers),
                title: Some("audit-archive".to_string()),
                subtitle: Some("us-east-1 · read-only replica".to_string()),
                children: empty_vnode(),
            }
        }
    }
}
```

글리프는 의도적으로 다릅니다: Vue 쪽에는 lucide 세트 전체가 있고(`Server`, `Database`), `MdiIcon`은 데이터베이스나 방패 글리프가 없는 고정 열거형이라 가장 가까운 공개 대체물(`CubeOutline`, `Package`, `Layers`)을 씁니다 — 같은 목록이지만 세 가지 그림입니다. 미러에 대한 구조적 참고 두 가지입니다. 첫째, `has_rows`는 명시적 플래그입니다: Rust `Element`는 항상 존재하므로 Vue가 하는 "기본 슬롯이 무엇이든 렌더링했는가?" 탐지를 만들 수 없습니다 — 행을 넘길 때마다 `has_rows: true`를 넘기십시오. 그렇지 않으면 리스트가 빈 분기를 렌더링합니다. 둘째, 미러의 `ListRow`는 `children`을 **요구하며**(기본값이 없습니다), 빈 기본 슬롯은 프렐류드의 빈 텍스트 노드 `empty_vnode()`로 씁니다(`rsx! {}`에는 요소도 중괄호 식도 없어 매크로가 `Expected element, braced expression, or control flow`로 거부합니다). `trailing`은 `Some(rsx! { … })` 슬롯이며 이 샘플에서는 생략되어, TSX 카드에는 배지가 보이는데 Rust 카드에는 없는 이유가 됩니다.

## 빈 상태, 그리고 무엇이 "행 없음"인가

빈 분기는 Vue prop에 대응물이 없는 요점입니다: 컴포넌트는 슬롯 함수가 아니라 기본 슬롯의 **렌더링된** vnode를 살피고, 주석 플레이스홀더, 빈 자식 배열, false 항목들로 된 프래그먼트를 *렌더링된 것이 없음*으로 취급합니다. 이것이 표준 관용구를 동작하게 합니다 — 빈 배열 위의 `<HkListRow v-for="row in rows">`와 `v-if` 행이 모두 빈 것으로 읽히므로, 리스트는 테두리만 있는 빈 카드를 보여 주는 대신 빈 레인으로 접힙니다.

`empty` 슬롯은 **목록 표면 전체**를 대체합니다(`role="list"` 래퍼도, 헤어라인도 없습니다). `empty` 슬롯도 행도 없으면 본문은 카드 안에서 그냥 비어 있습니다. 어느 경우든 리스트는 패딩 없는 카드 안에 있으므로, 빈 상태 레인은 자체 인셋을 공급합니다.

`total`은 스크롤 진행률의 분모입니다: 가장 가까운, 활성화된 [HkScrollProgressDock](./scroll-progress-dock.md)으로 전달되며, 생략하면 독이 전달된 DOM 행을 세는데 — 완전히 전달된 목록에는 맞고, 윈도잉된 목록에는 낮게 어긋납니다.

```hikari tsx
import { HkCardList, HkListRow, HkEmptyState } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const servers = ref<{ id: string; name: string; region: string }[]>([]);

export default () => (
  <div style={frame}>
    <HkCardList
      total={12}
      v-slots={{
        default: () =>
          servers.value.map((server) => (
            <HkListRow
              icon={Server}
              title={server.name}
              subtitle={server.region}
            />
          )),
        empty: () => (
          <HkEmptyState
            title="No servers yet"
            description="Register a host to see it here."
          />
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        CardList {
            has_rows: false,
            empty: Some(rsx! {
                div { style: "padding:32px;text-align:center",
                    p { "No servers yet" }
                    small { "Register a host to see it here." }
                }
            }),
        }
    }
}
```

TSX 카드는 비어 있게 시작해 `empty` 레인을 보여 줍니다. 채워진 목록의 마지막 행을 지우면 호스트 쪽 `v-if` 없이도 같은 레인으로 되돌아갈 것입니다. Rust 카드는 `has_rows: false`로 구동되는 같은 분기이며 `children`이 완전히 생략되어 있는데, 미러의 `CardList`에는 필요 없는 것입니다(`ListRow`만 children을 요구합니다).

## 행 동작: 오버레이 레인과 터치 메뉴

`actions`는 행을 이름 붙은 명령들이 있는 레코드로 바꿉니다. 포인터 장치에서는 배열이 아이콘 버튼의 인라인 레인으로 렌더링되고, 각 버튼은 `name`으로 이름 붙습니다(그 문자열이 버튼의 접근 가능한 이름이 *이자* 툴팁입니다). `danger`는 파괴적으로 칠하고 `disabled`는 누름을 거부합니다. 레인은 `actionsLabel`로 이름 붙은 `role="toolbar"`로 감싸이며 호버 / 포커스 위드인에서 드러납니다 — 숨겨진 동안 행에 너비를 쓰지 않습니다. `actionsMode: "persistent"`는 레인을 흐름 안으로 옮겨 계속 보이게 합니다.

터치 우선 클라이언트(`hover: none` 또는 `pointer: coarse`)에서는 같은 `actions` 배열이 `HkMenu` 팝업을 여는 단일 ⋯ 트리거가 됩니다. 거기서는 툴팁이 결코 발생하지 않기 때문입니다. 이 전환은 자동이며, `actionsMenuLabel`이 트리거와 메뉴 제목의 이름을 댑니다(`actionsLabel`로 대체됩니다). 행 안을 탭하면 오버레이 레인이 드러나고, 다른 곳을 탭하면 닫힙니다.

모든 동작에는 `name`이 필요합니다. 메뉴 선택이 되돌아 매핑되는 키이므로 이름이 같은 두 동작은 같은 항목입니다 — 행마다 고유하게 유지하십시오.

```hikari tsx
import { HkCardList, HkListRow, HkSwitch, type HkListRowAction } from "@celestia-island/hikari";
import { Bell, Pencil, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const notify = ref(true);

const actions: HkListRowAction[] = [
  { name: "Edit alert", icon: Pencil, onSelect: () => {} },
  { name: "Mute", icon: Bell, onSelect: () => { notify.value = !notify.value; } },
  { name: "Delete alert", icon: Trash2, danger: true, onSelect: () => {} },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        title="Disk usage above 90%"
        subtitle="eval on every 5 minutes"
        actions={actions}
        actionsLabel="Alert actions"
        v-slots={{
          trailing: () => (
            <HkSwitch
              modelValue={notify.value}
              onUpdate:modelValue={(v: boolean) => { notify.value = v; }}
            />
          ),
        }}
      />
      <HkListRow
        title="Certificate expires in 7 days"
        subtitle="checked nightly"
        actions={actions}
        actionsLabel="Alert actions"
        actionsMode="persistent"
        v-slots={{ trailing: () => <span>email</span> }}
      />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("Disk usage above 90%".to_string()),
                subtitle: Some("eval on every 5 minutes".to_string()),
                trailing: Some(rsx! { span { "on" } }),
                children: empty_vnode(),
            }
            ListRow {
                title: Some("Certificate expires in 7 days".to_string()),
                subtitle: Some("checked nightly".to_string()),
                trailing: Some(rsx! { span { "email" } }),
                children: empty_vnode(),
            }
        }
    }
}
```

액션 레인은 Vue 전용입니다. 미러는 행 껍데기, 아이콘 칩, 제목 / 부제 / 기본 슬롯, 끝 슬롯을 갖지만 `actions` / `actionsMode` / `actionsLabel` / `actionsMenuLabel`은 갖지 않으므로, 행별 명령이 필요한 Rust 리스트는 그것들을 `trailing`이나 기본 슬롯 **안에** 렌더링하고 클릭 처리(와 터치 메뉴)를 스스로 맡습니다. 명령이 두 형태에서 똑같이 동작해야 한다면, Rust 호스트에는 미러가 실제로 지닌 [HkTable](./table.md)의 `manageable` 칼럼이 더 나은 선택입니다.

`HkCardList` 자체의 Vue prop 목록은 짧습니다 — `total` 하나뿐입니다. 이 페이지가 설명하는 나머지 Vue API는 `HkListRow`(그 prop, `click` emit, 슬롯)에 있으며, 위의 생성된 표는 이를 다루지 않습니다: 그 표는 페이지의 `component.vue` / `component.rust` 이름으로 생성되고, 행은 두 번째 내보내기입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `total` | `Number` | `undefined` | — |

### Rust

**속성** — `CardList`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `has_rows` | `bool` | `false` | Whether the default slot actually rendered any row (Vue probes the vnode array; see the header delta). |
| `empty` | `Option<Element>` | `None` | The empty slot: rendered INSTEAD of the list surface when `has_rows` is false (Vue: the `empty` slot). |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 행 목록은 실제 `role="list"`이고 자식은 `role="listitem"`이므로 스크린 리더가 항목 수를 알립니다. 아이콘 칩은 계약상 장식(`aria-hidden`)이므로 행의 의미는 제목 / 부제 텍스트에 살아야 합니다 — 유일한 레이블을 칩에 넣지 마십시오.
- `clickable` 행은 Enter / Space 핸들러가 있는 `<div role="listitem" tabindex="0">`입니다: 도달 가능하고 활성화 가능하지만 링크도 버튼도 아니어서, 고유한 role 없이 목록 항목으로 알려집니다 — 내비게이션으로 알려져야 하는 드릴스루는 대신 행의 메인 콘텐츠 안에 `<button>`이나 `<a>`를 감싸야 합니다. Vue 형태에서는 포커스 가능한 자식(스위치, 레인 버튼)에 누른 키가 그 자식에게 맡겨집니다. 미러의 키 핸들러에는 그런 대상 검사가 없으므로, 클릭 가능한 Rust 행 안에서 포커스된 컨트롤에 Enter를 누르면 행의 `onclick`도 함께 실행됩니다.
- 포인터 액션 레인은 `actionsLabel`로 이름 붙은 `role="toolbar"`이며, 동작마다 이름 붙은 버튼이 하나씩 있습니다. `actionsLabel`이 없으면 툴바는 이름이 없습니다. 터치 형태는 `aria-expanded`가 팝업을 따르는 단일 `aria-haspopup="menu"` 트리거입니다.
- 끝 레인과 액션 레인 안의 클릭은 그 래퍼에서 멈추므로, 그 레인의 버튼은 키보드 Enter가 합성한 클릭을 포함해 행의 드릴스루를 결코 발생시키지 않습니다.
- `total`은 진행률 분모일 뿐입니다. 리스트 자체가 그것을 알리지 않으며, 진행률을 보고하는 표면은 독의 필입니다.

## 관련 컴포넌트

- [HkTable](./table.md) — 레코드에 너비, 정렬, 선택, 일괄 행 동작이 필요할 때의 칼럼 그리드입니다.
- [HkEditableTable](./editable-table.md) — 검증과 함께 인라인 편집을 하는 편집 가능한 그리드입니다.
- [HkSectionCard](./section-card.md) — 제목, 힌트, 푸터 주석으로 목록을 감싸는 제목 있는 섹션입니다.
- [HkScrollProgressDock](./scroll-progress-dock.md) — `total`이 공급하는 필로, 긴 목록의 행을 셉니다.
- [HkEmptyState](./empty-state.md) — 이 리스트의 `empty` 슬롯이 보통 렌더링하는 표준 빈 레인입니다.
