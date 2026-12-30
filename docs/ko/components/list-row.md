---
title: 리스트 행
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow 리스트 행

`HkListRow`는 카드 리스트의 항목 하나입니다. 선택 사항인 톤 색조 아이콘 칩, 메인 열(제목, 부제, 자유 형식의 기본 슬롯), 그리고 배지, 스위치, 버튼을 위해 인라인 끝쪽에 고정된 후행 열로 이루어집니다. 행은 기본적으로 `role="listitem"`이며, 요청할 때만 컨트롤이 됩니다. `clickable`이 행 전체의 드릴스루(커서, 호버 워시, 포커스 링, 탭 정지점, Enter와 Space)를 더합니다. 구성 — 테두리가 있는 표면, 한 끗 차이의 인셋으로 나란히 놓인 행들, 결코 맨 `ul` / `ol`이 아닌 것 — 은 콘솔 패밀리의 "카드 행" 표준이며, 컴포넌트가 되기 전에 열 개의 뷰에 복사-붙여넣기되어 있었습니다.

- 이 행들을 쌓고 리스트 표면, 가는 구분선, 빈 상태를 소유하는 띠는 [CardList](./card-list.md)입니다. 이 페이지는 행만 다룹니다.
- 각 항목이 위에서 아래로 읽는 레코드일 때 행을 사용하십시오. 서버, 테마, 저장된 쿼리 같은 것입니다. 데이터가 표 형식 — 레코드마다 비교 가능한 여러 열 — 이라면 리스트 대신 테이블입니다.
- 행에는 두 종류의 행 수준 컨트롤이 있습니다. `trailing` 슬롯(항상 보이고 레코드 자체 콘텐츠의 일부)과 `actions` 차선(이름 레이블이 붙고 걸리기 전까지 숨어 있는 아이콘 버튼)입니다. `trailing` 슬롯은 행이 쉬는 컨트롤을 두는 곳이고, `actions`는 행의 옵션 메뉴가 사는 곳입니다.
- 항목 하나짜리 `actions` 배열은 [RowActions](./row-actions.md)와 같은 "행 동작" 발상입니다. 라이브러리의 나머지가 쓰는 독립형 트리거 더하기 팝업 컴포넌트입니다. 둘은 마크업이 다른 서로 다른 컴포넌트이며, 어느 것을 쓸지는 마지막 절의 주제입니다.

## 임포트

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

Rust 형태는 평범한 함수 `ListRow(ListRowProps { … })`이고, `rsx!` 안에서 요소 형태는 `ListRow { … }`이며 모든 prop을 생략할 수 있습니다. 컴포넌트에는 자체 스타일시트가 없고, 그 규칙은 카드 리스트의 시트에 있으며 Rust 레지스트리는 이를 이미 `card-list` 아래에 담고 있습니다.

## 구성: 아이콘, 메인 열, 후행

행은 최대 다섯 셀로 이루어진 플렉스 줄입니다. `icon`(Vue: 어떤 아이콘 컴포넌트든)은 표준 `HkIconChip` 안에 렌더링되고, `iconTone`은 스탯 카드 팔레트에서 색조를 고릅니다. 기본값은 `primary`이고, `success`, `warning`, `error`, `info`, `muted`가 더 있습니다. 그다음 메인 열이 옵니다. `title`과 `subtitle`은 각각 자기 줄을 받고 둘 다 행을 넓히지 않고 말줄임되며, 기본 슬롯은 그 아래에 행의 자유 형식 본문으로 렌더링됩니다. 후행 셀은 `trailing` 슬롯으로, 인라인 끝쪽으로 밀리고 슬롯이 무언가를 담을 때만 렌더링됩니다.

`icon`을 빼면 칩 셀 전체가 빠지므로 메인 열이 행 자체의 인셋에서 시작합니다. Vue는 `icon`을 컴포넌트로 타입 짓고 칩 자체의 글리프 크기로 마운트하며, Rust 미러는 타입이 지정된 `MdiIcon`을 받아 같은 칩을 렌더링하므로, 두 형태는 글리프 배선만 다르고 동일한 상자를 만듭니다.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

행의 자유 형식 본문은 기본 슬롯(Vue `slots.default`, Rust `children`)이며, 메인 열 안 부제 뒤에 렌더링됩니다. 진행 막대, 태그 행, 문단 — 후행 컨트롤이 아니라 레코드 정체성의 일부인 모든 것 — 을 두는 자리이고, 그래서 슬롯이 메인 열 옆이 아니라 안에 있습니다.

## 드릴스루와 가장자리에서 멈추는 클릭

`clickable`은 행 전체를 누름 대상으로 만듭니다. 포인터 커서와 호버 워시를 설정하고, 행에 `tabindex="0"`을 주며, Enter와 Space가 원본 이벤트와 함께 `click`을 발생시키게 합니다. 포인터 누름이 발생시키는 것과 같은 이벤트입니다. `clickable`이 없으면 행은 무반응입니다. 탭 정지점도, 핸들러도, 커서 변화도 없습니다.

