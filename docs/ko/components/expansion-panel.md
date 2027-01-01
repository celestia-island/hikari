---
title: 확장 패널
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel 확장 패널

`HkExpansionPanel`은 접을 수 있는 섹션입니다: 전체 폭 헤더 행 하나 — 제목, 선택적 부제, 선택적 끝 동작, 화살표 — 가 `aria-expanded`를 지닌 단일 버튼으로, 그 아래에 `grid-template-rows: 0fr → 1fr` 기법으로 열리는 본문이 있습니다. 그 기법 덕분에 본문은 측정 없이 어떤 것이든 담을 수 있습니다: 어떤 콘텐츠 높이에서도 부드럽게 접히고, 애니메이션 중에 잘리지 않으며, `max-height` 추측처럼 막다른 길로 가지 않습니다.

- 그 밖에는 긴 칼럼 안에서 사용자가 필요할 때 여는 설정이나 세부 그룹에 사용하십시오. 카드 본문이 있는 제목 섹션은 `HkSectionCard`, 페인을 바꾸는 탭 스트립은 `HkAdaptiveTabs`입니다.
- 액션 슬롯은 "이 그룹 편집"이 사는 곳입니다: 헤더의 화살표 앞 끝 영역에 렌더링되고 자체 클릭을 삼키므로, 인라인 동작이 패널을 토글하는 일은 결코 없습니다.
- 패널이 닫혀 있을 때 본문은 마운트된 채 남습니다 — 스타일시트가 높이 0의 그리드 트랙으로 접고 히트 테스트와 포커스에서 숨깁니다 — 그래서 아래 스냅샷들은 닫힌 상태를 빈 껍데기가 아니라 실제 패널로 보여 줍니다.

## 임포트

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `ExpansionPanel(ExpansionPanelProps { … })`이며, 구조체는 프렐류드에 있습니다. 모든 필드에 기본값이 있으므로 `rsx!` 안에서 모든 prop을 생략할 수 있습니다. Vue와의 대응은 세 가지 이름 변경을 빼면 직접적입니다: `modelValue`는 `open`이고, `#title` / `#subtitle` 슬롯은 `title_slot` / `subtitle_slot`(`Some(rsx! { … })`)이며, `#action` 슬롯은 `action`, 기본 슬롯은 `children`입니다.

미러는 **제어형 전용**입니다 — `open`과 `on_open_change` — Rust 프레임워크에는 인스턴스별 컴포넌트 상태가 없으므로 Vue의 비제어 `defaultOpen` 씨앗에는 대응물이 없습니다. Vue 형태의 두 이벤트 emit(`update:modelValue`, 그다음 `toggle`)은 단일 `on_open_change` 콜백으로 접히며, 이 콜백은 패널이 *갖게 될* 값(`!open`)으로 발생하고 현재 값을 갖는 것으로 발생하지 않습니다. 접기 자체는 **네이티브**입니다(W289): Rust 형태는 `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>`를 렌더링하고 헤더는 `<summary class="hk-expansion-panel-header">`에 놓이므로, 정적 `render_to_html()` 임베드(문서 페이지 포함)는 런타임 없이 키보드까지 포함해 접을 수 있습니다. `summary` 자체의 `onclick`은 네이티브 토글과 나란히 가며 그것을 결코 막지 않습니다: 런타임 호스트는 여전히 `on_open_change(!open)`를 받아 제어된 프레임을 다시 렌더링하고(`open` / `data-open` / `aria-expanded`도 다시 동기화됨) 정적 임베드는 핸들러를 버리고 브라우저가 접게 합니다.

## 헤더: 제목, 부제, 동작

`title`은 평범한 문자열이고 호출 지점이 i18n을 해석합니다. `subtitle`은 그 아래의 선택적 둘째 줄입니다(개수, 상태, 단위 — "9 colors"). 둘 다 슬롯 재정의를 지니며(Vue의 `#title` / `#subtitle`, Rust의 `title_slot` / `subtitle_slot`), 슬롯이 prop보다 우선합니다.

`#action` 슬롯은 텍스트와 화살표 사이에 앉습니다. 그 래퍼는 클릭 전파를 멈추므로, 거기 놓인 버튼은 패널을 접지 않고 눌립니다 — Vue에서는 래퍼 자체 `onClick`의 `stopPropagation`, Rust에서는 래퍼의 `onclick`에 같은 호출을 씁니다. 화살표는 `aria-hidden`이고 패널이 열려 있는 동안 180° 회전합니다. 헤더의 `aria-expanded`가 이미 상태를 담고 있으므로 회전은 시각적일 뿐입니다.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

