---
title: 접기
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse`(Vue)와 `Collapse`(Rust)는 두 반쪽을 가진 하나의 컴포넌트입니다: 호스트 콘텐츠 덩어리를 클릭 가능한 헤더 뒤로 접는 디스클로저입니다. 한 번의 호출이 `div.hk-collapse` → `div.hk-collapse-header`(텍스트 화살표와 콘텐츠) → `div.hk-collapse-content`를 렌더링하며, 그 `max-height`와 `opacity`가 `0` / `1000px`와 `0` / `1` 사이에서 애니메이션됩니다. 양쪽 모두 같은 자식 콘텐츠를 둘러싼 같은 다섯 필드 표면(`expanded`, `duration`, `animated`, `class`, `onExpand` / `on_expand`)을 받고, 둘 다 그것으로 같은 두 가지 의외의 일을 합니다 — children이 두 번 렌더링되고, 열림 플래그가 비공개입니다. 이것은 레거시 패리티 미러입니다: Rust 페이지와 Vue 페이지가 같은 접힘을 그릴 수 있도록 존재하는 것이지, 새 표면이 이것을 골라야 해서 있는 것이 아닙니다.

- 새 표면이 찾아야 할 디스클로저는 [HkExpansionPanel](./expansion-panel.md)입니다: `aria-expanded`를 지닌 실제 버튼 헤더, 제어되거나 씨앗을 심는 열림 상태, 그리고 결코 잘리지 않는 `grid-template-rows` 애니메이션입니다.
- JSON 페이로드를 접는 것은 [HkJsonTree](./json-tree.md)로, 접힌 덩어리 하나를 넘기는 대신 행마다 자체 펼침/접힘을 소유합니다.
- 행이 개별적으로 열리는 트리는 [TreeNode](./tree-node.md)입니다 — 같은 시기의 행 수준 디스클로저로, 자체 화살표를 지닙니다.


## 가져오기

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## 헤더, 화살표, 열림 플래그

Vue에서 헤더는 클릭 가능해 보이게 만드는 인라인 스타일(`cursor: pointer`, 플렉스 행, 8px 간격)을 지닌 `div`이며, 누르면 내부 열림 신호를 뒤집은 뒤 **새** 값을 `onExpand`로 보고합니다. Rust에서 접기는 **네이티브**입니다: 컴포넌트는 `<details class="hk-collapse" open?>`를 렌더링하고 헤더는 `<summary class="hk-collapse-header">`에 놓입니다(W289, JSON 트리와 같은 결정). 따라서 정적 `render_to_html()` 출력을 임베드하는 모든 호스트(문서 페이지 포함)는 런타임 없이 키보드까지 포함해 접을 수 있습니다. `summary` 자체의 `onclick`은 네이티브 토글과 나란히 가며 그것을 결코 막지 않습니다: 런타임 호스트는 여전히 `on_expand(!expanded)`를 받아 제어된 프레임을 다시 렌더링하고, 정적 임베드는 핸들러를 버리고 브라우저가 접게 합니다. 화살표는 `span.hk-collapse-arrow` 안의 리터럴 텍스트 `"›"`로, 닫혀 있을 때 `0deg`, 열려 있을 때 `90deg` 회전합니다(Vue: `duration`에 따른 인라인 transform, Rust: 시트의 `details[open]` 규칙).

열림 플래그는 Vue에서는 비공개이고(`ref(props.expanded)`, 한 번 씨앗으로 심기만 하고 다시 읽지 않음) Rust에서는 네이티브입니다(`expanded`가 `open` 속성을 씨앗으로 심고, 사용자의 누름으로 브라우저가 그것을 뒤집습니다. 그 뒤로는 아무도 prop을 다시 읽지 않습니다). 따라서 호스트는 초기 상태를 설정할 수는 있지만, 외부에서 그룹을 닫을 수도, 콜백 외에 사용자가 무엇을 했는지 알 수도, 여러 그룹을 동기화할 수도 없습니다. 아코디언을 원하는 부모는 상태를 직접 소유하고 이 컴포넌트를 쓰지 않습니다.

`animated: false`는 전환 문자열을 제거하지만 열림/닫힘 차이는 **제거하지 않습니다**: 높이와 불투명도는 여전히 바뀌며, 다만 즉시 바뀝니다.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

두 그룹 모두 정지 프레임입니다: `expanded: true`가 열린 상태를 씨앗으로 심고, 스냅숏에서는 누름이 실행되지 않습니다. Rust 스냅샷은 네이티브 `<details>`이므로, 독자가 summary를 누르면 브라우저 안에서 *실제로* 접힙니다. 이는 **양방향**이며 어느 초기 상태에서든 성립합니다: 열린 그룹은 닫히고, 기본으로 닫힌 그룹은 열려 내용이 보입니다(닫힌 모습은 얼어 붙은 인라인 style이 아니라 sheet에 있으므로 브라우저 자체의 toggle로 충분합니다). 독자가 건드리기 전까지 프레임은 프레임으로 남습니다.

## children, 두 번

`children` — Vue에서는 기본 슬롯 — 은 헤더 슬롯(`span.hk-collapse-header-content`) **그리고** 본문(`div.hk-collapse-inner`)에 렌더링됩니다. 단일 텍스트 자식이면 같은 문구가 헤더 제목으로 그리고 다시 본문으로 나타나 어쩌다 읽을 만하지만, 구조가 있는 콘텐츠라면 덩어리가 중복됩니다 — 모든 컨트롤이 두 벌, 모든 헤딩이 두 벌, id도 두 벌 — 그리고 헤더가 본문에 따라 커지고 작아지므로, 닫힌 그룹은 자기 본문 텍스트를 제목으로 광고합니다.

어느 쪽에도 별도의 헤더 prop이 없으므로, 호스트가 "여기에는 제목, 저기에는 본문"을 넘길 수 없습니다. 미러는 그 형태를 의도적으로 유지합니다: 그것을 바꾸면 `HkCollapse`가 `Collapse`와 다른 컴포넌트가 되고, 이 표면의 요점은 패리티이기 때문입니다.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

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

카드는 중복을 뚜렷이 보여 줍니다: 두 행짜리 블록이 헤더로 한 번, 본문으로 한 번 나타납니다.

## 타이밍, 클램프, 두 시트

`max-height`가 애니메이션 채널이며, 열렸을 때 양쪽 모두 `1000px`로 하드 코딩되어 있습니다. 그보다 높은 콘텐츠는 잘리고, 그보다 훨씬 짧은 콘텐츠는 전환 시간 대부분을 보이지 않게 보냅니다: 높이가 `1000px` 전체를 걸쳐 애니메이션되는 동안 눈에 보이는 일은 불투명도 램프가 하기 때문입니다. `duration`은 높이 전환, 불투명도 전환, 화살표 회전을 함께 움직입니다; 이징 prop은 없으며, 양쪽 모두 `ease-in-out`을 하드 코딩합니다.

두 반쪽은 같은 시트를 컴파일합니다: Rust 쪽 `styles()`는 `HkCollapse.scss`의 벤더드 미러 — Vue 쪽이 임포트하는 바로 그 시트 — 를 소비하므로, 헤더 패딩과 화살표 크기 및 모든 다른 숫자는 구조상 동일합니다. 레거시 정적 시트 `styles/components/collapse.scss`는 예전에 세 번째, 다른 숫자(`8px 12px` 패딩, 호버와 액티브 워시, 16px 화살표)의 복사본을 그렸지만 이 배선과 함께 폐기되었습니다. 어느 시트에도 collapsed 클래스에 대한 규칙이 없습니다 — 닫힌 모양은 전적으로 공유 기반 규칙 `.hk-collapse-content { opacity: 0 }`와 인라인 `max-height: 0`에서 오므로, 두 상태 클래스는 대칭이 아니고 열린 쪽만 무언가를 바꿉니다.

`class`는 바깥 `hk-collapse` 루트에 붙습니다: Vue는 비어 있지 않을 때 덧붙이고, Rust는 비어 있을 때도 리터럴 공백과 함께 포맷에 넣으므로, 호스트 스킨은 어느 쪽이든 하위 선택자로 파고들어야 합니다.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false`와 `duration: 0`은 정지 프레임에서는 비슷해 보이고 브라우저에서는 다르게 동작합니다: 전자는 전환을 완전히 떨어뜨리고, 후자는 길이 0의 전환을 통해 애니메이션합니다.

