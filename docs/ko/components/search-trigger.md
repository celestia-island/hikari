---
title: SearchTrigger 검색 트리거
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger 검색 트리거

`HkSearchTrigger`는 헤더의 **검색** 어포던스입니다. [FilterTrigger](./filter-trigger.md)의 정확한 크롬 쌍둥이로, 크롬 동작 사다리의 고스트 아이콘 버튼(넓을 때 ghost/32, 좁을 때 ghost/28)에 Search 글리프를 달고, 필드 하나짜리 키워드 패널을 앵커하며, 키워드가 활성인 동안 같은 초록 오른쪽 아래 점을 답니다. 그래서 "이 페이지는 필터링됨"과 "이 페이지는 검색됨"이 한눈에 같게 읽히고, 두 버튼이 같은 헤더 행에 앉습니다.

- 페이지가 하나의 키워드로 텍스트 네임스페이스(명단, 카탈로그)를 검색할 때 쓰십시오. 늘 보이는 검색 필드에는 [SearchInput](./search-input.md)을 직접 쓰고, 구조화된 조건에는 [FilterTrigger](./filter-trigger.md)나 [FilterPanel](./filter-panel.md)을 쓰십시오.
- 키워드와 무엇이 일치하는지는 **호스트의 일**입니다. 각 페이지가 자기 열에 맞춰 매핑합니다. 이 컴포넌트는 트리거 하나, 패널 하나, 키워드 하나를 소유합니다.
- 키워드는 일급 지우기를 갖습니다. 빈 초안은 곧바로 `""`를 확정하고, 지우기에 별도 동사가 결코 필요하지 않습니다.

## 임포트

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

Rust 형태는 `SearchTrigger(SearchTriggerProps { … })`입니다. 키워드(`model_value`)와 `placeholder`, `label`, `debounce`, `min_length`, `placement`, `narrow`, 그리고 자체 제어 prop 셋(`open`, `draft`)과 그 라이터들을 받습니다. `rsx!` 안에서 모두 생략할 수 있습니다. 키워드 없음, placeholder 없음, `debounce` 300, `min_length` 1, `bottom-end`입니다.

## 확정 모델: 초안, 디바운스, 최소 길이

패널은 `modelValue`에 세 경계에서 확정하는 **지역 초안**을 들고 있습니다. 타이핑 중 디바운스(기본 300ms, 타이머는 `HkSearchInput` 안에 있음), Enter에서 즉시, 그리고 초안이 비게 될 때 즉시입니다. 마지막이 중요합니다. 디바운스된 지우기는 필드가 비어 보인 뒤에도 활성 점을 남길 것입니다. `minLength`(하한 1)보다 짧은 비어 있지 않은 초안은 확정하지 않으므로, 패널 편집은 확정 가능해질 때까지 공짜입니다. 빈 초안은 언제나 통과하는데, 지우기는 질의가 아니라 동사이기 때문입니다. 활성 키워드와 같은 초안은 무동작입니다.

패널을 닫으면 초안을 플러시합니다(`commit(draft)`). 그래서 디바운스 창 안의 키 입력도 호스트에 도달합니다. 팝오버가 해체되고, 그 해체가 입력 필드의 타이머를 죽이기 때문입니다.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

두 카드 모두 활성 키워드("atlas")와 켜진 점으로 시작합니다. TSX 트리거를 열고 타이핑하십시오. 키워드는 디바운스되어 갱신되고, Enter는 즉시 확정하며, 필드를 비우면 점이 즉시 지워집니다. Rust 카드는 닫힌 트리거의 스냅숏이며, 패널과 타이핑은 거기서 결코 실행되지 않습니다.

## 상태 하나, 형태 둘: Vue는 ref에 두고 Rust는 prop으로 받는 것

Vue는 컴포넌트 안에 세 가지를 둡니다. `open`, `draft`, 그리고 (팝오버를 통해) 포커스입니다. Rust 형태는 `open`과 `draft`를 prop으로 받고 `on_open_change`, `on_draft_change`, `on_value_change`로 보고합니다. **열림 경계 시드**(패널이 열리면 `draft := model_value`)와 입력 필드의 **포커스 잡기**는 호스트 일입니다. 미러에는 감시자도 요소 핸들도 없기 때문입니다. 확정 게이트는 순수 함수 `search_trigger_commit_value(value, min_length, model_value, disabled)`로 내보내지며, 모든 라이터(입력 필드의 검색 이벤트, 즉시 지우기, Apply 플러시)가 그것을 통과합니다.

**디바운스도 Rust에서는 호스트의 것입니다.** 미러된 `SearchInput`은 이 런타임에서 렌더 범위 타이머가 재렌더를 넘겨 살지 못한다고 문서화하므로, `debounce`는 그쪽에서 받기만 하고 무효이며 `onsearch`는 Enter에서만 발생합니다. 300ms 창을 원하는 Rust 호스트는 직접 예약하고 만료되면 확정 게이트를 호출합니다.

`narrow` 프레임은 확인 버튼 하나("Apply")를 더하며, 그것은 **초안을 플러시한 다음 닫습니다**. Vue의 닫기 핸들러가 쓰는 같은 순서입니다.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

