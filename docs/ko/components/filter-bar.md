---
title: FilterBar 필터 모음
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar 필터 모음

`HkFilterBar`는 리스트와 테이블 페이지를 위한 표준 필터 띠로, 두 가지 표준 형태로 제공됩니다. `inline`은 그대로의 행입니다. 하나의 표면, 기본 슬롯에 정렬된 필드 행, 그리고 활성 필터 수와 초기화 동사를 담은 끝쪽 동작 열로 이루어집니다. `popover`는 접힌 형태로, 트리거 버튼 하나(아이콘 + 레이블 + 개수)가 같은 필드들에 적용/초기화 푸터를 더한 것의 기준점이 됩니다. 이 모음은 크롬, 개수, 두 동사를 소유하며, **필드는 여러분의 것입니다.**

- 필터가 곧 페이지의 주 상호작용인 경우(빽빽한 원장)는 `inline`을 쓰고, 페이지만 좁히는 필터는 기본 태세인 `popover`를 쓰십시오. 필터 띠가 페이지를 영구히 점유해서는 안 되기 때문입니다.
- 두 이웃은 반대 입장을 취합니다. [FilterTrigger](./filter-trigger.md)는 같은 패널을 헤더 아이콘 버튼 뒤에 두고, [SearchTrigger](./search-trigger.md)는 키워드에 대해 그렇게 합니다. 필드가 항상 보이거나 한 줄짜리일 때는 이 모음을, 페이지가 표시된 어포던스만 보여 줘야 할 때는 트리거를 사용하십시오.
- 이 모음의 패널이 더 좁은 표면 안에서 담게 될 조건 행은 [FilterPanel](./filter-panel.md)이고, 하나의 패싯을 칩에서 열리는 다중 선택으로 만든 것이 [FilterChip](./filter-chip.md)입니다.

## 임포트

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 형태는 `FilterBar(FilterBarProps { … })`이며, `mode`는 `FilterBarMode::{Inline, Popover}`, `label`은 `Option<String>`으로 `None`이면 지역화된 "Filters"로 대체되며, 필드는 `children` 슬롯입니다. `rsx!` 안에서는 모두 생략할 수 있고, 기본 모드는 `Inline`이며 푸터는 기본적으로 켜져 있습니다.

## 인라인: 한 행, 개수, 초기화 동사

인라인 형태는 `label`로부터 `aria-label`을 받는 `role="search"`, 여러분의 컨트롤을 담는 `.hk-filter-bar-fields` 셀, 그리고 `.hk-filter-bar-actions` 열을 렌더링합니다. 개수 칩(`sm`, 기본 배지)은 **무언가 활성 상태일 때만** 렌더링되고, 초기화 버튼은 숨기는 대신 **0에서 비활성화**된 고스트/작음 버튼입니다. 어포던스는 원래 있던 자리에 그대로 남습니다. 초기화는 `reset`을 발생시키고 스스로는 어떤 상태도 바꾸지 않습니다. 초기화가 무엇을 뜻하는지는 여러분의 필드가 결정합니다.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

위의 두 필드는 무반응 대역입니다. 이 페이지는 모음의 크롬에 관한 것이고, Rust 카드는 정적 스냅숏입니다. 두 필드는 TSX 카드가 시작하는 프레임을 그려 냅니다. 지역 하나(EU)가 선택되었고, 소유자가 비어 있으며, 활성 카운터가 1입니다. 라이브 모음에는 실제 필드 컴포넌트를 끼워 넣으십시오.

## 팝오버: 접힌 형태와 그 푸터

접힌 형태는 `label`로 레이블이 붙은 secondary/small 버튼(안에 필터 글리프와 개수 칩이 있음)을 감싸고, 필드와 — `showFooter`가 켜져 있는 동안 — 적용/초기화 푸터를 담은 `.hk-filter-bar-panel`을 엽니다. 적용 동사는 패널을 **먼저** 닫고 그다음 `apply`를 발생시킵니다. 이 순서는 의도적입니다(`open = false`, 그다음 `emit("apply")`). 그래서 `apply`에서 다시 가져오는 호스트는 이미 닫힘을 지난 상태입니다. 푸터 안의 초기화는 인라인 형태와 같은 `reset`을 발생시킵니다. 필드가 스스로 라이브로 커밋할 때만 푸터를 끄십시오.

팝오버의 열림 상태 자체는 Vue의 것입니다(닫힌 상태로 시작하고 Vue의 `update:modelValue`가 이를 구동합니다). Rust 형태는 `open`을 제어 prop으로 받고 `on_open_change`를 내보냅니다. **스냅숏은 팝오버를 열 수 없으므로**, 아래의 Rust 예제는 열린 프레임을 정적으로 렌더링하기 위해 `open: true`를 넘깁니다. 그것은 상호작용이 아니라 상태입니다.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

