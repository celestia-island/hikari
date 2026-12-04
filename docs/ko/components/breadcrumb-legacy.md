---
title: Breadcrumb (legacy) 브레드크럼 (레거시)
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb (legacy) 브레드크럼 (레거시)

`Breadcrumb`는 레거시 마이그레이션 표면입니다: Rust 크레이트의 경로 추적으로, `BreadcrumbItem`들을 담은 `<nav aria-label="Breadcrumb">`이며 각 항목은 앵커(또는 평범한 span) 뒤에 화살표 구분자가 붙습니다. `BreadcrumbSeparator`는 같은 화살표를 독립 요소로 만든 것입니다. 기존 Rust 페이지가 계속 빌드되도록 유지하며, 새 코드는 Vue 경로인 [HkBreadcrumb](./breadcrumb.md)를 선호해야 합니다.

세 조각은 자체 페이지가 없습니다 — `BreadcrumbItem`과 `BreadcrumbSeparator`는 그것들을 배치하는 컨테이너와 함께 이 페이지에서 문서화됩니다.

- 이름을 공유하는데도 둘은 서로의 **미러가 아닙니다**. `HkBreadcrumb`는 하나의 `items` 배열(`{ label, to }`)을 받아 항목을 생성하는 `<ol>`을 렌더링하는 Vue 전용 컴포넌트이고, 이 `Breadcrumb`는 호스트가 자식을 직접 쓰는 Rust 컨테이너로, 항목마다 `href`와 `onclick`에 따라 링크/span을 고르며 목록 요소도, 자체 `separator`도 렌더링하지 않습니다. 두 언어에서 같은 이름은 서로 다른 두 컴포넌트를 뜻합니다.
- 이미 이 형태를 렌더링하는 Rust 페이지를 마이그레이션하는 동안 사용하십시오. 새 표면에서는 목록 시맨틱과 크기 단계를 소유하는 [HkBreadcrumb](./breadcrumb.md)를 사용하십시오.
- 측면 레일의 섹션 경로는 [Sidebar (legacy)](./sidebar-legacy.md)이고, 단일 "목록으로 돌아가기" 링크는 `Link`입니다.

## 임포트

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

각각은 prop 구조체를 받는 평범한 함수입니다: `Breadcrumb(BreadcrumbProps { … })`, `BreadcrumbItem(BreadcrumbItemProps { … })`, `BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`입니다. 필드가 있는 두 prop 구조체 — `BreadcrumbProps`와 `BreadcrumbItemProps` — 는 프렐류드에 있고, `BreadcrumbSeparator`는 매개변수 하나를 인라인으로 선언하므로 그 구조체는 프렐류드에 없습니다. 셋 모두의 모든 필드에 기본값이 있으므로 `rsx!` 안에서는 모든 prop을 생략할 수 있습니다 — 생략하면 빈 문자열로 렌더링되는 `item_key`도 마찬가지입니다. 작동하지 **않는** 표기가 두 가지 있으며, 둘 다 미끄러지는 required-slot 규칙에서 옵니다: `Breadcrumb`의 끝 `children`은 그냥 적어야 하고(`children: rsx! { … }`), 항목의 `children`도 마찬가지입니다(`children: rsx! { span { "Home" } }` — 끝의 쉼표에 주의하십시오). 어느 쪽이든 `Some(…)`으로 감싸면 타입 오류입니다.

## 경로와 그 항목들

`Breadcrumb`는 팔레트에서 클래스 목록(`hk-breadcrumb`에 플렉스 행과 0.5rem 간격)을 만들고, `class`를 덧붙이고, `<nav>`에 `aria-label="Breadcrumb"`를 씁니다. 자식은 순서대로의 항목들이 전부이며 다른 것은 없습니다 — 컴포넌트는 말단 항목도, 끝 구분자도 추가하지 않습니다.

`BreadcrumbItem`은 두 필드로 결정되는 세 가지 형태를 취합니다: `href`가 있으면 `<a class="hk-breadcrumb-link">`를 렌더링하고, `href` 없이 `onclick`이 있으면 핸들러를 그대로 지닌 `<span class="hk-breadcrumb-link">`를 렌더링하며, 둘 다 없으면 `<span class="hk-breadcrumb-current">`를 렌더링합니다. 어느 형태에서든 화살표를 담은 `span.hk-breadcrumb-separator`가 레이블 **뒤에** 덧붙으므로, 세 항목의 경로는 화살표를 세 개 그리고 마지막 것이 현재 페이지를 뒤따릅니다. `item_key`의 기본값은 빈 문자열이고 마크업은 그것을 전혀 읽지 않습니다.

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## 링크 대신 누름, 그리고 `class`

