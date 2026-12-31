---
title: 섹션 카드
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard 섹션 카드

`HkSectionCard`는 표준 제목 섹션입니다: 선택적인 힌트 줄을 동반한 제목이 본문을 담는 카드 위에 놓이고, 카드 아래에는 선택적인 각주 줄이 붙습니다. 이것이 존재하는 이유는, 여러 리스트(설정 카테고리, 탭 패널, 대시보드)로 이루어진 페이지가 제목과 본문 사이의 리듬과 힌트 타이포그래피를 호출 지점마다 각자 여백을 손으로 맞추는 대신 하나의 정의에서 얻도록 하기 위해서입니다.

- 제목이 없는 순수한 표면에는 [HkCard](./card.md)를 쓰십시오. 카드가 패널 전체이고 캡션이 단순한 `title`이라면 카드 하나로 충분합니다.
- 제목이 필요 없는 두 블록 사이의 구분선에는 [HkDivider](./divider.md)를 쓰십시오.
- 페이지 수준의 스캐폴드가 새로고침 중에도 채워진 행을 화면에 유지하는 곳에서는 이 섹션이 `loading`이 true일 때마다 본문을 교체합니다. 아래의 상태 설명을 참고하십시오.

## 임포트

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 형태는 일반 함수, `SectionCard(SectionCardProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. `title`은 `#[default]`가 없는 유일한 필드이고 그 자체의 기본값은 빈 문자열이므로, 생략된 title은 아무것도 아닌 것이 아니라 빈 제목 엘리먼트를 렌더링합니다.

## 제목, 힌트, 개수

`title`은 필수입니다. `hint`는 제목 아래의 설명 줄, 곧 모든 섹션이 일일이 직접 쓰던 "이 리스트는 무엇을 위한 것인가" 문구입니다. `level`은 제목 엘리먼트만 고릅니다(`h2`, 기본값은 `h3`, 캡션이 문서 개요에 들어가지 않아야 할 때는 `div`). 시각적 크기는 헤더 스타일이 고정합니다. `count`는 제목 옆의 후행 배지로 렌더링됩니다. `dense`는 밀집한 패널을 위해 헤더 간격을 좁힙니다.

섹션은 섹션 내부의 리듬(제목 블록과 그다음 카드)만 소유합니다. 섹션 *사이*의 간격은 페이지의 몫입니다. 이 컴포넌트는 설계상 바깥 여백을 더하지 않으므로 여러 형제는 부모 자신의 `gap`이 필요합니다. 그래서 샘플에서 flex 열을 쓰는 것입니다.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## 슬롯: 아이콘, 동작, 설명, 푸터

`icon`은 선행 글리프이고 `actions`는 제목 옆의 오른쪽 정렬 클러스터입니다. Vue에서는 둘 다 헤더의 슬롯을 거치므로 타입이 붙는 형태는 `v-slots`입니다. `description` 슬롯은 텍스트가 아닌 힌트를 위한 헤더의 폴백으로, 헤더 내부의 prop 우선 규칙과 똑같이 `hint` prop이 설정되지 않았을 때만 렌더링됩니다. `footer` 슬롯은 같은 리듬으로 카드 아래에 덧붙이는 주석을 더하므로, 그 주석들은 더 이상 사용자마다 여백을 잡는 일이 되지 않습니다.

Rust 미러에서는 같은 네 가지가 `Element` 슬롯입니다. 헤더의 아이콘 크기는 호스트 자신의 것이므로, 글리프가 주입되기를 기대하지 말고 헤더가 쓰는 크기(15단위)로 직접 만드십시오.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## 상태와 본문 패딩

본문에는 세 가지 상태가 있습니다. `error`는 본문을 알림으로 대체하고, `loading`은 본문을 가운데 정렬된 스피너로 대체하며, 그 밖의 경우에는 기본 슬롯이 렌더링됩니다. 둘 다 설정되면 `error`가 이기고, 빈 문자열은 오류 없음으로 칩니다. 이 상태 판단은 JavaScript의 truthiness를 따릅니다. 두 상시 상태는 모두 *패딩이 있는* 카드에 올라타는데(상태는 콘텐츠이지 테이블이 아닙니다), 정상 본문은 `padded`를 따르며 이것의 기본값은 `false`입니다. 테이블이 자체 셀 패딩을 갖고 카드 안에 딱 맞게 붙어야 하기 때문입니다.

`loading`은 true일 때마다 본문을 대체합니다. 이는 빈 본문만 교체하고 새로고침 중에도 채워진 행을 화면에 유지하는 페이지 수준 스캐폴드와 의도적으로 다른 점입니다. 섹션의 최초 로딩에 `loading`을 넘기고, 매번의 재조회에는 넘기지 마십시오. 그러지 않으면 새로고침이 사용자가 읽고 있는 리스트를 비웁니다.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## 추가 동사

`add`는 제목의 표준 로컬 추가 동사를 전달합니다. 24px 고스트 플러스 버튼이 제목의 동작 묶음 맨 앞에 옵니다. 접근 가능한 이름은 기본으로 섹션 `title`을 쓰고 `addLabel`로 바꿀 수 있으며 `addDisabled`로 비활성화되고, 클릭하면 마우스 이벤트와 함께 `add`를 발생시킵니다——그래서 섹션은 더 이상 `actions` 슬롯에서 이 버튼을 직접 만들지 않습니다. Rust 미러에서 같은 동사는 `add`, `add_disabled`, `add_label`, `on_add`입니다.

사용자 `actions`는 추가 버튼 뒤에 렌더링되고, `add`나 `actions`가 없으면 제목은 동작 묶음을 렌더링하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**속성** — `SectionCard`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 제목은 제목 텍스트를 감싸는 실제 `h2` 또는 `h3` 엘리먼트여서 문서 개요에 들어갑니다. 섹션이 이미 자체 제목을 가진 페이지 안에 중첩될 때 그 개요를 타당하게 유지하는 것은 `level`입니다. `level="div"`는 개요 항목 없이 시각적 제목만 렌더링하므로, 주변 구조가 이미 그룹의 이름을 붙였을 때만 쓰십시오.
- 섹션 엘리먼트는 `<section>`이며, 접근 가능한 이름이 없으면 일반 영역에 그칩니다. 이름을 붙인다는 것은 래퍼에 기대는 것이 아니라 제목에 알맞은 레벨을 주어 개요에 들어가게 하는 것입니다.
- 설명 줄은 제목 아래의 `<p>`이며 제목 이름의 일부가 아닙니다. 스크린 리더 사용자는 제목을 듣고 나서 힌트를 듣고, 그 순서대로입니다.
- `count`는 제목 옆의 평범한 span이라서 제목 텍스트의 일부로 읽힙니다("Deployments 3"). 짧게 유지하십시오. `error`와 `loading`은 둘 다 본문 위에 얹히는 것이 아니라 본문을 대체하므로, 상태가 유지되는 동안 접근성 트리에 낡은 내용이 남지 않습니다.

## 관련 컴포넌트

- [HkCard](./card.md) — 이 섹션이 감싸는 테두리 표면이며, 자체 패딩과 스크롤 옵션을 지닙니다.
- [HkDivider](./divider.md) — 제목이 필요 없는 구분을 위한 순수한 구분선입니다.
- `HkTable` — 패딩 없는 본문을 보통 채우는 리스트입니다.
- [HkAlert](./alert.md) — `error` 상태가 렌더링하는 알림입니다.
