---
title: Anchor 앵커
icon: anchor
component:
  layer: layer2
  group: navigation
  order: 110
  rust: Anchor
---

# Anchor 앵커

`Anchor`는 Rust 전용 인페이지 내비게이션 레일입니다: `AnchorItem` 목록을 버튼으로 렌더링하고, 그 뒤에 호스트의 자식들(버튼이 가리키는 섹션들)이 이어집니다. 누르면 해당 항목이 활성으로 표시되고, 브라우저 타깃에서는 이름이 가리키는 섹션으로 페이지를 스크롤합니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Anchor`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에서 자리를 잡았고, `packages/vue/src`에는 `HkAnchor`가 없으므로 Vue 쌍둥이도 공유 스타일시트 미러도 없습니다. 형태는 좁습니다 — 일반 텍스트 버튼의 고정 측면 레일과 호스트의 콘텐츠뿐이며 — 부드러운 스크롤 동작은 크레이트가 `wasm32`용으로 컴파일될 때만 존재합니다: 다른 타깃에서는 누름 핸들러가 활성 표시만 이동시킵니다. 새 작업에서는 호스트 자체의 목차 마크업이 대체물입니다. 스크롤 컨테이너에 `scroll-behavior: smooth`를 둔 카드 내부의 제목 목록은 고정 배치와 타깃에 따라 달라지는 스크롤 없이 같은 용도를 충당합니다.

- 레일은 긴 문서를 위해 만들어졌습니다: 각 `href`는 프래그먼트(`"#section-id"`)이고, 각 대상은 같은 문서 어딘가에서 그 `id`를 지닌 요소여야 합니다.
- 문서 안이 아니라 페이지 사이를 이동하는 메뉴는 `Menu` 또는 [Sidebar (legacy)](./sidebar-legacy.md)입니다.
- 링크 없이 순서상의 위치를 보여 주는 단계 표시줄은 [Stepper](./stepper.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Anchor, AnchorItem
use hikari_components::prelude::*; // AnchorProps, rsx!, VNode
```

`Anchor`는 prop을 구조체 필드 목록이 아니라 함수 매개변수로 선언하고, `#[component]`가 그것들로 구조체를 만듭니다: `#[props(default = …)]`가 없는 매개변수는 빌더가 `Some`으로 채우는 `Option<T>` 필드가 됩니다. 그러므로 `items`와 `children`은 구조체에서 필수이고, 블록에서는 `Some(…)`으로 적어야 합니다 — `items: Some(vec![…])`와 `children: Some(rsx! { … })` — 반면 `items`는 함수를 직접 호출하는 다른 문서에서만 그냥 적습니다. `position`, `offset`, `class`는 기본값을 지니며 그냥 적습니다. `AnchorItem`은 크레이트 자체의 두 필드 구조체 `{ href: String, title: String }`이며, 프렐류드가 아니라 `hikari_components`에 있습니다.

## 레일과 그 항목들

모든 항목은 `<button class="hk-anchor-link">`가 됩니다. 레일의 클래스는 팔레트의 유틸리티 빌더에서 옵니다 — 플렉스 칼럼, 0.5rem 간격, 0.75rem 패딩 — 그 위에 각 버튼 자체의 시트 규칙(8px / 12px 패딩, nowrap, 호버 틴트)이 얹힙니다. 활성 항목은 `href`가 눌린 항목이며 `hk-anchor-active`를 지닙니다.

