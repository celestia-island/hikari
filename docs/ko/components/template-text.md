---
title: TemplateText 템플릿 텍스트
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText 템플릿 텍스트

`HkTemplateText`는 채움 템플릿 표면의 읽기 전용 절반입니다: `{{ token }}` 템플릿이 리터럴 텍스트 구간들과 토큰마다의 인라인 칩 하나로 렌더링되므로, 저장된 템플릿은 행, 카드, 상세 보기에서 그것을 만들어 낸 편집기에서와 똑같이 읽힙니다. 렌더링은 순수한 표시입니다 — 문법의 파싱과 직렬화는 바이트 단위로 정확한 역관계이므로, 여기서 보이는 무엇도 저장소가 지닌 것을 다시 쓰지 않습니다.

- 편집 가능한 대응물은 [HkTemplateField](./template-field.md)입니다. 둘은 하나의 문법과 하나의 칩 스타일을 공유합니다.
- 플레이스홀더가 없는 평범한 문자열은 컴포넌트가 전혀 필요하지 않습니다.

## 임포트

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## 리터럴 텍스트와 칩

내부가 맨 식별자인 — `[A-Za-z0-9_]` — `{{ word }}`만이 토큰이며, 나머지는 모두 리터럴 텍스트로 남습니다. 따라서 더 풍부한 엔진 문법이 이 컴포넌트를 거쳐 렌더링된다는 이유만으로 조용히 다시 쓰이는 일은 없습니다. 칩은 저장된 값이 어떤 간격을 썼든 항상 정규형인 `{{ name }}` 형태로 표기합니다.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

어휘의 `description`은 칩의 `title`이 되므로, 렌더링된 행도 호버하면 스스로를 설명합니다. `label`과 `group`은 메뉴 측 필드이며, 읽기 전용 경로는 이들을 결코 렌더링하지 않습니다.

## 알 수 없는 토큰과 여러 줄

어휘 밖의 토큰도 여전히 칩이 되며, `data-unknown`으로 표시됩니다 — 렌더러는 이해하지 못하는 값을 조용히 숨겨서는 안 됩니다. `multiline`은 인라인 구간을 줄바꿈되는 블록으로 바꾸며, 좁은 열의 긴 URL이 필요로 하는 처리가 바로 이것입니다.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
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
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**속성** — `TemplateText`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## 접근성

- 이 컴포넌트는 인라인 텍스트와 상호작용하지 않는 칩을 렌더링하므로, 포커스 정지점도 role도 추가하지 않습니다. 이것은 둘러싼 문장의 일부로 읽히며, 미리 보기에 필요한 것이 바로 그것입니다.
- 칩 텍스트는 정규형 `{{ name }}` 표기이고, 그 `title`은 어휘 설명을 담습니다 — 호버와 보조 기술이 같은 설명을 받습니다.
- 알 수 없는 토큰은 숨겨지지 않고 보이는 채로 표시되므로, 낡은 플레이스홀더가 있는 템플릿은 조용히 완전한 것으로 읽히는 대신 깨진 것으로 읽힙니다.

## 관련 컴포넌트

- [HkTemplateField](./template-field.md) — 편집 가능한 절반으로, 같은 칩에 어휘 패널과 칩 편집기가 더해집니다.
- [HkTagInput](./tag-input.md) — 순서 있는 key 배열 위의 태그 필드입니다.
- [HkMoneyInput](./money-input.md) — 표준 십진 텍스트 위의 통화 금액입니다.