그와 함께 두 가지 가드가 옵니다. `trailing` 열 안과 `actions` 차선 안의 누름은 자기 래퍼에서 멈추므로, 후행 셀에서 토글한 스위치나 동작 차선의 삭제 버튼이 행을 함께 선택하는 일은 없습니다. 2026-11-13 현장 보고는 행을 함께 여는 행별 삭제였습니다. 키보드는 포커스된 버튼에서 평범한 버블링 `click`을 합성하므로, 가드는 컨테이너에 있고 두 경로를 모두 덮습니다.

**[D]** 그 가드 때문에 키보드 순회가 두 형태에서 달라지기도 합니다. Vue는 행의 keydown 핸들러에서 `e.target !== e.currentTarget`을 검사하고 포커스 가능한 자식에서 올라오는 키를 그냥 둡니다. Rust 미러에는 이벤트 대상이 없으므로 그 keydown 핸들러가 키를 읽고 동작합니다. 버블링 가드는 미러가 아니라 Vue의 추가 검사를 통해 표현됩니다.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

Rust `ListRow`는 `click` 발생을 `onclick`으로 받습니다. 미러는 이를 두 번 복제해 포인터 핸들러에 한 번, keydown 핸들러에 한 번 넣으므로, 두 호출 지점이 핸들러 값 하나를 공유하고 어느 쪽 갈래도 그보다 오래 살지 않습니다. 아래의 Vue 형태가 상호작용형입니다. 첫 행은 눌리면 집계를 갱신하고, 둘째 행의 스위치는 그것을 건드리지 않고 토글되며, 그것이 실제로 동작하는 전파 정지 계약입니다.

## 동작 차선: 오버레이, 상시 표시, 터치 메뉴

`actions`는 행의 옵션 컨트롤 배열입니다. `{ name, icon?, danger?, disabled?, onSelect }`입니다. `name`은 필수이며 버튼의 유일한 정체성입니다. 포인터 기기에서는 툴팁 텍스트이고, 툴팁이 결코 발생하지 않는 터치에서는 메뉴 행의 레이블입니다.

`actionsMode`가 배치를 고릅니다. `overlay`(기본값)는 배열을 흐름 밖에 둡니다. 행의 폭을 전혀 쓰지 않고, 숨겨져 있으며, 걸리는 동안(포인터 기기에서는 호버나 키보드 포커스, 터치에서는 탭) 후행 콘텐츠를 임시로 덮습니다. `persistent`는 배열에 마지막 열을 주고 보이게 유지합니다. `role="toolbar"`와 `actionsLabel`이 전자 배치의 차선에 이름을 붙입니다.

차선에는 기기가 아니라 prop이 고르는 두 번째 얼굴도 있습니다. 터치 우선 뷰포트에서 행은 동작별 버튼 대신 `⋯` 트리거 하나를 렌더링합니다. 그 트리거는 `aria-haspopup="menu"`와 `aria-expanded`를 지니고, 행이 동작 이름인 팝업 메뉴를 열며, 고른 동작의 `onSelect`만 실행됩니다. `actionsMenuLabel`은 그 트리거와 메뉴 제목에 이름을 붙이고, 없으면 `actionsLabel`로 대체됩니다.

차선은 Vue 전용입니다. Rust `ListRow`에는 `actions`도, `actionsMode`도, 터치 트리거도 없습니다. Rust 행의 컨트롤은 호스트가 `trailing`에 넣는 것입니다.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

차선의 누름을 담는 이벤트는 없으므로 행은 여전히 정확히 하나의 발생 — `click` — 을 가지며, 차선은 결코 그것을 만들지 않습니다. 각 동작 자체의 `onSelect`가 보고이고, [Tabs](./tabs.md)의 붙은 `actions`의 동작별 콜백과 정확히 같습니다.

## 행 안의 행 동작, 그리고 옆의 RowActions

이제 두 컴포넌트가 "행 위의 `⋯`"를 제공하며, 둘은 교환 가능하지 않습니다.

- **차선**(이 컴포넌트의 `actions`)은 리스트 행의 속성입니다. 포인터 기기에서는 이름이 붙은 아이콘 버튼의 툴바이고 터치에서는 메뉴 트리거 하나이며, 행 자체의 마지막 열 안에 살고, `HkListRowAction` 배열로 채워집니다.
- **`HkRowActions`**는 선택 사항인 `HkMenu` 팝업, `open` / `select` 발생, `size` 단계, 지역화된 기본 레이블을 가진 독립형 고스트 아이콘 버튼입니다. 테이블과 카드 리스트가 아닌 다른 컨테이너를 위한 일반 행 컨트롤 어포던스입니다. [RowActions](./row-actions.md)를 참조하십시오.

