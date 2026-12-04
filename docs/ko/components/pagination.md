---
title: Pagination 페이지네이션
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination 페이지네이션

`Pagination`은 레거시 마이그레이션 표면입니다. Rust 크레이트의 페이지 바로, 이전 화살표, 페이지 번호(일곱 페이지까지는 평범한 나열, 그 너머는 말줄임표 버튼이 있는 윈도), 다음 화살표, 그리고 선택적으로 "x–y of n" 표시와 페이지 크기 선택기를 갖습니다. 이 컴포넌트는 행을 렌더링하지도 아무것도 가져오지도 않습니다. 호스트가 항목 수를 말하고, 바는 어느 페이지가 요청되었는지 보고합니다.

`PaginationButton`은 바를 이루는 한 페이지 버튼이고 자체 페이지가 없으므로, 이 페이지는 그것을 배치하는 바와 함께 문서화합니다. 화살표, 숫자, 말줄임표 중 하나를 렌더링하고 결과를 글로우로 감싸 바에 누름 강조를 줍니다. 그리고 이것은 어떤 철자로도 **`rsx!`에서 도달할 수 없는** 이 계열의 유일한 구성원입니다(아래 "PaginationButton" 참고).

새 코드는 `HkCardList`로 페이지를 넘겨야 합니다. 손으로 그린 테이블이나 리스트 옆에 바를 마운트하는 대신, 행, 전체 개수, 빈 상태, 자체 페이저까지 리스트 표면 전체를 그쪽이 소유합니다.

- 행과 페이저를 따로 유지하는 Rust 페이지를 마이그레이션하는 동안에는 `Pagination`을 쓰고, 새 리스트에서는 `HkCardList`를 쓰십시오.
- 이 컴포넌트를 넘어서면 바 자신의 페이지는 평문입니다. 각 페이지가 *담는* 것은 호스트의 일입니다.
- 페이지가 아니라 스크롤 위치 표시는 `ScrollProgressDock`이고, "더 보기" 꼬리는 [LoadMore](./load-more.md)입니다.

