---
title: 액션 바
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar 액션 바

`HkActionBar`는 라이브러리에서 가장 작은 컴포넌트이며 자기 의견이 가장 적은 컴포넌트입니다. 인라인 `gap`과 기본 슬롯을 담은 `div.hk-action-bar` **하나**를 렌더링하고, 그 밖에는 아무것도 하지 않습니다. 모든 호스트가 플렉스 컨테이너를 다시 발명하지 않고도 액션 행에 안정적인 클래스 훅과 공유 간격을 주도록 존재합니다. 안의 버튼은 여러분의 것이고, 버튼 사이의 간격은 이 컴포넌트의 유일한 prop입니다.

Vue 컴포넌트 전체가 열다섯 줄이고 Rust 미러 전체가 `rsx!` 노드 하나입니다. 상태도, emit도, 변형도, 스타일시트도 없습니다. 그것이 핵심입니다. 바에는 시트가 없고 CSS를 더하지도 않으며, `hk-action-bar`는 호스트 스타일을 위한 클래스 훅이고, 이 컴포넌트가 하는 유일한 시각적 진술은 `gap`입니다.

- 행 위로 마우스를 올리면 **나타나는** 버튼 바는 `HoverRevealAction`이고, 카드 헤더에 사는 바는 `SectionCard`의 `actions` 슬롯입니다.
- 슬롯, 순서, 렌더러를 갖춘 페이지 수준 액션 클러스터는 `useActionBar`와 `ActionBarRenderer`입니다. 이 컨테이너가 아니라 컴포저블이 이끄는 시스템입니다.
- 캔버스 위의 단일 플로팅 도크는 `DockBar`이고, 상태 표시등의 푸터는 [ConnectionStatus](./connection-status.md)입니다.

