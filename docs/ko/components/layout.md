---
title: Layout 레이아웃
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout 레이아웃

`Layout`은 Rust 전용 애플리케이션 골격입니다. 고정 배경, 전체 폭 헤더, 어사이드와 스크롤되는 메인 영역을 담은 본문 행, 전체 폭 푸터로 이루어집니다. 배치하는 네 조각 — `Header`, `Aside`, `Content`, `Footer` — 은 자체 페이지가 없으며, 이 페이지가 그것들을 배열하는 프레임과 함께 문서화합니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Layout`은 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리 잡았고, `packages/vue/src`에는 `HkLayout`이 없으므로 Vue 쌍둥이도 공유 스타일시트 미러도 없습니다. 그 모양을 동결된 것으로, 집안 패턴이 아닌 것으로 다루십시오. 새 작업에서는 호스트 자체의 페이지 골격(페이지의 실제 영역을 감싼 CSS 그리드나 플렉스 셸)이 `Layout`을 대체합니다. 컴포넌트는 `100vh` 상자, 64px 헤더에도 불구한 `calc(100vh - 60px)` 본문, 모든 트리에 넣는 `Background` 레이어를 하드코딩하며, 이는 이미 자기 레이아웃을 소유한 페이지와 충돌합니다. 그리고 `Header` / `Aside` / `Footer`는 그런 셸 안에서 단독으로 여전히 쓸 수 있습니다.

- 페이지나 캔버스 위의 부유 막대는 [DockBar](./dock-bar.md)이고, 페이지 골격은 호스트 자체 마크업입니다.
- 프레임 다음의 콘텐츠는 평범한 섹션입니다. 제목이 있는 블록에는 `Section`, 갭에는 `Space`, 구분선에는 [Divider](./divider.md)를 씁니다.
- 반응형 열 시스템은 [Grid](./grid.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

각각 prop을 직접 받는 평범한 함수입니다. `Layout(LayoutProps { … })`, `Header(HeaderProps { … })`입니다. `Layout` / `Header` / `Content` / `Aside`는 인라인 매개변수 목록으로 선언되므로 그 `*Props` 구조체는 프렐류드가 재내보내지 않습니다. 호스트가 타입 이름을 붙여야 한다면 명시적으로 임포트하십시오. `Footer`만이 `FooterProps`를 선언하며, 그것은 프렐류드에 있습니다. `Grid` / `Row` / `Col`도 같은 분할을 따릅니다([Grid](./grid.md) 참고). `rsx!` 안에서는 필수 `children` 슬롯을 제외한 모든 prop을 생략할 수 있고, 그 슬롯은 다섯 컴포넌트 중 어디에도 기본값이 없습니다(생략하면 `` `children` is required but was not provided ``로 패닉합니다). 이 예제들에서 `children`은 `Layout`, `Header`, `Aside`에서 매크로가 허용하는 형태인 `children: Some(rsx! { … })`로 쓰이고, `Footer`와 `Content` 블록이 받는 맨 `children: rsx! { … }`로도 쓰입니다. `header`, `aside`, `right_content`는 `Some(rsx! { … })`로 쓴 `Option` 슬롯입니다.

## 프레임 (Layout, Header, Aside, Footer)

`Layout`에는 슬롯 prop 셋과 기본 슬롯 하나가 있습니다. `header`는 맨 위에 전체 폭으로 렌더링되고, `aside`는 사이드바가 되어 `hk-layout-has-sidebar` 클래스를 켜며(메인 영역 옆의 260px 고정 열), `footer`는 아래에 전체 폭으로 렌더링되고, children은 `<main class="hk-layout-content">`를 채웁니다. 프레임의 유일한 스크롤 영역입니다. `glassmorphism`과 `background_color`는 선언되어 있지만 시트가 둘 다 무시합니다. 루트가 `transparent`이고 `hk-layout-light`가 자체 배경을 덮어쓰므로, 프레임 뒤에 칠해지는 유일한 것은 컴포넌트가 항상 먼저 내보내는 `Background` 요소입니다.

프레임은 `height: 100vh`에 `overflow: hidden`이므로 어디에 마운트되든 뷰포트 전체를 차지합니다. 따라서 문서 예제 안에서는 상자에 갇히는 대신 무대를 채웁니다.

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header와 Aside

`Header`는 고정 상단 막대입니다. 64px 높이, `top: 0`에 `position: sticky`, `z-index: 100`, 그리고 `bordered: false`가 투명 변형으로 바꿀 때까지 아래 테두리가 있습니다. children은 선행 묶음이고, `right_content`는 반대쪽 가장자리에 고정된 후행 요소입니다. `show_menu_toggle`은 햄버거를 더하는데, 768px 이상에서는 `display: none`이고 좁은 뷰포트에서만 닿을 수 있게 됩니다. `on_menu_toggle`은 이를 위한 호스트 핸들러입니다.

`Aside`는 사이드바 열입니다. `width`는 `sm` / `md` / `lg` 중 하나이고(시트 자체 값으로 200 / 260 / 320px이며, `Layout`은 배열하는 열에 260px을 하드코딩합니다), `variant`는 `light` 또는 `dark`를 뜻하는 그 밖의 값이고, `header` / `footer`는 스크롤되는 콘텐츠 영역을 감싸는 선택 사항 요소 슬롯입니다. `rtl`은 이 인스턴스에 대해 테마의 레이아웃 방향을 덮어씁니다. 두 prop은 선언되어 있지만 무효입니다. `collapsible`과 `initial_open`은 로컬 `use_signal`을 씨앗으로 심을 뿐 시트의 어떤 규칙도 그것을 읽지 않으므로, 서랍이 패널 주위에서 실제로 닫히지 않습니다. 접기가 필요한 호스트는 자기 쪽에서 유지하십시오.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content와 Footer

`Content`는 메인 영역 래퍼입니다. `background_color`의 기본값은 `var(--hi-background, #f5f5f5)`이고, `padding`의 기본값은 문자열 `"p-6 lg:p-10"`인데, 컴포넌트가 이를 `style="padding: …"`에 그대로 쓰므로 그 기본값은 CSS 값으로서만 패딩 선언으로 동작하며, 의도된 안쪽 여백을 원하는 호스트는 실제 길이를 넘겨야 합니다. `scrollable`(기본값)은 `overflow-y-auto`를 더합니다.

`Footer`는 위 테두리가 있는 가운데 정렬 24px 패딩 띠이고, children이 유일한 콘텐츠입니다. `Header`와 `Aside`는 프레임의 본문 행 안에 있고, `Content`는 메인 영역이 프레임 자체의 `<main>`이 아닐 때 사용할 래퍼입니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Layout`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**속성** — `Aside`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**속성** — `Content`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**속성** — `Header`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**속성** — `Footer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 프레임은 실제 `header`, `main`, `footer` 요소를 렌더링하므로 보조 기술은 태그 이름에서 `banner`와 `contentinfo` 랜드마크를 얻습니다. 다만 프레임이 페이지의 최상위 레이아웃일 때만 그렇고, 다른 article/section 안에 중첩하면 그 랜드마크가 범위가 한정된 것으로 바뀝니다.
- `Aside`는 맨 `<aside>`를 렌더링하며, 이름이 붙을 때만 complementary 랜드마크가 됩니다. 그 header 슬롯에 실제 제목(`h2`)을 주어 랜드마크나 제목 점프로 그 열을 건너뛸 수 있게 하십시오.
- 스크롤 영역은 `<main class="hk-layout-content">`이며, 키보드 사용자는 포커스될 때만 포커스 가능한 스크롤 상자로 닿습니다. 영역 자체를 정지점으로 삼기보다 포커스된 콘텐츠를 그 안에 두십시오.
- `Header`가 렌더링할 수 있는 메뉴 토글은 하드코딩된 `aria-label="Toggle menu"`를 가지며 768px 이상에서는 CSS로 숨겨집니다. `on_menu_toggle`을 서랍에 연결해도 그 서랍이 존재하는 동안에만 버튼이 정직합니다.
- `Layout`은 모든 트리에 `Background` 요소를 칠하고 그것에 아무 텍스트도 주지 않습니다. 장식이며 이름을 지니지 않습니다.

## 관련 컴포넌트

- [DockBar](./dock-bar.md) — 프레임이 아니라 페이지나 캔버스 위에 사는 독을 위한 부유 막대입니다.
- [Grid](./grid.md) — 호스트가 자체 골격을 만들 때 쓸 수 있는 열 시스템입니다.
- `Section` — 제목이 있는 콘텐츠 블록으로, 갭에는 `Spacer`를 씁니다.
- `Container` — 페이지 콘텐츠를 위한 반응형 최대 폭 래퍼입니다.
- [Divider](./divider.md) — 직접 만든 골격의 영역 사이의 구분선입니다.
