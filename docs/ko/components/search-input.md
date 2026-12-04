---
title: SearchInput 검색 입력 필드
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput 검색 입력 필드

`HkSearchInput`은 맨 검색 필드입니다: 왼쪽에 돋보기 글리프, 네이티브 `type="search"` 엘리먼트, 그리고 필드에 텍스트가 있는 동안 나타나는 지우기 버튼이 있습니다. 캡션도, 힌트도, 오류 줄도 없는 박스와 필드입니다 — 폼 행이 아니라 리스트 헤더나 명령 바가 원하는 형태입니다.

- 폼 안에서 레이블이 있는 필드에는 `#prefixIcon`으로 돋보기를 단 [HkInput](./input.md)을 사용하십시오.
- 페이지 크롬에서 팔레트를 여는 검색 진입점에는 항상 열려 있는 필드보다 팔레트 트리거를 선호하십시오.
- 데이터 테이블을 필터링할 때는 이 필드를 유지하되 짧은 `debounce`로 바인딩하십시오.

## 임포트

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `SearchInput(SearchInputProps { … })`입니다. Vue와 달리 `debounce` prop은 받아들이되 아무 효과가 없습니다: 미러는 Enter에서만 `search`를 발생시키고 디바운스 창은 호스트에 맡깁니다.

## 크기

세 단계 — `sm`, `md`(기본값), `lg` — 가 `hk-search-input-{size}`로 전달됩니다. `sm`은 빽빽한 툴바에, `lg`는 전체 폭 히어로 검색에 알맞습니다.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## 지우기 버튼

뒤쪽 버튼은 필드에 텍스트가 있고 활성 상태일 때만 렌더링됩니다. 이를 누르면 빈 문자열과 함께 `update:modelValue`가 발생한 뒤 `clear`가 발생합니다. Vue에서는 사용자가 곧바로 다음 검색어를 입력할 수 있도록 필드에 다시 포커스가 갑니다. `clearAriaLabel`을 전달하면 버튼의 이름을 직접 정할 수 있습니다 — 기본값은 지역화된 “검색어 지우기”입니다.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## 디바운스와 비활성화

Vue는 `modelValue`를 감시하여 변경될 때마다 `search`를 발생시키며 — 해당 prop이 0보다 크면 `debounce` 밀리초 동안의 `setTimeout`을 거칩니다 — Enter에서 대기 중인 타이머를 즉시 실행합니다. Rust 미러는 키 이벤트에서 필드 값을 읽지 않으므로, Enter가 제어된 `model_value`를 전달하고 타이머를 전혀 예약하지 않습니다. 비활성화된 필드는 크기 표시 요소의 상호작용성, 지우기 버튼, 모든 입력을 한꺼번에 없앱니다. 미러의 펜스는 필드 자체에 한정됩니다: `debounce`는 그곳에서 받아들여지되 아무 효과가 없고, 마지막 검색 카운터는 정적 스냅샷이 실행할 수 없는 Vue 측 상호작용입니다.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**속성** — `SearchInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## 접근성

- 이 필드는 네이티브 `<input type="search">`이므로 보조 기술이 검색 상자로 안내하고 모바일 키보드는 검색 키를 제공합니다. 캡션이 없으므로 이름을 주십시오: 엘리먼트의 `aria-label`, 또는 `for` / `id`로 연결된 보이는 레이블입니다.
- Vue에서는 선언되지 않은 모든 어트리뷰트가 박스가 아니라 필드에 적용됩니다 — `aria-label`, `aria-controls`, `aria-activedescendant`, 그리고 `role="combobox"`(`role`은 prop으로 선언해야 합니다)이 input에 도달합니다. `class`와 `style`은 박스에 남습니다. Rust 미러에는 어트리뷰트 전달 그릇이 없습니다: 필드는 자기가 렌더링하는 어트리뷰트를 지닙니다.
- 지우기 버튼은 `clearAriaLabel`(또는 지역화된 기본값)로 이름이 붙고, 의도적으로 Tab 순서에서 제외됩니다(`tabindex="-1"`): Escape나 키보드 자체의 지우기가 필드 포커스를 유지하며, 필드를 지나가는 Tab은 그것에 절대 멈추지 않습니다.
- `search`는 변경될 때마다 발생하며 라이브 영역이 아닙니다: 중간 값들을 하나하나 안내하지 않도록 원천에서 디바운스하십시오.
- 박스가 아니라 이 필드에 레이블을 붙이십시오: 박스는 크롬이고, 필드가 컨트롤입니다.

## 관련 컴포넌트

- [HkInput](./input.md) — `#prefixIcon`으로 돋보기를 단, 레이블이 있는 필드입니다.
- [HkNumberInput](./number-input.md) — 스텝퍼 열이 있는 숫자 필드입니다.
- [HkPhoneInput](./phone-input.md) — 왼쪽 접두어가 국가 선택기인 필드입니다.
- [HkOtpInput](./otp-input.md) — 일회용 코드를 위해 문자마다 하나의 셀을 쓰는 필드입니다.
