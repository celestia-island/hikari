---
title: 페이지네이션
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination 페이지네이션

`HkPagination`은 페이지 번호 막대입니다. 이전/다음 화살표, 접힌 페이지 열(첫 페이지, 현재 페이지 주변의 창, 마지막 페이지, 접힌 구간마다의 줄임표), 그리고 선택적인 총계 표시와 페이지 크기 선택기로 이루어집니다. 페이지 수를 이미 아는 페이지 목록이 "더 불러오기" 꼬리를 빌리는 일을 없애고, 모든 목록 페이지가 같은 페이저 형태를 보이게 하기 위해 존재합니다.

- 이것은 **제어되는** 컴포넌트이며 아무것도 저장하지 않습니다. `page`가 들어오고 모든 요청은 `update:page`(와 `change` 이벤트)로 그대로 나갑니다 — 클램프 없음, 로컬 복사본 없음. 값을 소유하는 것은 호스트이며, 요청을 무시하는 호스트는 자기 페이지를 유지합니다.
- `pageCount`는 호스트 자신의 나눗셈이며 여기서 유도되지 않습니다. 창 크기와 총계를 아는 생산자가 페이지 수를 계산해 보냅니다. 막대는 전달받은 값을 렌더링합니다.
- 목록 길이가 실제로 알 수 없다면(피드, 계속 자라는 꼬리) [LoadMore](./load-more.md)를 쓰세요 — 페이저에는 권위 있는 페이지 수가 필요합니다.

## 가져오기

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `Pagination(PaginationProps { … })`입니다. `rsx!` 안에서는 요소 형태 `Pagination { … }`이며 `page` / `page_count`를 제외한 모든 prop은 생략할 수 있습니다. Vue의 `update:page` + `change` 쌍은 그쪽에서는 하나의 `on_page_change`이고, `size` 문자열은 `PaginationSize` 열거형 — `Small`, `Medium`(기본), `Large`입니다.

## 접힌 페이지 열

열은 1 페이지, 현재 페이지 주변 `siblings` 너비의 창, `pageCount` 페이지, 그리고 미포함 구간이 접힌 각 지점의 `…` 표시를 보여줍니다. 앵커는 항상 양 끝을 담당합니다. 창 안의 페이지가 끝 그 자체라면 그것이 앵커이며, 같은 칸은 두 번 렌더링되지 않습니다. `siblings` 기본값은 `1`로, 긴 열에서도 다섯 칸과 두 화살표 — 한눈에 셀 수 있는 형태를 유지합니다. 퇴화한 `pageCount`(`<= 1`)는 첫 페이지 칸 하나만 렌더링하고 줄임표가 없습니다.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## 총계 표시와 페이지 크기

`showTotal`은 지역화된 "시작–끝 / 총계" 행을 렌더링하며 `total`과 `pageSize` 둘 다 필요합니다. 하나라도 없으면 추측 분모를 인쇄하는 대신 행 자체를 생략합니다. `showSizer`는 페이지 크기 `<select>`를 렌더링하며, 선택지는 기본 목록(`10 / 20 / 50 / 100`)에 호스트 고유의 크기를 순서대로 더한 것입니다. 선택은 `update:pageSize` + `sizeChange`를 발생시키고, `pageCount`를 다시 계산하는 것은 **호스트**입니다(막대는 나눗셈도 클램프도 다시 하지 않습니다).

## 페이지에 연결하기

막대는 의도를 보고하고 페이지가 데이터를 소유합니다. `page`를 ref(또는 surface 데이터 모델)에 두고, `change`에서 다시 질의하고, 반환된 창을 렌더링하세요. `disabled`는 막대의 모든 컨트롤 — 화살표, 칸, 선택기 — 을 거부하여, 이동해서는 안 되는 스냅샷에 쓰입니다.

## 접근성

- 막대는 `aria-label`("페이지네이션")을 가진 `<nav>` 랜드마크로, 스크린 리더가 이름을 말해 주고 긴 문서의 여러 페이지 막대 사이를 이동할 수 있습니다.
- 현재 칸은 `aria-current="page"`를 담습니다. 상태는 래퍼가 아니라 버튼 자신이 알립니다.
- 화살표는 지역화된 `aria-label`("이전 페이지"/"다음 페이지")를 가진 진짜 버튼이며 양 끝에서 `disabled`를 렌더링합니다. 비활성 화살표는 고장으로 알려지는 대신 탭 순서에서 제외됩니다.
- `…` 표시는 `aria-hidden` span입니다. 접힌 페이지는 도달 가능한 컨트롤이 아니고 줄임표는 버튼이 아닙니다 — 알리면 존재하지 않는 조작을 암시하게 됩니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**속성** — `Pagination`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## 관련 컴포넌트