Rust 스냅샷은 닫힌 상태에서 멈춥니다: 헤더가 렌더링되고, 화살표는 정지 회전에 있으며, 본문은 높이 0의 트랙으로 DOM에 있습니다. 스냅샷은 *핸들러*를 결코 실행하지 않지만, 접기가 네이티브 `<details>`이므로 브라우저에서 summary를 누르면 실제로 열립니다(본문은 시트의 `details[open]` 규칙을 통해 같은 `0fr → 1fr` 트랙을 따릅니다). 정적 독자가 두 프레임을 모두 보도록 열린 상태는 여전히 자체 예제로 렌더링됩니다(다음 절).

## 제어된 열림: 두 상태

Vue에서 열림 상태에는 두 출처가 있습니다. `modelValue`를 넘기면 패널이 그것을 지켜봅니다: 값이 바뀔 때마다 패널 자체의 내부 열림 플래그로 복사되고, 헤더가 그것을 렌더링합니다. `modelValue`를 생략하면 대신 비제어가 됩니다 — `defaultOpen`이 내부 열림 플래그를 한 번 씨앗으로 깔고 이후에는 헤더가 그것을 뒤집습니다.

누름이 하는 일은 두 모드에서 같으며, 알아 둘 단계가 하나 있습니다: 헤더가 먼저 내부 열림 플래그를 토글한 뒤 새 값과 함께 `update:modelValue`와 `toggle`을 발생시킵니다. `v-model`(또는 여기의 두 prop)을 바인딩한 호스트는 바인딩이 `modelValue`를 쓸 때 플래그를 다시 일치시킵니다. 이벤트는 듣지만 `modelValue`를 결코 쓰지 않는 호스트도 눈에 보이게 열리는 패널을 얻게 됩니다. 컴포넌트 내부에서 내부 열림 플래그의 이동을 막는 것이 없기 때문입니다. *상수* `modelValue`를 넘기는 호스트는 그것을 다시 쓰지 않으므로 prop은 그대로인데 내부 열림 플래그는 움직입니다. 워처는 값 변화에서만 실행되므로, 보이는 상태가 당신이 제어한다고 생각하는 prop에서 멀어질 수 있습니다. 패널이 호스트를 따라야 한다면 리터럴이 아니라 값을 바인딩하십시오.

Rust에는 출처가 하나 — `open` — 이고 내부 플래그는 아예 없습니다. `on_open_change`를 무시하는 호스트는 결코 움직이지 않는 패널을 얻으며, 그래서 미러가 "상태는 호스트에 산다"에 대한 정직한 형태입니다.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

Vue 블록은 의도적으로 세 형태를 모두 보여 주고 Rust 블록은 의도적으로 그러지 않습니다: `defaultOpen`과 "패널이 플래그를 소유"는 미러에 없는 상태이므로, 두 번째 Rust 패널은 비제어 패널인 척하는 대신 다른 제목으로 제어된 열림 형태를 반복합니다.

## 본문 패딩, 그리고 그것이 클립에 없는 이유

본문의 인셋은 그리드 트랙이 클립하는 요소가 아니라 안쪽 래퍼(`hk-expansion-panel-content-inner`)에 삽니다. 그것은 미관 문제가 아닙니다: 패딩이 있는 그리드 항목은 0으로 접힐 수 없으므로, 세로 패딩이 `0fr` 트랙에도 남아 닫힌 패널마다 헤더 아래에 잔여 밴드가 됩니다 — 이 구조가 고치는 "접힌 카드 아래의 이상한 패딩"입니다. 인라인 패딩은 헤더와 일치하므로(12px) 본문 텍스트가 제목과 정렬되고, 클립 자체는 패딩 없이 남습니다.

닫힌 본문은 닫는 애니메이션이 끝나면 `visibility: hidden`도 전환되는데, 이것이 접힌 패널이 아무도 볼 수 없는 콘텐츠로 포커스 정지와 포인터 히트를 새지 않게 합니다. `prefers-reduced-motion: reduce` 아래에서는 화살표, 본문, 콘텐츠가 전환을 완전히 떨어뜨리므로, 패널은 애니메이션되는 대신 즉시 열리고 닫힙니다.

