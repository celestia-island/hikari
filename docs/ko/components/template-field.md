---
title: TemplateField 템플릿 필드
icon: braces
component:
  layer: layer1
  group: text-inputs
  order: 100
  vue: HkTemplateField
  rust: TemplateField
---

# TemplateField 템플릿 필드

`HkTemplateField`는 채움 템플릿 표면의 편집 쪽 절반입니다: 리터럴 텍스트와 `{{ token }}` 플레이스홀더가 섞인 값을 위한 한 줄짜리 리치 입력입니다. `{{`를 입력하면 어휘 패널이 열리고, 행을 고르면 플레이스홀더가 인라인 칩으로 삽입되며, 칩을 클릭하면 칩 편집기가 열립니다. 모델은 평범한 `{{ token }}` 문자열이며 앞으로도 그러합니다 — 칩은 값의 렌더링일 뿐 두 번째 데이터 형식이 결코 아니며, 직렬화는 바이트 단위로 정확하므로 이 필드를 거치는 왕복이 저장된 값을 다시 쓰는 일은 없습니다.

- 저장된 템플릿을 보여 줄 때는 같은 문법의 읽기 전용 절반인 [HkTemplateText](./template-text.md)를 사용하십시오.
- 평범한 텍스트 값은 `HkInput`이고, 순서 있는 태그 key 집합은 [HkTagInput](./tag-input.md)입니다.

## 임포트

```tsx
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateField, TemplateTokenDef, TemplateText
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

## 리터럴 텍스트와 칩

`modelValue`는 저장소에서 그대로 온 원시 템플릿이며, `update:modelValue`는 다음 값 전체를 전달합니다. 맨 식별자를 가진 모든 `{{ word }}`는 정규형인 `{{ name }}` 형태로 표기되는 칩이 되면서, 파싱해 온 원본을 정확히 그대로 유지합니다.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const template = ref("Hi {{email}}, your key is {{ md5_email }}.");

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue={template.value}
      onUpdate:modelValue={(v: string) => {
        template.value = v;
      }}
      tokens={tokens}
      label="Greeting template"
      hint="Type {{ to pick a placeholder."
    />
  </div>
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: None },
    TemplateTokenDef { name: "md5_email".to_string(), label: Some("Email hash".to_string()), description: Some("Lower-case MD5 of the address".to_string()), group: None },
    TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
    TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "Hi {{email}}, your key is {{ md5_email }}.".to_string(),
            tokens: tokens,
            label: Some("Greeting template".to_string()),
            hint: Some("Type {{ to pick a placeholder.".to_string()),
            id: Some("greeting".to_string()),
        }
    }
}
```

칩 편집기는 데스크톱에서는 팝오버이고 휴대폰에서는 바텀 시트입니다. 플레이스홀더를 다른 어휘 항목으로 바꾸거나, 무엇으로부터 채우는지 읽거나, 제거할 수 있으며, 포커스는 그 폼 안으로 옮겨 갑니다. Rust 미러는 편집기의 폼 본문을 제자리에 렌더링하며, 열기/닫기 상태는 호스트가 소유합니다.

## 그룹화된 어휘

