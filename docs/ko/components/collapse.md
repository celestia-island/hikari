---
title: Collapse (legacy) 접기 (레거시)
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# Collapse (legacy) 접기 (레거시)

`Collapse`는 레거시 마이그레이션 표면입니다: 호스트 콘텐츠 덩어리를 클릭 가능한 헤더 뒤로 접는 Rust 전용 디스클로저입니다. 한 번의 호출이 `div.hk-collapse` → `div.hk-collapse-header`(텍스트 화살표와 헤더 슬롯) → `div.hk-collapse-content`를 렌더링하며, `max-height`와 `opacity`가 `0`과 `1000px` / `0`과 `1` 사이에서 애니메이션됩니다. `packages/vue/src`는 그 이름의 것을 아무것도 제공하지 않습니다.

- **콘텐츠가 두 번 나타납니다.** `children` 요소가 헤더와 본문 *양쪽*에 렌더링됩니다 — 소스가 그렇게 하는 것이며, 이 컴포넌트 위에 새 표면을 짓지 않아야 하는 주된 이유입니다. 사용하기 전에 아래 "같은 children, 두 번"을 읽어 보십시오.
- 새 표면은 [JsonTree](./json-tree.md) 자체의 접기(JSON 페이로드), [TreeNode](./tree-node.md)의 열림 행, 또는 호스트의 평범한 `v-if` / `if`로 접습니다. Vue 라이브러리는 호스트가 작성하는 `<Transition>`으로 접습니다.
- 한 패널 안의 접을 수 있는 그룹 묶음은 여기서 컴포넌트가 아니라 호스트 패턴입니다: 이것은 그룹 하나이며, 아코디언 조정도, 아이콘도, `aria-expanded`도 없습니다.

## 임포트

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse`는 평범한 함수 `Collapse(CollapseProps { … })`입니다. `children`을 제외한 모든 prop에 기본값이 있으므로 `rsx!` 안에서는 children이 유일하게 반드시 넘겨야 하는 것입니다: `expanded`의 기본값은 `false`, `duration`은 `200`(밀리초), `animated`는 `true`, `class`는 `""`, `on_expand`는 `None`입니다. `CollapseProps`는 프렐류드에 있고, (스타일시트 핸들인) `CollapseComponent`는 없으며 페이지가 그것을 필요로 하는 경우는 거의 없습니다.

## 헤더, 화살표, 열림 플래그

헤더는 클릭 가능해 보이게 만드는 하드 코딩된 인라인 스타일(`cursor: pointer`, 플렉스 행, 8px 간격)과, 내부 열림 신호를 뒤집은 뒤 **새** 값을 `on_expand: Option<EventHandler<bool>>`로 보고하는 `onclick`을 가진 `div`입니다. 화살표는 `span.hk-collapse-arrow` 안의 리터럴 텍스트 `"›"`로, 닫히면 인라인 `transform`으로 `0deg`, 열리면 `90deg` 회전하며 회전 시간은 `duration`에서 옵니다.

열림 플래그는 비공개입니다: `expanded`가 신호를 씨앗으로 깔고(`use_signal(() => props.expanded)`) 아무도 그것을 다시 읽지 않습니다. 따라서 호스트는 **초기** 상태를 설정할 수는 있지만, 외부에서 그룹을 닫을 수도, `on_expand` 외에 사용자가 무엇을 했는지 알 수도, 여러 그룹을 동기화할 수도 없습니다.

`animated: false`는 전환 문자열을 제거하지만 열림/닫힘 차이는 **제거하지 않습니다**: 높이와 불투명도는 여전히 바뀌며, 다만 즉시 바뀝니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

스냅샷은 정지 화면입니다: `expanded: true`는 열린 상태를 그리고 누름 핸들러는 실행되지 않습니다.

## 같은 children, 두 번

`props.children`은 헤더 슬롯(`span.hk-collapse-header-content`) **그리고** 본문(`div.hk-collapse-inner`)으로 복제됩니다. 단일 텍스트 자식이면 같은 문구가 헤더 제목으로 그리고 다시 본문으로 나타나 어쩌다 읽을 만하지만, 구조가 있는 콘텐츠라면 덩어리가 중복됩니다: 모든 컨트롤이 두 벌, 모든 헤딩이 두 벌, id도 두 벌입니다. 컴포넌트는 별도의 헤더 prop을 제공하지 않으므로, 호스트가 "여기에는 제목, 저기에는 본문"을 넘길 수 없습니다.

접힘과 함께 읽으면, 이는 헤더가 본문에 따라 커지고 작아진다는 뜻이기도 합니다 — 닫힌 그룹은 자기 콘텐츠를 제목으로 보여 줍니다. `Collapse`를 쓰는 페이지를 물려받는다면, 그것을 우회해서 때우려 하지 말고 호스트 수준의 헤더와 평범한 조건부 본문으로 대체할 예정이어야 합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

## 크기, 타이밍, 스타일시트

`max-height`는 애니메이션 채널이며, 열렸을 때 **`1000px`로 하드 코딩**되어 있습니다 — 그보다 높은 콘텐츠는 잘리고, 그보다 훨씬 짧은 콘텐츠는 전환 시간 대부분을 보이지 않게 보냅니다. 높이가 `1000px` 전체를 걸쳐 애니메이션되는 동안 눈에 보이는 일은 불투명도 램프가 하기 때문입니다. `duration`은 높이와 불투명도 전환, 화살표 회전을 함께 움직이고, 이징 prop은 없습니다(인라인 스타일은 `ease-in-out`입니다).

스타일시트가 둘 있는데 숫자가 다릅니다: 컴포넌트 자체의 `CollapseComponent::styles()`는 0.5rem 행 패딩과 `0.2s` 회전의 작은 화살표를 쓰고, 크레이트가 실제로 임포트하는( `styles/index.scss`를 통한 `styles/components/collapse.scss` ) 레지스트리 시트는 `8px 12px` 패딩, 호버 워시가 있는 16px 화살표, 같은 `0.2s`를 씁니다. 클래스 목록은 시트가 쓰는 것보다 많은 것을 말합니다: 컴포넌트는 닫힌 상태에 `hk-collapse-collapsed`, 열린 상태에 `hk-collapse-expanded`를 출력하지만, **어느 시트에도 collapsed 클래스에 대한 규칙이 없습니다** — 닫힌 모양은 공유 기반 규칙 `.hk-collapse-content { max-height: 0; opacity: 0 }`에서 전적으로 오기 때문에, 두 상태 클래스는 대칭이 아니고 열린 쪽만 무언가를 바꿉니다. `class`는 바깥 `hk-collapse`에만 덧붙으므로(빈 값일 때도 리터럴 공백과 함께 `hk-collapse <class>`로 렌더링됩니다), 호스트 스킨은 하위 선택자로 파고들어야 합니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Collapse`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## 접근성