`onclick`이 있고 `href`가 없는 항목은 호스트 자체의 라우터 사례입니다: span은 포커스 불가이고 role이 없지만 핸들러는 연결되어 있으며, 시트의 `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` 규칙이 마지막 항목의 텍스트를 현재 페이지처럼 읽히게 하고 포인터 이벤트를 거둬 갑니다 — 따라서 클릭 핸들러는 마지막보다 **앞의** 항목에 두어야 합니다.

컨테이너의 `class`는 팔레트 클래스 뒤에 덧붙고, 항목의 `class`는 그 항목 자체의 것 뒤에 덧붙습니다. 둘 다 경로 하나의 간격을 위한 탈출구입니다.

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## 독립 구분자

`BreadcrumbSeparator`는 `span.hk-breadcrumb-separator`를 렌더링하고 단일 `separator` 문자열을 받으며 기본값은 비어 있습니다. 비어 있으면 16px 화살표 SVG를 뜻하고, 비어 있지 않은 값은 대신 텍스트로 기록되므로 `separator: "›".to_string()`은 문자 구분자가 됩니다. 이것은 `BreadcrumbProps`의 `separator`가 **아님**을 유의하십시오 — 그것은 컨테이너에 선언되어 기본값이 `"/"`이고 어떤 코드 경로도 읽지 않으므로, 항목이나 페이지에 결코 닿지 않습니다.

항목이 이미 자기 화살표를 덧붙이므로, 항목들 사이에 둔 구분자는 구분선을 중복시킵니다. 독립 요소는 화살표를 억제한 항목과 함께 쓰거나, 직접 쓴 경로의 구분자로 쓰십시오.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Breadcrumb`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**속성** — `BreadcrumbItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**속성** — `BreadcrumbSeparator`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 컨테이너는 "Breadcrumb"라는 이름의 실제 `<nav>`이므로, 스크린 리더 사용자는 이동할 수 있는 `navigation` 랜드마크를 얻습니다. 한 페이지의 두 경로는 같은 이름의 랜드마크 두 개를 만들어 냅니다. 분리하거나 호스트 마크업에서 하나의 이름을 바꾸십시오.
- **목록이 없습니다**: 항목들은 링크와 span의 `div`이므로 단계 수와 "현재 페이지"가 알려지지 않습니다. `aria-current="page"`는 두 컴포넌트 모두 쓰지 않습니다 — 현재 항목은 `hk-breadcrumb-current` 클래스와 시트의 last-child 규칙만으로 표시됩니다.
- 화살표 구분자는 `aria-hidden`도 title도 없는 인라인 SVG이므로, 스크린 리더가 그 위에서 멈춰 아무것도 알리지 않을 수 있습니다. 마지막 항목 뒤에 붙는 화살표가 흔한 문제입니다. Vue 경로 [HkBreadcrumb](./breadcrumb.md)는 마지막 항목 뒤의 구분자를 생략합니다.
- `href` 없이 `onclick`으로 클릭 가능하게 만든 항목은 `<span>`입니다: 포커스 불가이고 role이 없어 동작이 포인터 전용입니다. 경로가 키보드로 조작되어야 한다면 호스트에 실제 링크(`href`)를 주십시오.
- 마지막 항목의 포인터 이벤트는 시트가 제거하며, 그것은 "여기가 당신의 위치"에는 맞는 형태이고 메뉴에는 틀린 자리입니다.

## 관련 컴포넌트

- [HkBreadcrumb](./breadcrumb.md) — 같은 이름의 Vue 경로로, 새 표면에서 선호되는 표기이며 이 컴포넌트의 미러가 아닙니다.
- [Sidebar (legacy)](./sidebar-legacy.md) — 경로가 하나의 길이 아니라 레일일 때의 Rust 섹션 트리입니다.
- [Stepper](./stepper.md) — 계층에서의 위치가 아니라 흐름 속 위치가 중요할 때의 번호 매긴 단계 표시줄입니다.