두 Rust 트리거는 각 폼 팩터에서 패널을 연 것입니다. 넓은 쪽은 맨 입력 필드, 좁은 쪽은 Apply 바닥을 갖고, 둘 다 앵커 위에 있어 패널이 프레임 안에 머뭅니다. Rust 형태는 `open: true`로만 패널을 열며, 스냅숏은 클릭할 수 없습니다.

## 두 가지 읽기 상태

트리거에는 독자가 구별해야 할 면이 정확히 둘입니다. 키워드가 없음, 확정된 키워드가 있음입니다. 키워드의 *내용*은 크롬에 전혀 보이지 않습니다. 점이 유일한 신호이므로 상태가 중요하고, 스냅숏이 둘 다 칠할 수 있습니다.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

한 카드가 누군가 타이핑하지 않고 키워드 확정을 보여 줄 수는 없으므로, Rust 열은 두 상태를 나란히 싣습니다. 맨 트리거, 그리고 "atlas"가 확정되어 점이 켜진 트리거입니다. TSX 카드는 맨 쪽을 보여 줍니다. 열고, 타이핑하고, Enter를 눌러 같은 두 번째 프레임에 닿으십시오.

## 비활성, 배치, 그리고 페이지의 다른 어포던스

`disabled`는 트리거와 입력 필드를 비활성화하고 확정 경로를 비활성화합니다(Rust 게이트는 비활성 컴포넌트에 `None`을 반환하므로 지우기도 발생할 수 없음). `placement`는 양쪽 모두 기본이 `bottom-end`입니다. Rust 레이어는 트리거의 `position: relative`에 대한 인라인 지오메트리입니다. 측정도, 자동 뒤집기도, 뷰포트 클램프도, **바깥 클릭 닫기도 없습니다**. 호스트가 닫으며, 닫을 때 Vue 해체가 하는 것과 같은 마지막 키 입력 플러시를 얻으려면 먼저 `search_trigger_commit_value(draft, …)`를 실행해야 합니다. 좁은 폼 팩터에서 호스트는 모바일 바닥 시트 표현에 무슨 일이 생길지도 정해야 하며, Vue는 그것을 팝오버 런타임에서 얻습니다.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

Rust 카드는 활성 키워드가 있는 비활성 트리거입니다. 페이지는 여전히 검색되므로 점은 여전히 켜지고, 눌러도 더는 열거나 확정할 수 없습니다. TSX 카드는 키워드 없이 비활성입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `SearchTrigger`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## 접근성

- 트리거는 `label`("Search")로 이름이 붙은 실제 버튼이고, `aria-haspopup="dialog"`와 살아 있는 `aria-expanded`를 지닙니다. 기본 이름은 아이콘이 뜻하는 같은 단어이고, 그것이 요점입니다. 아이콘과 접근 가능한 이름이 일치합니다.
- 활성 점은 `aria-hidden` 장식입니다. 키워드의 존재가 스크린 리더 사용자에게 중요하다면 다른 곳에서 말하십시오. 결과 개수 줄이나 페이지의 레이블이 붙은 "clear search" 컨트롤 등입니다.
- 패널 안의 입력 필드는 `SearchInput` 자체 계약으로 이름이 붙습니다. 지역화된 "Search…" 플레이스홀더와 자체 `aria-label`을 가진 지우기 버튼("Clear search"가 기본이고 `clearAriaLabel` / `clear_aria_label`이 덮어씀)입니다. 플레이스홀더는 이름이 아니므로, 패널이 페이지의 유일한 검색 필드일 때는 이름을 붙이십시오. 보이는 캡션이나 호스트 자체 래퍼를 통한 필드의 `aria-label` 등입니다.
- Enter 확정은 이 컴포넌트가 어디에서도 알리지 않습니다. 검색 결과 리스트는 정중한 라이브 영역("12 results for atlas")을 지녀 키보드 사용자가 필드를 떠나지 않고 무슨 일이 일어났는지 알게 해야 합니다.
- 지우기는 의도상 즉시입니다. 마지막 글자를 지운 사용자는 확인 단계 없이 필터링되지 않은 페이지를 돌려받습니다. 확인 대화 상자를 더하는 대신 페이지의 빈 상태에서 그렇게 말하십시오.
- Rust 레이어에는 포커스 관리가 없습니다. 호스트가 `open`이 true가 되면 입력 필드에 포커스를 주고 닫히면 트리거로 돌려줍니다.

## 관련 컴포넌트

- [FilterTrigger](./filter-trigger.md) — 같은 크롬 단계와 점을 가진 쌍둥이 어포던스로, 키워드 대신 조건 행을 씁니다.
- [FilterBar](./filter-bar.md) — 페이지가 두 표면을 모두 지닐 때의 표준 필터 띠입니다.
- [FilterChip](./filter-chip.md) — 알려진 옵션 집합 하나를 필터링할 때의 패싯 칩입니다.
- [SearchInput](./search-input.md) — 검색 상자가 늘 보여야 할 때의 맨 필드입니다.