첫 번째 Rust 모음은 접힌 프레임(`aria-expanded="false"`, DOM에 패널 없음)이고, 두 번째는 열린 것입니다. 패널, 필드, 푸터가 있습니다. TSX 카드는 접힌 채로 시작합니다. 트리거를 눌러 같은 열린 프레임을 보고, 적용으로 닫으십시오. "열림"을 TSX prop으로 쓸 방법은 없습니다. Vue가 그 ref를 소유하기 때문입니다.

**[D]** Vue에서는 트리거의 개수 칩과 패널이 트리거 자신의 팝오버를 공유합니다. Rust에는 팝오버 런타임이 전혀 없습니다. 패널은 `filter_popup_layer_style`을 통해 모음 자체의 `position: relative` 루트에 절대 위치로 배치되므로, Rust 모음의 `placement`는 `PopoverPlacement`를 받아 측정, 뒤집기, 뷰포트 클램핑 없이 인라인으로 레이어를 배치합니다. Vue의 `placement`는 실제 popper에 도달합니다. bottom-start 패널의 화면상 위치는 같지만 기계 장치는 다르므로, 스크롤되거나 잘리는 조상 안에 고정할 때는 차이가 날 수 있습니다.

## 비활성화, 개수 계약 그리고 동사 순서

`disabled`는 세 곳에 닿습니다. 초기화 동사(항상), 푸터의 적용 동사, 그리고 팝오버 트리거입니다. 여러분의 필드는 결코 비활성화하지 않습니다. 그것은 여러분의 컨트롤이고, 모음은 그것들에 "비활성"이 무슨 뜻인지 알 수 없습니다. 개수는 **여러분이 제공하는 숫자**(`activeCount`)입니다. 모음은 필드를 검사하지 않으므로, `3`을 보여 주는 모음은 세 조건이 살아 있다고 말하는 것이며, 그것을 정직하게 유지하는 것은 여러분의 일입니다.

개수 규칙은 필터 패밀리 전체가 공유합니다. [FilterTrigger](./filter-trigger.md)는 0이 아닌 개수를 모서리 점으로 바꾸고, [FilterPanel](./filter-panel.md)은 비어 있지 않은 조건 값을 세며, [FilterChip](./filter-chip.md)은 선택을 셉니다. 표시가 서로 맞도록 페이지마다 하나의 계수 규칙을 고르십시오.

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

활성 필터가 0이면 인라인 초기화는 비활성화되고(사라지지 않음), 개수 칩은 아예 렌더링되지 않으며, 팝오버 트리거는 `disabled`를 지닙니다. 열린 Rust 모음은 푸터의 두 동사가 비활성화된 같은 트리거 상태를 보여 줍니다. Rust 모음의 `class`는 루트에 추가되고, Vue 쪽은 평범한 폴스루 class를 받습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**속성** — `FilterBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 인라인 형태는 **검색 랜드마크**입니다. `label`로 이름이 붙는 `role="search"`입니다. 랜드마크 목록을 탐색할 수 있도록, 일반적인 "Filters"가 아니라 무엇을 필터하는지 말하는 레이블("Ledger filters")을 넘기십시오.
- 팝오버 트리거는 `label`로 레이블이 붙은 실제 버튼이며, `aria-haspopup="dialog"`와 살아 있는 `aria-expanded`를 지니므로 펼침 상태가 항상 명시됩니다. Rust 형태에서도 같은 속성이 버튼에 실립니다. 양쪽 모두 `aria-controls`는 없습니다(패널에 안정적인 id가 없기 때문입니다). 패널에 이름이 필요하다면 레이블이 붙은 제목을 주십시오.
- 개수 칩은 트리거나 동작 열 안의 텍스트(`2`)입니다. 자체 레이블이 없으므로, 숫자만으로 모호하다면 버튼의 `label`에 "2 filters active"라고 밝히십시오.
- 초기화 동사는 0일 때 숨겨지는 대신 `disabled`가 됩니다. 나타났다 사라지는 컨트롤은 회색으로 처리되는 컨트롤보다 찾기 어렵기 때문입니다. 동작 열을 직접 만들더라도 이 동작을 유지하십시오.
- 적용/초기화 푸터는 팝오버 형태에만 속합니다. 인라인 형태에는 푸터가 없으므로, 라이브로 커밋하는 인라인 모음에는 추가 동사가 필요 없습니다.
- 모음 안의 필드는 여러분의 것입니다. 레이블을 붙이고(라이브러리 입력의 `ariaLabel`), 필드의 DOM 순서를 원하는 읽기 순서로 유지하십시오.

## 관련 컴포넌트

- [FilterTrigger](./filter-trigger.md) — 같은 패널을 헤더 아이콘 버튼 뒤에 두고, 개수 대신 모서리 점을 씁니다.
- [FilterPanel](./filter-panel.md) — 인라인 모음이 필드 슬롯에 담을 수 있는 조건 행입니다.
- [FilterChip](./filter-chip.md) — 모음 옆 패싯 띠를 위한, 단일 패싯의 칩 트리거입니다.
- [SearchTrigger](./search-trigger.md) — 검색도 하는 페이지를 위한, 트리거의 키워드 쌍둥이입니다.
- [Table](./table.md) — 모음이 좁히는 명단입니다.