## 미러이며, 새 디스클로저가 아닙니다

Vue 라이브러리에는 `HCollapse`가 한때 있었고 그것은 제거되었습니다: 그 시트와 `max-height` 애니메이션은 기준에 미치지 못했고, 배럴에는 그 사실을 말하는 종언 주석이 여전히 남아 있습니다 — 옛 철자가 돌아오지 않는다는 결정과 함께. 따라서 `HkCollapse`는 그 컴포넌트의 부활이 아닙니다: Rust `Collapse`를 필드 하나하나 그대로 미러한, 레거시 패리티 표면이며 **`HCollapse` 별칭이 없습니다**. 디스클로저를 원하는 페이지는 [HkExpansionPanel](./expansion-panel.md)을 열어야 합니다: `aria-expanded`를 지닌 `<button>` 헤더, 추측한 `max-height` 대신 그리드 트랙에서 애니메이션하는 본문, 끝 동작 슬롯, 그리고 부제 줄입니다.

예제는 둘을 나란히 둡니다. 둘 다 접힌 그룹이지만, 두 번째만 알려지고, 키보드로 조작되며, 높은 콘텐츠에 안전합니다.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## 접근성

- **Vue에서 헤더는 `div`입니다**, `<button>`이 아닙니다: 포커스 불가이고, role이 없으며, 키보드로는 전혀 조작할 수 없습니다. 그룹을 접는 유일한 방법은 포인터 누름입니다. **Rust에서 헤더는 네이티브 `<summary>`입니다**: 포커스 가능하고 Enter / Space로 조작할 수 있으며, 브라우저는 `<details>` 요소 자체의 시맨틱에서 열림 상태를 알립니다(미러도 summary에 `aria-expanded`를 실어 `expanded`에서 씨앗으로 심습니다. 정적 임베드는 사용자가 접을 때 이 속성을 다시 동기화하지 않습니다. 네이티브 disclosure 알림이 권위입니다).
- Vue에서는 열림 상태를 알리는 것이 없습니다: `aria-expanded`도 `aria-controls`도 없습니다. 화살표는 레이블 없는 평범한 span 안의 텍스트 `›`이므로, 스크린 리더는 어느 그룹이 열려 있는지 알 수 없고 그 글리프를 엉뚱한 문장 부호로 읽습니다. Rust에서는 닫힌 `<details>`가 본문을 네이티브로 숨기므로, 아래의 "닫힌 그룹이 여전히 알려짐 / 보이지 않는데 포커스 가능" 결함은 Vue 전용입니다.
- Vue에서 닫힌 본문은 접근성 트리에서 **숨겨지지 않습니다** — `max-height: 0`과 `opacity: 0`만 주어집니다 — 따라서 닫힌 그룹의 콘텐츠는 여전히 (위의 중복에 따라 두 번) 알려지고, 그 안의 포커스 가능한 컨트롤은 보이지 않는데도 Tab으로 여전히 닿습니다. 그것은 트레이드오프가 아니라 결함입니다. Rust에서는 닫힌 `<details>` 요소가 콘텐츠를 네이티브로 숨기므로 이 결함은 거기서 일어나지 않습니다.
- children이 헤더에도 렌더링되므로, 닫힌 그룹은 자기 본문 텍스트를 헤더 레이블로 알립니다.
- `duration: 0`과 `animated: false`는 이것들 중 어느 것도 바꾸지 않습니다: 빠진 키보드 경로는 타이밍 문제가 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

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

## 관련 컴포넌트

- [HkExpansionPanel](./expansion-panel.md) — 새 표면이 사용해야 할 디스클로저입니다.
- [HkJsonTree](./json-tree.md) — 실제 `role="tree"` 루트를 가진, 지원되는 접기 뷰어입니다.
- [TreeNode](./tree-node.md) — 자체 화살표가 있는 레거시 행 디스클로저입니다.
- [HkTree](./tree.md) — 별도 디스클로저 컴포넌트 없이 열고 닫기를 스스로 소유하는 지원되는 트리입니다.
- [HkSectionCard](./section-card.md) — 접히지 않는, 제목이 붙은 섹션입니다.