`disabled`는 패널 전체를 55%로 흐리게 하고, `data-disabled`를 쓰며, 헤더에 `aria-disabled`와 네이티브 `disabled`를 추가합니다 — 본문은 현재 상태를 그대로 유지하고, 누름은 무엇도 발생시키기 전에 무시됩니다.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**속성** — `ExpansionPanel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 헤더 행 전체가 하나의 `<button type="button">`이므로 제목, 부제, 모든 액션 슬롯이 한 덩어리로 눌립니다: 행에서 Enter나 Space가 패널을 토글하고, 행의 접근 가능한 이름은 텍스트 콘텐츠입니다 — 제목이 먼저, 부제가 둘째입니다.
- `aria-expanded`는 헤더에 있고 두 형태 모두에서 상태를 따릅니다(`"true"` / `"false"`). 화살표는 `aria-hidden`이므로 회전은 장식이고 상태는 속성에서 한 번만 알려집니다. Rust에서 헤더는 네이티브 `<summary>`이므로 브라우저는 `<details>` 요소 자체의 시맨틱에서 열림 상태를 *추가로* 알립니다. 정적 임베드는 사용자가 접을 때 `aria-expanded` 속성을 다시 동기화하지 않습니다(네이티브 disclosure 알림이 권위입니다). 런타임 호스트는 다시 렌더링해 다시 동기화합니다.
- 본문은 닫혔을 때도 DOM에 남고 CSS만으로 숨겨집니다(`grid-template-rows: 0fr`과 `visibility: hidden`이 클립과 안쪽 래퍼에 적용됩니다). `display: none`도 아니고 제거되지도 않으므로, 읽기 모드가 숨겨졌으나 존재하는 박스를 어떻게 훑는지에 따라 콘텐츠는 "건너뜀"과 "알려짐" 사이 어디에도 놓일 수 있습니다. 닫힌 패널을 없는 것으로가 아니라 시각적으로 숨겨진 것으로 취급하십시오: 접힘에 의존해 본문을 접근성 트리 밖에 두려 하지 마십시오.
- `disabled`는 헤더 버튼에 `aria-disabled="true"`와 네이티브 `disabled`를 함께 쓰고, 이는 헤더를 Tab 순서에서도 빼냅니다 — 비활성화된 패널은 사용자가 눌러 볼 수 있는 오류가 아니라 도달할 수 없는 것입니다. Rust에는 `<summary>`용 `disabled` 속성이 없습니다: 미러는 `aria-disabled="true"`를 쓰고 래퍼에 `data-disabled`를 두며 `tabindex="-1"`로 헤더를 Tab 순서에서 빼냅니다(포커스할 수 없는 summary는 Enter / Space로 접을 수 없습니다. `pointer-events: none`만으로는 키보드를 결코 막지 못합니다). 시트도 포인터 누름을 막습니다.
- 액션 슬롯의 래퍼는 클릭 전파를 멈추지만 role을 더하지 않습니다: 안의 상호작용 컨트롤은(`HkButton`에서처럼) 그 자체로 실제 버튼이어야 합니다. 그렇지 않으면 보조 기술에 이름이 없고 키보드로 닿을 수 없습니다.
- Rust 미러도 같은 페인트 마커를 출력합니다 — 래퍼의 `data-open` / `data-disabled`, 헤더의 `aria-expanded`와 비활성 속성 — 두 쪽이 같은 스타일시트를 렌더링하기 때문입니다. 차이는 플래그가 호스트에서 온다는 것과 요소가 `<div>/<button>`이 아니라 네이티브 `<details>/<summary>`라는 것입니다.

## 관련 컴포넌트

- [MenuSection](./menu-section.md) — 캡션이 붙은 행 묶음으로, 본문을 펼치는 대신 메뉴 안에서 묶는 용도입니다.
- [MenuActionItem](./menu-action-item.md) — 패널 본문이 흔히 담는 메뉴 행들입니다.
- [AdaptiveTabs](./adaptive-tabs.md) — 접히는 패널을 쌓는 대신 페인을 바꾸는 탭 스트립입니다.
- `HkSectionCard` — 아무것도 접히지 않을 때의, 카드 본문을 지닌 제목 섹션입니다.
- `HkTabs` — `HkAdaptiveTabs`가 좁은 뷰포트에서 접는 스트립입니다.
