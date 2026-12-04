---
title: Textarea 여러 줄 텍스트
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea 여러 줄 텍스트

`HkTextarea`는 독립형 여러 줄 편집기입니다: 얇은 래퍼 안의 네이티브 `<textarea>`로, 행 수, 선택 사항인 자동 확장, 네이티브 `maxLength` 상한, 그리고 그 아래의 `count / max` 줄이 있습니다. 캡션도, 접사도, 메시지 줄도 지니지 않습니다 — 그 크롬은 [HkInput](./input.md)의 여러 줄 텍스트 분기에 속합니다.

- 캡션, 접사, 오류 줄이 필요하면 `type="textarea"`와 함께 [HkInput](./input.md)을 사용하십시오.
- 한 줄 입력에는 [HkInput](./input.md)을 사용하십시오.
- 공개 상한에 맞춰 문자를 세어야 하는 긴 글에는 이 컴포넌트가 맞습니다: `showCount`와 `maxLength`입니다.

## 임포트

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Textarea(TextareaProps { … })`입니다. `rows`의 기본값은 4입니다 — `HkInput`의 여러 줄 텍스트 분기는 3이 기본입니다 — 따라서 독립형 편집기는 박스형 변형보다 한 행 더 높게 시작합니다.

## 행과 자동 확장

`rows`는 보이는 높이를 정하고, `autoGrow`는 편집기가 내용에 따라 자라게 합니다. Vue에서는 입력할 때마다 그리고 너비가 바뀔 때 높이를 측정합니다(`ResizeObserver`를 통한 `scrollHeight`). Rust 미러는 시트의 자동 확장 면(`resize: none; overflow: hidden`)을 켜는 일만 할 수 있으므로, 자라는 필드를 원하는 호스트는 높이를 직접 고정해야 합니다.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## 카운터와 상한

`maxLength`와 `showCount`가 있으면 래퍼가 편집기 아래에 `count / max`를 렌더링하고, 값이 상한을 넘으면 카운트가 빨갛게 됩니다. 카운트는 두 형태 모두 값의 `String.length`입니다 — UTF-16 코드 단위이므로 이모지 같은 보조 평면 문자는 2로 셉니다.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## 비활성화

비활성화된 편집기는 흐려지고 포커스하거나 편집할 수 없지만, 그 텍스트는 계속 읽을 수 있고 선택할 수 있습니다. 래퍼는 스타일시트가 키로 쓰는 `hk-textarea-disabled` 표식을 지닙니다.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `Textarea`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## 접근성

- 편집기는 네이티브 `<textarea>`이므로 Tab으로 포커스를 받고 플랫폼의 모든 텍스트 단축키를 받아들입니다. 그 `value`는 두 형태 모두 엘리먼트의 `value` 어트리뷰트를 통해 전달되므로, 보조 기술은 호스트가 넘긴 값을 읽습니다.
- 이 컴포넌트는 캡션을 렌더링하지 않으므로 호스트에서 이름을 주십시오: 옆의 `<label>`(`for`와 그에 맞는 `id`를 함께), 또는 엘리먼트의 `ariaLabel`입니다 — 캡션이 박스 크롬에 속할 때는 [HkInput](./input.md)을 통해 `label`을 전달하십시오.
- 카운터는 라이브 영역이 아니라 형제 `div`의 평범한 텍스트입니다: 입력하는 동안 아무것도 안내되지 않으므로, 긴 붙여넣기가 방해하지 않습니다. 단단한 상한이 중요하다면 상한을 직접 안내하십시오.
- 네이티브 스크롤바는 의도적으로 유지됩니다 — 라이브 커서, IME 조합, 드래그 선택에는 브라우저 자체의 스크롤러가 필요합니다.

## 관련 컴포넌트

- [HkInput](./input.md) — 박스형 필드로, 캡션이 있는 여러 줄 편집기에는 `type="textarea"`를 씁니다.
- [HkSearchInput](./search-input.md) — 한 줄 검색 필드입니다.
- [HkOtpInput](./otp-input.md) — 완료 경계를 게시하는 또 다른 필드입니다.
