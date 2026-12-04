---
title: DragLayer (legacy) 드래그 레이어 (레거시)
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer (legacy) 드래그 레이어 (레거시)

`DragLayer`는 Rust 크레이트의 더 오래된 드래그 시각화입니다: `is_dragging`이 true인 동안 `(x, y)` 위치에 **플로팅 미리보기 카드**를, 그리고 선택적으로 가운데 정렬된 "Drop here" 영역을 렌더링하는 고정 전체 뷰포트 오버레이입니다. `DragItem`이 미리보기를 채우는 형태입니다. 이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다 — 기존 Rust 페이지가 계속 빌드되도록 유지하며, 새 표면은 [DraggableList](./draggable-list.md) 또는 [DraggableGrid](./draggable-grid.md)를 사용해야 합니다. 그 드래그 상태와 마커 계약이 현재의 한 쌍입니다.

- **Vue 대응물도, 미러도 없습니다.** `HkDragLayer`는 없습니다: 이것은 미러 이전 크레이트에서 남은 Rust 전용 컴포넌트이며, Vue 배럴의 어느 것과도 이름을 공유하지 않습니다.
- **제스처를 소유하지 않습니다** — 누름도, 히트 테스트도, 드롭도 아닙니다. 호스트가 `position`과 `is_dragging`을 직접 계산해 넘기고, 레이어가 그것을 그립니다.
- 현재의 한 쌍은 소스 표면 *안에* 자체 드래그 피드백(흐려진 행, 삽입 가장자리, 유령 행)을 그립니다. 페이지가 아직 자유 부동 미리보기 카드에 의존하지 않는 한 그것들을 쓰십시오.

## 임포트

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer`는 평범한 함수 `DragLayer(DragLayerProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있습니다: `drag_item`은 `None`, `position`은 `(0, 0)`, 두 불리언은 `false`, `class`는 빈 문자열입니다.

## 미리보기 카드와 위치

`is_dragging`이 true가 아니면 오버레이는 아무것도 렌더링하지 않습니다 — 컴포넌트 전체가 조건문이라 페이지는 무조건 마운트해도 드래그가 실행되지 않는 동안 아무 비용을 치르지 않습니다. 플래그가 켜지면 `drag_item`(id, `label`, `item_type`)이 하나의 카드가 됩니다: 첫 줄에 레이블, 그 아래에 타입이 오며 둘 다 평범한 텍스트입니다. 카드는 `position` 쌍으로 배치되어 노드에 `left: {x}px; top: {y}px`로 기록됩니다 — 호스트가 터치/포인터 좌표를 변환하며, 이 컴포넌트는 포인터를 결코 읽지 않습니다.

`class`는 페이지 자체의 문자열에서 루트의 클래스 목록에, 팔레트의 드래그 레이어 클래스와 나란히 덧붙습니다 — 이 컴포넌트를 아직 쓰는 페이지들이 의존하는 유일한 호스트 훅입니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

레거시 미리보기의 정지 프레임입니다: (24, 24)의 카드입니다. 오버레이 자체가 뷰포트에 고정되어 모든 것 위에 그려지므로, 페이지 전용 미리보기에서도 자연히 예제 표면 위에 나타납니다.

## 드롭 영역 오버레이

`show_drop_zones`는 같은 오버레이 안에 두 번째 블록을 더합니다: 하나의 점선 "Drop here" 박스를 담은 전체 인셋 영역 컨테이너로, 자체 인라인 스타일로 가운데 정렬되고 기본 색의 점선 테두리와 옅은 틴트를 지닙니다. 이것은 **존재 힌트이지 드롭 대상이 아닙니다** — 오버레이 루트가 `pointer-events: none`이므로, 시트 자체의 `:hover` 규칙이 무엇을 말하든 박스는 포인터에 무력하며, 실제 드롭 대상이 필요한 호스트는 직접 구현하고 연결합니다. 카드처럼 `is_dragging`이 켜져 있을 때만 렌더링됩니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## 이것에서 벗어나기

현재의 한 쌍은 이 컴포넌트의 절반을 역순으로 대체합니다: **드래그 피드백**은 이제 소스 표면이 직접 렌더링하고(행이나 셀의 `data-dragging`, `data-placeholder` / `data-placeholder-row` 가장자리, 그리드의 유령 행, 호스트가 마운트한 유령 클래스), **위치**는 더는 prop이 아니라 호스트가 소유하는 측정입니다(`draggable_list_placeholder_for`, `draggable_grid_row_for` / `draggable_grid_col_for`는 픽셀이 아니라 중간점을 받습니다).

새로운 한 쌍이 마이그레이션하는 페이지에 주지 않는 것은 리스트에서 떨어진 자유 부동 미리보기입니다. 페이지가 정말로 그것을 필요로 한다면, 미러된 유령 클래스(`hk-draggable-list-ghost` 또는 `hk-draggable-grid-ghost`)를 옵트인한 호스트 오버레이가 Vue 런타임과 같은 시트 규칙으로 그려집니다 — 그것이 지원되는 형태이며, `DragLayer`는 마이그레이션이 진행 중인 동안에만 유지하십시오.

<!-- api:start -->
## API

### Rust

**속성** — `DragLayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 오버레이는 중요한 의미에서 보조 기술에 보이지 않습니다: role도, 라이브 영역도, 포커스도 없는 평범한 `div`와 텍스트의 고정 레이어입니다. 스크린 리더 사용자는 그것에서 아무것도 배우지 못합니다 — 드래그가 시작될 때도, 끝날 때도 알려지지 않습니다.
- "Drop here" 박스는 `pointer-events: none` 레이어 안의 장식 텍스트입니다. 버튼도, 포커스 가능하지도, 가르칠 수 있는 것도 아니므로, 유효한 대상을 전달하는 데 의존하지 마십시오.
- 카드의 레이블과 타입 텍스트는 사용자가 레이어 안으로 탐색하면 DOM 순서로 읽히지만, 보통은 그렇게 되지 않습니다 — 레이어는 포커스 불가입니다.
- 제스처를 호스트가 소유하므로 접근 경로도 호스트가 소유합니다: 드래그 시작과 드롭 결과를 자체 라이브 영역에서 알리고, 순서가 중요하면 키보드 대안(이동 버튼, 재정렬 메뉴)을 제공하십시오.
- 현재의 한 쌍([DraggableList](./draggable-list.md), [DraggableGrid](./draggable-grid.md))은 같은 한계를 지닙니다 — 그립은 장식이고 재정렬은 포인터 전용입니다 — 따라서 마이그레이션은 표면을 좁히지만 키보드 경로를 그 자체로 해결해 주지는 않습니다.

## 관련 컴포넌트

- [DraggableList](./draggable-list.md) — 표면 내부 드래그 피드백을 갖춘, 현재의 재정렬 가능 리스트입니다.
- [DraggableGrid](./draggable-grid.md) — 추가 슬롯과 유령 행이 있는, 현재의 재정렬 가능 그리드입니다.
- 현재의 한 쌍에는 플로팅 미리보기가 전혀 없습니다: 둘 다 제자리에서 피드백을 그리고, 호스트가 마운트한 유령이 이 레이어의 카드에 가장 가까운 대체물입니다.