`groupLabel`은 토큰의 `group` key를 어휘 패널과 칩 편집기 모두에서 그 행 묶음 위에 보이는 제목으로 대응시킵니다. 이것이 없으면 key가 그대로 전달됩니다 — 그룹은 사용자가 정의하는 기술적 key이므로, 라이브러리는 그 문구에 대한 견해가 없습니다. 그룹이 없는 토큰은 저자체 섹션이 되지 않습니다: 바로 앞 제목의 띠 아래에 렌더링됩니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to", group: "contact" },
  { name: "phone", label: "Phone", description: "E.164 number", group: "contact" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const headings: Record<string, string> = { contact: "Contact details", url: "Web address" };
const column: CSSProperties = { maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue="{{ base }}/{{ lang }}"
      tokens={tokens}
      groupLabel={(group: string) => headings[group] ?? group}
      label="Public link"
    />
  </div>
);
```

```hikari rust
let headings = |group: &str| match group {
    "contact" => "Contact details".to_string(),
    "url" => "Web address".to_string(),
    other => other.to_string(),
};
rsx! {
    div { style: "max-width:26rem",
        TemplateField {
            model_value: "{{ base }}/{{ lang }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "phone".to_string(), label: Some("Phone".to_string()), description: Some("E.164 number".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
            ],
            group_label: Some(std::rc::Rc::new(headings)),
            label: Some("Public link".to_string()),
            id: Some("public-link".to_string()),
        }
    }
}
```

## 레이블, 힌트, 오류, 상태

`label`은 필드의 이름을 붙이고 편집 가능 영역을 가리키므로, 캡션을 클릭하면 그곳에 포커스가 갑니다. `hint`는 흐린 도움말 줄이며 오류가 보이는 동안에는 숨겨집니다. `error`는 오류 모습을 박스와 그 자체의 줄에 더합니다(빈 문자열은 오류가 아닙니다). `disabled`는 `contenteditable`을 없애고, `submitOnEnter`는 제안 행이 활성이 아닐 때의 Enter 의도입니다 — 입력 필드 가족과 같은 계약입니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "slug", label: "Slug", description: "URL-safe name" },
  { name: "id", label: "Id", description: "Numeric identifier" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField modelValue="/posts/{{ slug }}" tokens={tokens} label="Path" hint="Literal text stays as typed." />
    <HkTemplateField modelValue="/posts/{{ slug " tokens={tokens} label="Path" error="A placeholder is not closed" />
    <HkTemplateField modelValue="/posts/{{ id }}" tokens={tokens} label="Path" disabled placeholder="/posts/{{ slug }}" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "/posts/{{ slug }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            hint: Some("Literal text stays as typed.".to_string()),
            id: Some("path".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ slug ".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            error: Some("A placeholder is not closed".to_string()),
            id: Some("path-error".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ id }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            disabled: true,
            placeholder: "/posts/{{ slug }}".to_string(),
            id: Some("path-disabled".to_string()),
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
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `submitOnEnter` | `Function` | `undefined` | — |
| `groupLabel` | `Function as PropType<(group: string) => string>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `TemplateField`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `String::new()` | The raw `{{ token }}` value, verbatim from storage (Vue `modelValue`, default ""). |
| `tokens` | `Vec<TemplateTokenDef>` | `Vec::new()` | Vocabulary offered by the panel + chip editor (Vue `tokens`, the shared `HkTemplateTokenDef` of `templateGrammar.ts` — the same `TemplateTokenDef` the read-only `TemplateText` renders from). |
| `label` | `Option<String>` | `None` | Field caption; points the label at the editable (label clicks focus, screen readers announce the field by name). |
| `hint` | `Option<String>` | `None` | Muted helper line under the field (hidden while an error shows). |
| `error` | `Option<String>` | `None` | Error line + the box's error face (an EMPTY string is no error, exactly Vue's truthiness). |
| `placeholder` | `String` | `String::new()` | The `:empty` placeholder of the editable (Vue `placeholder`, default ""). |
| `disabled` | `bool` | `false` | — |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on Enter (when no suggestion row is active) — the same contract as `Input`. |
| `group_label` | `Option<Rc<dyn Fn(&str) -> String>>` | `None` | Maps a token's `group` key to the heading label shown over its run (Vue: the `groupLabel` FUNCTION prop). |
| `id` | `Option<String>` | `None` | Element id of the editable (Vue generates one with `useId`); also seeds the panel-rows / row ids. |
| `panel_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the vocabulary panel against (`feedback::popover::anchor_rect_from_element_id` measures one by id); `None` pins the popout to the nearest positioned ancestor. |
| `panel_offset` | `f64` | `6.0` | Gap between the field and the vocabulary panel (Vue: HkMenu's `offset` default 6). |
| `suggest_open` | `bool` | `false` | Vocabulary panel visibility (Vue: `suggestOpen`). |
| `suggest_query` | `String` | `String::new()` | The typed identifier inside the live `{{ query` trigger (Vue: `suggestQuery`) — the panel's filter input. |
| `suggest_active` | `i32` | `0` | The panel's keyboard cursor: an index into the FILTERED rows (Vue: `suggestActive`). |
| `trigger` | `Option<TemplateFieldTrigger>` | `None` | The live trigger's serialized span (Vue: `triggerRange`) — what a pick replaces. |
| `editor_open` | `bool` | `false` | Chip editor visibility (Vue: `editorOpen`). |
| `editor_chip` | `Option<usize>` | `None` | The chip the editor edits, by token-segment index (Vue holds the DOM element). |
| `editor_token` | `String` | `String::new()` | The token name the editor shows (Vue: `editorToken`). |
| `editor_query` | `String` | `String::new()` | The editor's search query (Vue: `editorQuery`). |
| `onupdate_model_value` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the full next value. |
| `oncaret` | `Option<EventHandler<usize>>` | `None` | The caret writer: every pick / apply / remove emits the serialized offset editing resumes at (Vue parks the caret itself; see the header's engine delta). |
| `on_input` | `Option<EventHandler<InputEvent>>` | `None` | The editable's RAW input event, forwarded untouched — the host normalizes through the pure algebra and writes `model_value` back (see the header's engine delta). |
| `on_suggest_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired panel state (Vue: HkMenu's `update:open`). |
| `on_suggest_active` | `Option<EventHandler<i32>>` | `None` | The keyboard cursor's writer (Vue: the local `suggestActive` writes). |
| `on_editor_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired editor state (Vue: HPopover's `update:modelValue`). |
| `on_editor_chip` | `Option<EventHandler<Option<usize>>>` | `None` | The edited chip's writer (Vue: the local `editorChip` ref writes; `None` on close). |
| `on_editor_token` | `Option<EventHandler<String>>` | `None` | The edited token name's writer (Vue: the local `editorToken` writes). |
| `on_editor_query` | `Option<EventHandler<String>>` | `None` | The editor search's writer (Vue: the local `editorQuery` writes). |

<!-- api:end -->

## 접근성

- 편집 가능 영역은 `aria-multiline="false"`를 가진 `role="textbox"`이며, 캡션의 `for` / `id`가 그것을 가리키므로 필드는 이름으로 안내되고 캡션을 클릭하면 포커스가 갑니다.
- 어휘 패널이 열려 있는 동안 편집 가능 영역은 `aria-haspopup="menu"`, `aria-expanded`, `aria-owns`를 게시하며(흐름 밖 팝업 행이 가상 자손이 됩니다), 하이라이트된 행은 `aria-activedescendant`로 노출됩니다 — DOM 포커스를 필드 밖으로 옮기지 않고 방향키가 안내됩니다.
- 칩은 `contenteditable="false"`이고 저장 값은 각 칩의 `data-raw`에서 직렬화되므로, 음성 입력과 IME 조합이 칩을 쪼개지 않고 그 주변을 편집합니다.
- `error`는 박스 아래의 자체 줄로 렌더링되고 박스는 오류 모습을 취합니다. `hint`는 오류가 보이는 동안 물러납니다.

## 관련 컴포넌트

- [HkTemplateText](./template-text.md) — 같은 템플릿 문법의 읽기 전용 렌더링입니다.
- [HkTagInput](./tag-input.md) — 검색 가능한 카탈로그가 있는 순서 있는 태그 필드입니다.
- [HkMoneyInput](./money-input.md) — 표준 십진 텍스트 위의 통화 금액입니다.
- [HkTokenInput](./token-input.md) — 단위 선택기가 있는 토큰 예산입니다.
