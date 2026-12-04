---
title: TokenInput 토큰 입력 필드
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput 토큰 입력 필드

`HkTokenInput`은 독립형 토큰 예산 편집기입니다: 현재 개수를 보여 주는 값 구간(“128K”, “1.5M”, 설정되지 않았으면 “—”)과 단위 접미사 드롭다운(`auto` / `K` / `M` / `B`)이 있습니다. 자체 외곽 크롬을 지니지 않으므로 호스트는 어떤 슬롯에도 이를 놓을 수 있습니다 — 가장 흔히는 슬라이더 필드의 뒤쪽 슬롯이며, 그 조합은 호스트에 있습니다.

- 표준 십진 텍스트로 된 금액은 [HkMoneyInput](./money-input.md)입니다. 토큰 예산은 포맷된 통화가 아니라 단위가 붙은 절대 숫자입니다.
- 순서 있는 태그 key 집합은 [HkTagInput](./tag-input.md)입니다.
- `{{ token }}` 채움 템플릿은 [HkTemplateField](./template-field.md)입니다.

## 임포트

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue`는 절대 개수이며(`null` = 설정되지 않음), `update:modelValue` / `update:unit`은 호스트가 반드시 적용해야 하는 두 가지 쓰기입니다.

## 표시 단위

`unit="auto"`는 값을 자연스러운 크기로 압축하고, 명시적 단위는 값을 나눈 뒤 그 글자를 덧붙입니다. 따라서 `1500000`은 접미사에 따라 `1500K`, `1.5M`, `2.5B`로 읽힙니다. `format`은 호스트 자체의 `(value, unit) => string` 함수로 내장 압축을 덮어씁니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

설정되지 않은 값은 줄표(em dash)로 렌더링됩니다. 단위 선택기는 공용 `Select` 조합이므로 자체 트리거와 팝아웃을 함께 가져옵니다.

## 호스트 포매터

`format`은 모든 내장 분기보다 우선합니다 — 접미사를 더하려면 `compactTokenCount`를 래퍼로 감싸 전달하거나, 표면이 필요로 하는 어떤 문자열이든 반환하십시오. Rust 미러에서 `format`은 `Callback`입니다. Vue의 함수 prop은 반환값을 지니기 때문입니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## 편집 동작

값 구간을 누르면 정밀도 편집기를 요청합니다(Rust 미러에서는 `editor_open`). 편집기의 산수는 고정된 의미를 따릅니다: 값의 자연스러운 크기로 열리고, 단위를 바꾸면 같은 절대 예산을 다시 표현할 뿐(`1.5M` ⇄ `1500K`) 다시 조정하지 않으며, 의도적으로 비운 필드는 설정 해제가 되고, 일시적으로 파싱할 수 없는 중간값(“1e”, “-”)은 아무것도 커밋하지 않습니다. Rust 미러는 그 대수를 자유 함수로 노출합니다 — `seed_editor_unit`, `rescale_editor_text`, `parse_editor_commit`, `switch_unit_expression` — 호스트 측 편집기가 재사용할 수 있으며, Vue 형태는 같은 동작을 자체 내부에 유지합니다.

Vue 형태는 편집기를 적응형 대화 상자(드래그 가능한 데스크톱 창 / 모바일 시트)에 마운트하고 맞춤 본문을 위한 `#editor` 슬롯을 받아들입니다. Rust 미러에는 이 물결에서 대화 상자 호스트가 없습니다: 값 버튼은 `onupdate_editor_open(true)`만 발생시키고 호스트가 본문을 렌더링합니다 — 위의 순수 함수들이 그 편집기의 산수 전부입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**속성** — `TokenInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## 접근성

- 루트는 `ariaLabel`로 이름이 붙는 `role="group"`입니다. 이름을 꼭 주십시오. 값 구간만으로는 글리프에 숫자가 붙은 트리거일 뿐입니다.
- 값 트리거는 `aria-haspopup="dialog"`를 가진 실제 `<button>`이고, 그 접근 가능한 이름은 `"{편집기 제목}: {표시값}"`입니다 — 따라서 설정되지 않은 필드는 빈 컨트롤이 아니라 “Edit value: —”로 안내됩니다.
- 접미사 드롭다운은 공용 셀렉트로, 자체 트리거 의미와 키보드 탐색을 갖습니다.

## 관련 컴포넌트

- [HkMoneyInput](./money-input.md) — 표준 십진 텍스트 위의 통화 금액입니다.
- [HkTagInput](./tag-input.md) — 검색 가능한 카탈로그가 있는 순서 있는 태그 필드입니다.
- [HkTemplateField](./template-field.md) — `{{ token }}` 채움 템플릿용 편집기입니다.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — 들어맞지 않는 플레이스홀더를 위한 오버플로 전략입니다.