## 임포트

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination`은 평범한 함수 `Pagination(PaginationProps { … })`입니다. `rsx!` 안에서 `current`의 기본값은 `1`, `page_size`는 `10`, `show_size_changer`와 `show_total`은 `false`, `page_size_options`는 `[10, 20, 50, 100]`, `class`는 `""`, 두 핸들러는 `None`, `instance_id`는 `None`입니다. 선언된 기본값이 없는 유일한 필드는 `total`입니다(매크로가 채움). `PaginationProps`와 `PaginationButtonProps`는 모두 prelude에 있지만 `PaginationButtonContent`는 없으므로, 그 열거형을 이름으로 쓰려는 호스트는 `hikari_components`에서 가져와야 합니다.

## 페이지와 윈도

페이지 수는 `total`과 `page_size`에서 도출합니다. `(total - 1) / page_size + 1`이고, 항목이 `0`개면 한 페이지로 셉니다. 일곱 페이지까지는 각 숫자를 `button.hk-pagination-item`으로 찍고 현재 페이지는 `hk-pagination-active`도 지닙니다. 일곱을 넘으면 `1`, 윈도가 오른쪽으로 이동했을 때 점프 말줄임표, 현재 페이지와 양옆 이웃, 오른쪽에 페이지가 남았을 때 두 번째 말줄임표, 마지막 숫자를 찍습니다.

`current`는 바를 초기화하고, 그 뒤로 바는 자체 페이지 시그널을 유지합니다. 이전 화살표는 1페이지에서 `disabled`이고, 다음 화살표는 마지막 페이지에서 `disabled`이며, 둘 다 같은 버튼 껍데기 안의 `Arrow` 글리프입니다. 모든 버튼(화살표 포함)은 `Glow`로 감싸이므로 기본 스포트라이트가 누름을 따라갑니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## 전체 개수, 페이지 크기, 말줄임표

`show_total`은 현재 윈도를 텍스트로 담은 `div.hk-pagination-total`을 앞에 붙이고, `show_size_changer`는 옵션이 `page_size_options`에서 오는 `select.hk-pagination-size-select`를 담은 `div.hk-pagination-size-selector`를 앞에 붙입니다. 크기를 바꾸면 페이지 수를 다시 계산하고 현재 페이지가 넘치면 클램프한 뒤 `on_size_change`로 보고합니다.

**미러는 그중 둘을 리터럴 텍스트로 찍습니다.** `div.hk-pagination-total`은 문자열 `{_start}-{_end} of {total_items}`를 렌더링하고, 각 크기 옵션은 `{size} / page`를 렌더링합니다. 혼합 문자열이 보간되지 않고 그대로 전달되므로, 읽는 사람에게 중괄호가 보입니다. 점프 팝오버의 `Page 1 to {total_pages}` 줄도 마찬가지이며, 게다가 열린 말줄임표 분기 안에만 존재하므로 스냅숏에는 결코 나타나지 않습니다.

말줄임표 버튼은 죽은 텍스트가 아닙니다. 숫자 필드, 화살표 버튼, "Page 1 to n" 줄을 가진 작은 팝오버를 열고 확인 시 이동합니다. 두 말줄임표 앵커는 인스턴스마다 점프 상태 하나를 공유하며, `instance_id`가 존재하는 이유가 그것입니다. 같은 (기본) id를 가진 두 바는 같은 DOM id 둘을 쓰고 같은 레이어를 엽니다. 각 바에 자체 id를 주십시오.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## 누름이 보고하는 것

`on_change`는 누름이 요청한 페이지(화살표, 숫자, 점프)와 함께 발생하는 `EventHandler<u32>`이고, `on_size_change`는 새 페이지 크기와 함께 발생하는 `EventHandler<u32>`입니다. 바가 먼저 자체 시그널을 진행시키므로 콜백을 무시하는 호스트도 지역 페이지가 움직이는 것을 봅니다. 데이터가 도착했을 때만 `current`를 되먹이십시오. 스냅숏은 선언적이므로, 샘플의 표시는 `current`만에서 나옵니다.

## PaginationButton(페이지네이션 버튼)

`PaginationButton`은 바의 컨트롤들이 공유하는 버튼 껍데기입니다. 고정 28px 인라인 상자를 가진 `div.hk-pagination-item`(`active`이면 `hk-pagination-active`도)으로, `PaginationButtonContent`에서 온 `Arrow`, `Text`, 또는 리터럴 "..." 중 하나를 담고, `disabled`가 아니면 `Glow`로 감쌉니다. `glow_blur` / `glow_color` / `glow_intensity`가 그 글로우를 조정합니다.

여기에 마크업 예제가 없는 이유는 **`rsx!` 블록이 그것을 아예 만들 수 없기** 때문입니다. 매크로가 내보내는 필드별 형태는 props 구조체에 `Default`가 필요한데, `PaginationButtonProps`는 `Clone, PartialEq, Props`만 파생하므로 `PaginationButton { … }`는 실패합니다. 이 저장소의 문서 워크스페이스에서 `cargo build`로 시험한 세 가지 철자와 각각의 보고는 다음과 같습니다.

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

직접 호출은 `rsx!` 밖에서 동작합니다. `PaginationButton(PaginationButtonProps { … })`는 요소를 반환하지만, 펜스는 `rsx!` 루트로 끝나야 하므로 문서 예제가 보여 줄 수 없습니다. 그 호출에서 손으로 코드를 마이그레이션할 때 알아 둘 만한 점이 두 가지 있습니다. `onclick`은 (이 계열의 다른 모든 핸들러와 달리 `Option<…>`가 아닌) 맨 `EventHandler<MouseEvent>`이므로 `onclick: event_handler(|_event: MouseEvent| ())`처럼 씁니다. 그리고 바 자체는 이 컴포넌트를 쓰지 **않습니다**. `Pagination`은 자체 `button.hk-pagination-item` 요소를 만들며, 그래서 바의 컨트롤은 실제 버튼이고 이 컴포넌트의 상자는 `div`입니다.

<!-- api:start -->
## API

### Rust

**속성** — `Pagination`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**속성** — `PaginationButton`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## 접근성

- 바의 페이지 컨트롤은 실제 `<button>` 요소이므로 탭 순서에 있고 Enter / Space로 활성화합니다. 비활성 화살표는 진짜로 비활성화되어 탭 순서에서 빠지고 사용할 수 없음을 스크린 리더에 알립니다. (독립된 `PaginationButton`은 호스트가 정말 쓴다면 대신 클릭 핸들러를 가진 `div`를 내보냅니다. 역할도, 탭 정지점도 없습니다.)
- 현재 페이지를 그렇게 표시하는 것은 보조 기술에 아무것도 없습니다. `hk-pagination-active`는 클래스이고 `aria-current="page"`(나 `aria-pressed`)를 쓰지 않으므로, 선택된 페이지는 다른 모든 숫자처럼 알려집니다.
- 바에는 랜드마크도, 리스트도, 그룹 역할도 없고, 화살표에는 접근 가능한 이름이 없습니다. 버튼의 콘텐츠는 `aria-label`도 `title`도 없는 SVG 글리프뿐이므로, 스크린 리더는 이전과 다음에서 이름 없는 버튼에 도달합니다.
- 말줄임표 버튼은 점 아이콘을 담은 `<button>` 요소로 마찬가지로 이름이 없습니다. 그것이 여는 팝오버의 내용(숫자 필드, 제출 화살표, 범위 줄)은 버튼 이름 밖에 있습니다.
- 크기 선택기는 옵션이 "`<n>` / page"로 쓰인 네이티브 `<select>`입니다. 연결된 `<label>`이 없으므로, 그 컨트롤은 옵션 텍스트 말고는 용도를 알리지 않은 채로 알려집니다.
- 전체 개수 표시는 레이블이 없는 평문이므로, "51-100 of 250"은 전체 대비 범위가 아니라 숫자 나열로 읽힙니다.

## 관련 컴포넌트

- `HkCardList` — 행, 전체 개수, 빈 상태, 자체 페이저를 소유하는 Vue 리스트로, 느슨한 행 옆에 마운트한 바의 대체물입니다.
- [LoadMore](./load-more.md) 및 [InfiniteTail](./infinite-tail.md) — 페이지를 넘기는 대신 리스트를 제자리에서 키우기입니다.
- [Cell](./cell.md) 및 [Table](./table.md) — 페이저가 구동하는 행들과, 그것들이 쓰여진 Rust 테이블입니다.
- `ScrollProgressDock` — 어느 페이지에 있는지가 아니라 긴 리스트 어디쯤에 있는지입니다.
