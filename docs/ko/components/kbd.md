---
title: Kbd 키보드 키
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd 키보드 키

`HkKbd`는 키보드 단축키를 렌더링합니다: 문자열 `Ctrl+K`가 키마다 하나의 `<span>`을 담은 `<kbd>`로 바뀌고 키 사이에 `+` 구분자가 들어갑니다. 그래서 호스트가 각 키캡와 구분자를 따로 스타일할 수 있습니다. 이 라이브러리에서 **스타일시트를 전혀 배포하지 않는** 유일한 컴포넌트입니다 — `.hk-kbd`, `.hk-kbd-{size}`, `.hk-kbd-sep`, `.hk-kbd-key`는 의미를 드러내는 후크일 뿐이고, 테두리(보더, 라운드, 배경, 키캡 그림자)는 호스트의 몸입니다.

- 명령 행 끝의 단축키 힌트가 바로 이 컴포넌트입니다. 행 자체는 타이포그래피 컴포넌트가 아니라 탐색 크롬입니다.
- 키 하나를 대신하는 단일 글리프는 `aria-hidden`을 가진 [HkIcon](./icon.md)이며, 이 컴포넌트와 같은 노출 모델을 씁니다.
- 키가 아니라 토큰을 지칭하는 태그형 칩은 [Tag](./tag.md)입니다.

## 임포트

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Kbd(KbdProps { … })`이며 같은 트리를 렌더링합니다: `aria-hidden="true"`를 가진 `kbd.hk-kbd.hk-kbd-{size}`, 키마다 하나의 span, 첫 키 앞을 제외한 모든 키 앞의 `span.hk-kbd-sep`, 그리고 키마다 하나의 `span.hk-kbd-key`입니다. Vue 형태와 마찬가지로 빈 스타일시트를 배포하므로 둘 다 키캡 모양을 위해 호스트의 CSS가 필요합니다.

두 형태 모두 크레이트 루트와 prelude에 있으므로 예제는 라이브러리 자체의 glob 임포트로 컴파일되고 추가 임포트 줄이 필요 없습니다.

## 크기

두 단계가 있습니다: `sm`과 `md`(기본값). 그들은 클래스일 뿐 그 외의 것은 아니어서, `HkKbd`에는 크기를 붙일 스타일시트가 없습니다. 따라서 `hk-kbd-sm`과 `hk-kbd-md`는 호스트가 자신의 크기 규칙을 걸 두 개의 후크입니다.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## 분할과 구분자

`keys`는 `+`에서 분할되고 각 던어리의 앞뒤 공백이 제거됩니다. 그래서 `"Ctrl+K"`와 `"Ctrl + K"`는 (두 개의 키로) 동일하게 렌더링되고, `"Ctrl+Shift+K"`는 세 개로 렌더링됩니다. 빈 던어리도 유지됩니다: `"A++B"`는 `A`와 `B` 사이에 빈 키캡을 렌더링하므로, 단축키 문자열에 잘못 들어간 `+`가 조용히 사라지지 않고 보입니다. 구분자는 컴포넌트가 그립니다(`span.hk-kbd-sep` 안의 `+`). `keys`에 직접 입력하지 마십시오.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

처음 두 블록은 바이트 수준에서 다르지만 같은 트리를 렌더링합니다 — 공백 제거로 인해 설정 파일이나 번역 카탈로그에서 온 단축키 문자열을 그대로 전달해도 안전해집니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**속성** — `Kbd`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## 접근성

- `<kbd>` 전체가 `aria-hidden="true"`입니다. 단축키는 주변 UI가 이미 말해 주는 것을 반복하는 **시각적** 편의입니다. 접근 가능한 이름이 명령인 메뉴 행, 동작을 이름으로 명시하는 툴팁 등이 그러한 예입니다. `HkKbd`가 무엇이든 알린다고 기대하지 마십시오.
- 보조 기술에서 숨겨지므로 이 컴포넌트는 필수 키스트로크의 *유일한* 사본을 둘 자리로는 잘못된 선택입니다. 키보드만으로 가능한 경로가 유일한 방법이라면 그 사실을 본문(또는 컨트롤의 접근 가능한 설명)에 적고 키캡에만 두지 마십시오.
- 내부에 포커스를 받는 것은 없습니다: 키는 span이고 컴포넌트는 핸들러를 받지 않습니다. 조작이 가능해야 하는 액션 안내 요소는 버튼이며, 그 레이블에 단축키를 언급할 수 있습니다.
- 공백 제거는 렌더링 편의일 뿐 정규화가 아닙니다: `keys`를 하나의 표준 순서(`Ctrl+Shift+K`, 수정자 먼저)로 유지하여 같은 동작의 두 표기가 두 화면에서 달라 보이지 않게 하십시오.

## 관련 컴포넌트

- [HkIcon](./icon.md) — 단일 글리프이며, 역시 `aria-hidden`과 잘 어울리고 기본적으로 스타일이 없습니다.
- [Label](./label.md) — 단축키가 끝을 장식하는 행을 위한 공용 텍스트 셸입니다.
- [Tag](./tag.md) — 키스트로크가 아니라 토큰, 필터, 테마 키워드를 위한 칩입니다.
