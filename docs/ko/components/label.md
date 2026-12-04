---
title: Label 레이블
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label 레이블

`HkLabel`은 통합 레이블/텍스트 셸입니다: 레이블을 표시하는 모든 컨트롤이 자신의 문자를 그리는 단일 `span.hk-label.hk-label-{size}`입니다 — 체크박스 행, 라디오 행, 스위치 행, 그리고 로그인 폼 아래의 동의 줄. 평범한 텍스트는 `text`로 지나가고, 더 풍부한 것(동의 내 링크, 아이콘, 섞인 강조)은 기본 슬롯으로 지나갑니다. 둘 다 같은 셸으로 들어가므로, 평범한 "로그인 기억"과 클릭 가능한 링크가 있는 동의가 같은 폰트, 크기, 색으로 읽힙니다.

- 필드 *위*의 캡션은 필드 자체의 `label` prop입니다 — [HkInput](./input.md)을 보십시오. `HkLabel`은 이미 박스를 가진 컨트롤의 텍스트입니다.
- 패널 전체의 내용을 이름붙이는 레이블은 이 셸이 아니라 제목입니다.
- 닫는 칩은 [Tag](./tag.md)입니다. 이 셸은 닫기 어포던스를 가지지 않습니다.

## 임포트

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

Rust 형태는 평범한 함수 `Label(LabelProps { … })`입니다. Vue 형태와 마찬가지로 `text`도 슬롯 내용도 없으면 아무것도 렌더링하지 않으며, 둘 다 있을 때는 슬롯이 `text`보다 우선합니다.

두 형태 모두 크레이트 루트와 prelude에 있으므로 예제는 라이브러리 자체의 glob 임포트로 컴파일되고 추가 임포트 줄이 필요 없습니다.

## 크기

`hk-label-sm` / `hk-label-md` / `hk-label-lg`가 전달하는 세 단계가 있습니다: `sm`은 시트의 매우 작은 단계, `md`(기본값)는 기본 단계, `lg`는 중간 단계입니다. 크기는 글자 크기만 바꿉니다 — 줄 높이와 잉크는 기본 규칙을 따르므로, 한 줄에 섞인 크기들은 공통 베이스라인을 유지합니다.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## 텍스트 또는 슬롯

`text`는 평범한 텍스트 경로입니다: 이스케이프되어 셸 안에 쓰이므로 번역 문자열이나 사용자 이름을 마크업 파싱 없이 넣을 수 있습니다. 기본 슬롯는 풍부한 경로입니다: 링크, 아이콘, 강조가 섞인 여러 구절 — 셸는 어느 경우든 자신의 타이포그래피를 유지하므로, 단일 레이블 컴포넌트를 두는 이유가 바로 그것입니다.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

두 번째 블록의 링크는 허용된 유일한 풍부 요소입니다: 시트가 앵커에 기본 액센트 색을 입히고 호버와 포커스에서 밑줄을 그어주므로, 호스트 CSS 없이도 동의 링크가 시각적으로 상호작용 가능해 보입니다. Rust에서는 슬롯만 있고 `text`가 없는 블록을 `empty_vnode()` 형태의 비어 있음으로 전달하면 같은 "둘 다 없음" 검사를 거치므로, 내용이 있을 때만 셸가 렌더링됩니다.

## 빈 상태

`text`도 슬롯 내용도 없으면 컴포넌트는 **아무것도 렌더링하지 않습니다**: Vue는 렌더 함수에서 `null`을 반환하고 Rust 미러는 빈 vnode를 반환합니다. 이는 의도적입니다 — 부모가 조건부로(`v-if` 형태)채우는 레이블 슬롯는 빈 박스도, 엘리에 남는 마진도, 레이아웃이 셈 이름 없는 `<span>`도 남기지 않습니다.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

빈 문자열은 양쪽 모두에서 없는 것으로 취급됩니다(Vue는 `!!props.text`를, 미러는 `!text.is_empty()`를 검사합니다). 따라서 `text=""`와 `text`가 전혀 없는 것은 같이 동작합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**속성** — `Label`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## 접근성

- 셸는 `<span>`입니다: 레이블 엘리먼트가 아니고 포커스도 받지 않습니다. 체크박스나 스위치를 클릭 가능하게 만들지 않으며, 옆의 컨트롤과 **연결되지 않습니다**. 텍스트로 레이블이 붙어야 하는 컨트롤은 실제 `<label>`, 또는 셸를 가리키는 자신의 `aria-labelledby`가 셸를 감싸거나 옆에 있어야 합니다 — 디자인 시스템의 컨트롤은 자신의 컴포넌트 안에서 그 연결을 처리합니다.
- 보이는 텍스트를 컨트롤의 이름으로 유지하십시오: 스크린 리더는 셸 안의 텍스트를 문서 순서대로 읽으므로, 동의 내 링크는 도달 가능하고 링크로 알려지며 나머지 문장은 텍스트로 읽힙니다.
- 셸를 제목이나 랜드마크 캡션에 쓰지 마십시오: 제목 역할이 없으므로 레이블로만 구성한 페이지는 아웃라인이 없습니다. 실제 제목을 쓰고 타이포그래피는 페이지를 따르게 하십시오.
- 크기는 시각적인 것일 뿐입니다. 세 단계 모두 자신의 크기로 읽히므로 `sm` 레이블도 온전한 이름이지만, 터치 표면에서 `sm` 행은 그 행이 이름붙이는 컨트롤의 탭 대상을 작게 만듭니다. `sm`은 작은 컨트롤보다는 넉넉한 행 높이와 짝을 지어 주십시오.

## 관련 컴포넌트

- [HkInput](./input.md) — 캡션이 실제 `<label>`인 필드이며, 이 셸이 하지 않는 일을 보여 주는 대조입니다.
- [HkIcon](./icon.md) — 레이블의 슬롯 안에 따라니는 글리프입니다.
- [HkKbd](./kbd.md) — 같은 행의 끝에 놓이는 단축키 힌트입니다.
- [Tag](./tag.md) — 레이블 텍스트가 아니라 토큰을 위한 칩입니다.