## 임포트

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Vue 쪽은 배럴에서 두 가지 표기로 컴포넌트를 내보냅니다. `HkActionBar`와 레거시 별칭 `HActionBar`이므로 어느 쪽으로 입력해도 됩니다. Rust 쪽이 까다롭습니다. `ActionBar`는 `theme::` 아래에 있고 크레이트 루트에서 재내보내지지 않으므로, `use hikari_components::*`만으로는 컴포넌트 블록 이름이 스코프에 들어오지 않습니다. `rsx!` 블록 안에서는 이 페이지 모든 예제의 Rust 예시 코드에 적힌 그대로, 호출 앞에 블록 수준 `use` 한 번을 두면 됩니다:

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps`는 **prelude에** 있습니다. 따라서 `theme::` 뒤에 있는 것은 함수뿐입니다. 이 비대칭은 컴파일 오류로 대가를 치르기 전에 알아 둘 가치가 있습니다. `use hikari_components::theme::ActionBar;`는 컴포넌트를 해석하지만, `ActionBarProps`는 계속 prelude에서 옵니다. (이 작업 트리에서 확인: 위의 예시 코드 형태는 `docs_fences.py check-rust`로 컴파일되고, `theme::ActionBar { … }`를 컴포넌트 블록으로 쓰면 되지 않습니다. `rsx!`는 태그로 베어 식별자를 받습니다.)

## 바와 그 간격

`gap`은 양쪽 모두 `String`이고 같은 기본값 `"0.5rem"`을 가지며, 요소의 인라인 스타일에 **그대로** 기록됩니다(`gap:{gap}`). 검증도 단위 강제도 없습니다. 따라서 `gap: "1.5rem"`, `gap: "12px"`, `gap: "var(--space-8)"`이 모두 동작하고(CSS 사용자 정의 속성은 유효한 gap 값입니다), 브라우저가 이해하지 못하는 값은 손으로 쓴 style 속성에서와 꼭 같은 방식으로 브라우저가 버립니다.

바는 `display`를 **스스로 설정하지 않습니다**. 컴포넌트의 인라인 스타일은 `gap`이고 그 밖에는 없으며, Vue 트리에도 벤더링된 미러에도 `hk-action-bar` 규칙은 존재하지 않습니다. 따라서 *누군가* 스타일을 주기 전까지 이 요소는 평범한 블록입니다. 안에 버튼이 둘이면 기본 블록 레이아웃 아래 세로로 쌓이고, 호스트 규칙(또는 바를 자체 크롬으로 감싸는 사용자)만이 행을 만듭니다. "바"라고 해서 컴포넌트만으로 "행"을 뜻한다고 가정하지 말고, 필요하면 자체 클래스를 더하십시오.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

TSX 카드는 실제 라이브러리 버튼을 쓰고, Rust 카드는 평범한 `<button>` 요소를 씁니다. 이 페이지는 컨테이너에 관한 것이고 미러의 예제 마크업은 컨테이너 수준에 머물기 때문입니다. 중요한 것은 공유 부분입니다. 두 카드 모두 인라인 `gap:0.75rem`과 두 자식을 담은 `.hk-action-bar` 하나입니다.

## 하나의 prop, 그리고 통과 규칙

`gap`은 양쪽에서 선언된 유일한 prop이고, Rust의 `children: Element`에는 기본값이 없습니다. `children`을 빠뜨리면 빈 바를 렌더링하는 대신 `` `children` is required but was not provided ``로 패닉합니다. Vue 쪽에서 기본 슬롯은 선택 사항이고, 빈 슬롯은 gap이 그대로 붙은 빈 `.hk-action-bar` div를 렌더링합니다. 무해한 높이 0의 행입니다.

컴포넌트가 그 밖에 아무것도 선언하지 않으므로 **다른 모든 속성은 통과합니다**. `class`, `id`, `role`, `aria-label`, `data-*`, 이벤트 리스너가 손대지 않은 채 루트 div에 도착합니다. 이것이 이 컴포넌트의 의도된 탈출구입니다. 바는 일부러 스타일시트를 배포하지 않으므로 테마와 이름 붙이기는 호스트의 일이고, 통과가 유일한 통로입니다.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** 첫 번째 카드의 `aria-label`은 Vue 전용입니다. Vue는 선언되지 않은 `aria-label`을 평소의 통과를 통해 루트에 쓰므로 바에 이름을 붙일 수 있습니다. 하지만 `role`은 타입 차원에서 선언되지 않은 것이 **아닙니다**. `vue-tsc`는 `<HkActionBar role="group">`을 `TS2322 ... Property 'role' does not exist on type ... HkActionBar`로 거부합니다. JSX 컴포넌트 타입은 선언된 prop만 받기 때문입니다. 런타임에서는 그 속성이 여전히 DOM에 도달하고, 타입 검사만이 TSX에서 쓰는 것을 막습니다. 따라서 이름이 붙은 그룹은 양쪽 모두에서 컴포넌트 바깥(래퍼 `div`)에 `role`을 적용해야 합니다. 미러는 `gap` / `children`만 선언하고 그 밖에는 아무것도(`class`도, `style`도, 속성 백도) 선언하지 않으므로 Rust 호스트는 컴포넌트를 통해 바에 이름을 붙이거나 클래스를 붙일 수 없습니다. Rust 페이지에 그룹 랜드마크가 필요하면 `role`과 `aria-label`을 가진 `div`로 바를 감싸십시오. 안쪽 바는 그대로입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**속성** — `ActionBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 바는 평범한 `<div>`입니다. role도, 랜드마크도, 탭 정지점도, 자체 이름도 없습니다. 포커스 순서는 안의 버튼 순서 그대로이므로, 액션 넷으로 된 바는 정지점 넷이고 그 밖에는 없습니다.
- 이름을 붙이는 것은 호스트의 몫이며, TSX에서는 컴포넌트에 `role`을 설정할 수 없습니다("하나의 prop, 그리고 통과 규칙" 참고). 바를 `div role="group" aria-label="Dialog actions"`로 감싸거나, `aria-label`만 넘기고 바가 그룹은 아니되 이름은 갖는다는 점을 받아들여야 합니다. Rust 쪽에는 통과가 아예 없으므로 래퍼가 유일한 길입니다.
- 컴포넌트 안에서 시각적으로 숨겨진 것도, 장식도, 낭독되는 것도 없습니다. 아이콘도, 텍스트도, 라이브 영역도 없습니다. 포커스가 바에 들어왔을 때 스크린 리더가 말하는 것은 자식들이 말하는 것입니다.
- 키보드 접근은 전적으로 자식의 것입니다. 바는 포커스를 가두지 않고, 화살표 키 탐색을 더하지 않으며, 로빙 tabindex도 관리하지 않습니다. 탭 정지점 하나와 화살표 키를 원하는 툴바는 그 동작을 스스로 가져와야 합니다.
- `gap` 인라인 스타일은 표현일 뿐이며 보조 기술에 어떤 의미도 지니지 않습니다.

## 관련 컴포넌트

- [ConnectionStatus](./connection-status.md) — 이 레이어의 다른 `theme::` 컨테이너입니다. 액션 행이 아니라 상태 필을 조합한 푸터 밴드입니다.