- **헤더는 `div`입니다**, `<button>`도 `<summary>`도 아닙니다: 포커스 불가이고 role이 없으며, 키보드로는 전혀 조작할 수 없습니다. 그룹을 접는 유일한 방법은 포인터 누름입니다.
- 열림 상태를 알리는 것이 없습니다. `aria-expanded`도 `aria-controls`도 없고, 화살표는 레이블 없는 평범한 span 안의 텍스트 `›`이므로 페이지를 훑는 스크린 리더가 어느 그룹이 열려 있는지 알 수 없으며, 회전한 글리프는 엉뚱한 문장 부호로 읽힙니다.
- 닫혔을 때 콘텐츠는 접근성 트리에서 **숨겨지지 않습니다** — CSS로 `max-height: 0`과 `opacity: 0`만 주어지며, 둘 다 DOM에 남겨 두므로 읽기 순서에도 남습니다. 닫힌 그룹의 콘텐츠는 여전히 (위의 중복에 따라 두 번까지) 알려지며, 안의 포커스 가능한 컨트롤도 보이지 않는데도 Tab으로 여전히 닿습니다. 이것은 트레이드오프가 아니라 실제 결함입니다.
- children이 헤더에도 렌더링되므로, 닫힌 그룹은 본문 텍스트를 헤더 레이블로 알립니다.
- `duration: 0`이나 `animated: false`인 그룹도 여전히 포인터 전용 컨트롤입니다: 빠진 키보드 경로는 타이밍 문제가 아닙니다.

## 관련 컴포넌트

- [TreeNode](./tree-node.md) — 자체 화살표가 있는 레거시 노드로, 같은 디스클로저 개념을 행에 적용한 것입니다.
- [JsonTree](./json-tree.md) — 실제 `role="tree"` 루트를 가진, 지원되는 접기 뷰어입니다.
- [Tree](./tree.md) — 별도 디스클로저 컴포넌트 없이 열고 닫기를 스스로 소유하는 지원되는 트리입니다.
- [DragDropTree](./drag-drop-tree.md) — 이 그룹의 다른 레거시 트리 표면입니다.