평범한 `⋯` 더하기 메뉴 어포던스를 원하는 카드 리스트는 차선을 쓰는 대신 `trailing`에 `HkRowActions`를 넣을 수 있고, 테이블 행은 `HkRowActions`를 쓰며 차선이 전혀 없습니다.
<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**속성** — `ListRow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 값, chevron, 비활성 행

`value`는 메인 열과 trailing 슬롯 사이에 오른쪽 정렬 상태 텍스트 열을 더합니다 — "On", "Auto", 개수 등 — 말줄임 스타일이라 긴 값이 trailing 컨트롤을 행 밖으로 밀지 않습니다. `chevron`은 trailing 슬롯 뒤에 장식용 `ChevronRight`를 붙입니다(aria-hidden): 드릴인 가능한 행을 표시하면서 레이블을 더하지 않습니다.

`disabled`는 행 전체를 비활성으로 표시합니다 — `aria-disabled="true"`를 렌더하고 탭 정지점과 클릭 가능한 호버 계약을 제거하며, 클릭 가능한 행은 포인터 누름과 Enter 또는 Space에서 `click`을 더 내지 않습니다. trailing 내용은 자체 stopPropagation 보호를 유지하므로 호스트가 활성으로 남긴 스위치나 버튼은 계속 자기 누름을 소유합니다.

Rust 미러는 같은 세 필드(`value: Option<String>`, `chevron: bool`, `disabled: bool`)를 가져 동일한 `hk-list-row-value`, `hk-list-row-chevron`, `hk-list-row-disabled` 마크업을 렌더하며, 비활성 행은 tabindex와 클릭·keydown 핸들러를 걷어냅니다.

## 접근성

- 행은 `role="listitem"`입니다. `CardList`가 그 주위에 `role="list"`를 공급하며, 둘은 짝입니다. 리스트 밖의 리스트 항목은 특별한 무엇으로도 알려지지 않습니다.
- 행을 닿을 수 있게 만드는 것은 `clickable`입니다. `tabindex="0"`과 Enter / Space 핸들러를 더하므로, 행은 탭 정지점 하나가 되어 역할을 주장하지 않고 버튼처럼 동작합니다. 이미 탐색하는 컨테이너(링크로 감싼 타일) 안의 `clickable` 행은 한 정지점에 활성화를 둘 넣게 됩니다.
- 아이콘 칩은 `aria-hidden`이므로 아이콘만 있는 행에는 접근 가능한 텍스트가 전혀 없습니다. 그런 행에는 제목이나 부제를 주거나, 기본 슬롯이 칩을 대신할 텍스트를 담게 하십시오.
- **[D]** 칩의 기본 색조가 다릅니다. Vue의 `iconTone`은 `primary`가 기본값이지만, Rust `icon_tone` 필드는 자체 `#[default]`를 지니지 않아 `StatTone`의 기본값인 `muted`로 떨어집니다. 기본 칩으로 시작해야 하는 Rust 행은 `icon_tone: StatTone::Primary`를 명시적으로 넘겨야 하며, 생략하면 Vue 행이 색조를 입은 칩을 보여 줄 자리에 회색 칩이 렌더링됩니다.
- 각 동작의 `name`은 버튼의 접근 가능한 이름(`aria-label`)이며 장식이 아닙니다. `name`이 없는 동작은 이름 없는 버튼을 렌더링합니다. `actionsLabel`은 툴바에 이름을 붙이므로, 차선은 막 붙은 버튼들의 나열이 아니라 "Record actions, toolbar"로 도착합니다.
- 터치에서는 차선이 `aria-haspopup="menu"`와 `aria-expanded`를 가진 트리거 하나로 접히므로 열림 상태가 알려집니다. 메뉴의 행들은 포인터 차선이 툴팁으로 보여 주는 것과 같은 이름을 지닙니다.
- 클릭 가드는 미관이 아니라 의미론입니다. 없으면 행 수준 삭제가 함께 드릴스루되고, 키보드 사용자는 Enter 한 번으로 두 동작을 모두 얻습니다.

## 관련 컴포넌트

- [CardList](./card-list.md) — 행을 쌓고, 가는 선을 그리고, 빈 상태를 렌더링하는 표면입니다.
- [RowActions](./row-actions.md) — 카드 리스트 항목이 아닌 행을 위한, 독립형 `⋯` 트리거와 그 메뉴입니다.
- [Badge](./badge.md) — 후행 셀의 흔한 콘텐츠입니다.
- [Switch](./switch.md) — 클릭 가드를 증명하는 후행 컨트롤: 행을 열지 않고 토글됩니다.
- [IconChip](./icon-chip.md) — 선행 아이콘이 렌더링되는 칩으로, 색조 팔레트를 갖습니다.
