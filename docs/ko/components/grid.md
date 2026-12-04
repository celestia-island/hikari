---
title: Grid 그리드
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid 그리드

`Grid`는 Rust 전용 열 시스템입니다. `columns`개의 동일 트랙으로 이루어진 CSS 그리드이고, 자식은 각각 span(그리고 선택적으로 offset)을 차지하는 `Col`입니다. `Row`는 같은 패밀리의 플렉스 대응물로, 갭, 정렬, 배치를 가진 줄바꿈 플렉스 행이며, `Col`은 그리드 없이는 의미가 없으므로 둘을 여기서 함께 문서화합니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. 이 패밀리는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에 자리 잡았고, `packages/vue/src`에는 `HkGrid` / `HkRow` / `HkCol`이 없으므로 Vue 쌍둥이도 공유 스타일시트 미러도 없습니다. 새 작업에서는 호스트 자체 마크업의 순수 CSS Grid나 플렉스박스가 이를 대체합니다. 컴포넌트의 실제 표면은 인라인 `grid-template-columns` 하나와 열마다의 인라인 `grid-column`뿐이고, CSS로 직접 할 수 있는 일입니다. 열이 아니라 반응형 최대 폭 래퍼가 필요하다면 `Container`를 쓰십시오.

- 페이지 전체 골격은 호스트의 관심사이고, 레거시 프레임은 [Layout](./layout.md)입니다.
- 수직 리듬과 블록 사이의 갭은 `Space`이고, 블록 사이의 구분선은 [Divider](./divider.md)입니다.
- 마침 그리드를 담고 있는 제목이 있는 콘텐츠 블록은 `Section`입니다.

## 임포트

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

각각 평범한 함수입니다. `Grid(GridProps { … })`, `Col(ColProps { … })`, `Row(RowProps { … })`입니다. 셋 다 `children`이 필수 필드이고, 세 props 구조체 중 프렐류드가 재내보내는 것은 하나도 없습니다. 이름을 붙여야 하는 호스트는 `hikari_components` 자체에서 가져옵니다. `rsx!` 안에서는 필수 슬롯 필드를 제외한 모든 prop을 생략할 수 있으며, 이 패밀리에서는 그 필드를 이름으로 써야 하므로(아래 참고) 모든 예제가 이를 명시적으로 넘깁니다.

## Grid와 Col

`Grid`는 `grid-template-columns: repeat({columns}, minmax(0, 1fr))`을 인라인으로 쓰며, `columns`의 기본값은 12입니다. `gap`은 닫힌 집합에서 단계를 고릅니다. `sm`(0.5rem), `md`(1rem, 기본값), `lg`(1.5rem)이고, 그 밖의 값은 `md`로 대체됩니다. `minmax(0, 1fr)`이 트랙을 콘텐츠 폭 아래로 줄일 수 있게 하므로, 긴 콘텐츠가 트랙을 터뜨릴 수 없습니다.

`Col`은 `span`으로부터 `grid-column: span N`을 인라인으로 쓰고, `offset`이 설정되면 `grid-column: {offset + 1} / span N`을 씁니다. offset은 건너뛸 트랙 수이고, 시트의 `.hk-col`은 `min-width: 0`만 더합니다. `span`은 생략하면 12가 기본값이므로, 맨 `Col`은 행 전체를 차지합니다.

## children 슬롯의 이름 붙이기

이 패밀리에서 children은 문자 그대로 `children`이라는 필드로 들어오며, 세 컴포넌트 모두 `children: Some(rsx! { … })`로 씁니다. `Grid`, `Col`, `Row`에서 모양이 같습니다. 맨 `Grid { Col { … } }`는 컴파일되지 않습니다. 매크로가 블록의 노드를 평범한 노드로 슬롯에 넘기는데 슬롯은 `Option<VNode>`를 기대하기 때문입니다(`E0308: expected Option<VNode>, found VNode`). 필드를 완전히 생략하면 렌더링 시 `` `children` is required but was not provided ``로 패닉합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## offset과 Row

`offset`은 열이 시작되기 전 트랙을 건너뛰며, 빈 채움 열 없이 열을 끝쪽으로 미는 방법입니다. 열두 트랙 그리드에서 `span: 4, offset: 4`는 5번째 트랙에서 시작해 넷을 차지합니다.

`Row`는 플렉스 형제입니다. `gap`은 같은 `sm` / `md` / `lg` 단계를 읽고(기본값 `md`), `wrap`의 기본값은 `true`이며, `justify`는 `start`(기본값), `center`, `end`, `between`, `around`를, `align`은 `start`, `end`, `stretch`, `center`(기본값)를 받습니다. `rtl`은 이 인스턴스에 대해 테마의 레이아웃 방향을 덮어써 행을 `row-reverse`로 뒤집습니다. 컴포넌트가 쓰는 인라인 스타일이 먼저 오고 `style` prop이 마지막에 덧붙으므로, 호스트는 마음에 들지 않는 선언을 덮어쓸 수 있습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## 반응형 span

`span_md`와 `span_lg`는 `md:col-span-*` / `lg:col-span-*` 유틸리티 클래스를 채우고, 브레이크포인트는 시트 자체의 것입니다. `md`는 768px부터, `lg`는 1024px부터입니다. `span_sm`은 선언되어 있지만 스타일시트 대응물이 없습니다. `sm:col-span-*` 규칙이 없고 아무것도 이를 읽지 않으므로, 빼도 화면에서 아무것도 바뀌지 않습니다. 기본 클래스 뒤에는 브레이크포인트가 **없습니다**. `.col-responsive`는 `grid-column: span 12`이고 컴포넌트도 `grid-column: span N`을 인라인으로 쓰므로, 768px 미만 뷰포트에서도 열은 열두 개가 아니라 기본 span을 그대로 차지합니다. 진정한 모바일 우선 스택이 필요한 호스트는 인라인 선언을 직접 설정하거나 자체 클래스를 사용하십시오.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Grid`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**속성** — `Row`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**속성** — `Col`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- `Grid`, `Col`, `Row`는 역할도, 랜드마크도, 이름도 없는 평범한 `div`를 렌더링합니다. 읽기 순서와 탭 순서는 호스트가 쓴 DOM 순서이며, `offset`이나 뒤집힌 `Row`를 통한 시각적 재배치는 이를 바꾸지 않습니다. 키보드와 스크린 리더 사용자를 위해 DOM 순서를 의미 있게 유지하십시오.
- 줄바꿈(`Row.wrap`, 기본값)은 좁은 뷰포트에서 항목을 시각적으로 재배치할 수 있습니다. 재배치를 알려 주는 것은 없으므로, 레이블과 그 컨트롤이 줄바꿈으로 갈라지지 않게 하십시오.
- 포커스 관리나 키보드 처리는 여기에 없습니다. 포커스 정지점은 콘텐츠에서 나옵니다.
- `Grid`는 트랙 목록을 인라인으로 쓰므로, 호스트 스타일시트는 그 인라인 선언을 덮어쓰지 않고는 브레이크포인트를 더할 수 없습니다.

## 관련 컴포넌트

- [Layout](./layout.md) — 본문 행이 어사이드와 메인 영역을 담는 레거시 페이지 프레임입니다.
- `Container` — 페이지 콘텐츠를 위한 반응형 최대 폭 래퍼입니다.
- `Space` — 그리드 행 사이 수직 리듬을 위한 스택/갭 프리미티브입니다.
- [Divider](./divider.md) — 영역에 갭이 아니라 보이는 경계가 필요할 때의 구분선입니다.