`position`의 기본값은 `"right"`이고 `hk-anchor-right`를 고릅니다. 그 밖의 값은 모두 `hk-anchor-left`로 대체됩니다 — `"left"` 문자열만이 기본값이 아닙니다. 두 클래스 모두 `position: fixed`이며 세로로 가운데 정렬되므로, 레일은 흐름에서 떨어져 그 가장자리에서 20px 떨어진 채 페이지 위에 뜹니다.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#overview".to_string(), title: "Overview".to_string() },
                AnchorItem { href: "#access".to_string(), title: "Access".to_string() },
                AnchorItem { href: "#billing".to_string(), title: "Billing".to_string() },
            ]),
            children: Some(rsx! {
                h2 { id: "overview", "Overview" }
                p { "What the workspace contains." }
                h2 { id: "access", "Access" }
                p { "Who may open the workspace." }
                h2 { id: "billing", "Billing" }
                p { "What the workspace costs." }
            }),
        }
    }
}
```

## children 슬롯과 offset

자식들은 섹션이며, `Anchor`는 레일과 같은 래퍼 안에 그것들을 그대로 렌더링합니다 — `href` 외에는 들여다보지 않습니다. 레일은 고정되어 있어 그 래퍼에서 너비를 차지하지 않습니다: 호스트는 섹션 칼럼을 흐름에 두고 버튼들은 그 옆에 뜹니다.

`offset`은 픽셀 단위 `i32`이며 기본값은 `20`입니다. 브라우저 타깃에서는 누를 때 대상 요소의 `rect.y - offset - scrollY`를 계산해 플랫폼 레이어에 `smooth` 동작으로 그만큼 스크롤하도록 요청하므로, 섹션의 상단이 뷰포트 원점 아래 `offset` 픽셀에 자리 잡습니다. 고정 페이지 헤더를 위한 여유 공간이 바로 그 숫자의 용도이며, 상수 자체는 다른 어디에도 더해지지 않습니다.

```hikari rust
rsx! {
    div { style: "max-width:420px;text-align:left;display:grid;gap:8px",
        Anchor {
            items: Some(vec![
                AnchorItem { href: "#install".to_string(), title: "Install".to_string() },
                AnchorItem { href: "#upgrade".to_string(), title: "Upgrade".to_string() },
            ]),
            offset: 64,
            class: "host-anchor".to_string(),
            children: Some(rsx! {
                h2 { id: "install", "Install" }
                p { "Add the crate to the manifest." }
                h2 { id: "upgrade", "Upgrade" }
                p { "Change the version and rebuild." }
            }),
        }
    }
}
```

## 스크롤은 어디서 오는가

타깃에 따라 달라지는 것은 누름 핸들러뿐입니다. 활성 표시가 스크롤 위치를 따라가게 하는 훅인 컴포넌트의 `use_scrollspy` 헬퍼도 `#[cfg(target_arch = "wasm32")]` 아래에 선언되어 있어, 브라우저가 아닌 빌드에서는 컴파일되지도 내보내지지도 않습니다. 누름 뒤에서 쓰이는 내보내진 스크롤 헬퍼들(`get_element_rect_by_id`, `get_scroll_y`, `scroll_to_with_options`)은 no-op 스텁이 있는 플랫폼 모듈의 평범한 함수이므로 위 예제는 어느 타깃에서든 렌더링되고 컴파일됩니다. 브라우저가 아닌 타깃이 잃는 것은 오직 실제 이동뿐입니다.

레일이 정적 빌드로 렌더링될 때 이 분리를 알아 두는 것이 좋습니다: 스냅샷은 모든 항목을 보여 주되 어느 것에도 표시가 없습니다. 표시는 비어 있는 채로 시작해 누를 때만 채워지기 때문입니다.

```hikari rust
rsx! {
    Anchor {
        items: Some(vec![
            AnchorItem { href: "#one".to_string(), title: "One".to_string() },
            AnchorItem { href: "#two".to_string(), title: "Two".to_string() },
        ]),
        children: Some(rsx! {
            h2 { id: "one", "One" }
            p { "The first section." }
            h2 { id: "two", "Two" }
            p { "The second section." }
        }),
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Anchor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<AnchorItem>` | — | — |
| `position` | `String` | `"right".to_string()` | — |
| `offset` | `i32` | `20` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | — | — |

<!-- api:end -->

## 접근성

- 레일은 목록 시맨틱도 그룹 이름도 없는 `<button>`들의 `div`입니다: 스크린 리더는 "이 페이지의 목차"가 아니라 흩어진 버튼들을 만나게 됩니다. 레일이 실제 랜드마크라면 호스트 마크업에서 `aria-label`을 가진 `nav`로 그 집합을 감싸십시오.
- `title`이 버튼의 유일한 내용이므로 접근 가능한 이름은 항목 텍스트입니다. `href`는 링크로 렌더링되지도 설명되지도 않으며, 제목이 헤딩처럼 읽히는 동안에는 괜찮지만 그렇지 않을 때는 오해를 낳습니다.
- 어느 항목이 활성인지 드러내는 것은 없습니다. `hk-anchor-active`는 배경 변화만 있는 클래스로 `aria-current`도 눌림 상태도 없으므로, 스크린 리더 사용자는 레일만으로 자기가 어디 있는지 알 수 없습니다.
- 버튼은 실제 버튼입니다: Tab이 순서대로 닿고 Enter / Space가 활성화합니다. 그것이 일으키는 페이지 스크롤은 `smooth` 스크롤이며, 브라우저의 모션 규칙이 이를 억제할 수 있습니다.
- 레일은 `position: fixed`에 세로 가운데 정렬이므로, 짧은 뷰포트에서는 긴 `items` 목록이 양쪽 가장자리를 넘어 넘칠 수 있습니다. 시트가 최대 높이도 자체 스크롤도 설정하지 않기 때문입니다.

## 관련 컴포넌트

- [Sidebar (legacy)](./sidebar-legacy.md) — 링크가 다른 제목이 아니라 다른 페이지로 갈 때의 Rust 내비게이션 트리입니다.
- [Stepper](./stepper.md) — 링크는 필요 없고 위치가 중요할 때의 단계 표시줄입니다.
- [Layout](./layout.md) — 보통 문서의 섹션들을 담는 레거시 프레임입니다.
