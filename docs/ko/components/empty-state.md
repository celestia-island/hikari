---
title: 빈 상태
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState 빈 상태

`HkEmptyState`는 “아직 아무것도 없음” 패널입니다: 글리프, 선택적인 제목, 한 줄의 보조 설명, 하나의 동작 슬롯을 담고, 경계가 있는 페이지 카드나 호스트를 채우도록 늘어나는 영역 중 하나로 배치됩니다. 같은 컴포넌트가 그 패널의 로딩 변형도 렌더링합니다.

- 콘텐츠 안에서 다음 항목을 추가하는 목록에는 [HkAddTile](./add-tile.md)이 어울립니다: 부재를 설명하는 큰 패널 대신, 새 항목이 들어갈 자리를 보여 주는 점선 타일입니다.
- 모양이 이미 알려진 영역은 로딩 중에 [HkSkeleton](./skeleton.md)으로 채우는 편이 낫습니다. 빈 상태는 로딩이 빈손으로 돌아왔을 때를 위한 것입니다.
- 표면 전체를 차지하는 대기는 빈 상태를 `loading`으로 둘 것이 아니라 [HkLoadingVeil](./loading-veil.md)입니다.

## 임포트

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## 제목, 설명, 동작

`title`과 `description`은 두 줄의 문구이며, 둘 다 선택 사항이고 빈 문자열은 아무것도 렌더링하지 않으므로 호스트가 계산하지 않은 값을 그대로 넘길 수 있습니다. 동작 슬롯은 언제나 그 아래 자체 박스에 놓입니다 — [Button](./button.md), 링크, 버튼 한 쌍. Rust 미러에서 슬롯은 `action` 엘리먼트 프로퍼티이고, 박스는 Vue와 똑같이 슬롯이 비어 있어도 렌더링됩니다. `description`에 쓴 줄바꿈은 줄바꿈 그대로 유지됩니다(패널 문구 표준은 대시 병렬을 줄바꿈으로 씁니다). 따라서 여러 줄의 보조 문구를 그대로 넘겨도 한 줄로 접히지 않습니다.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## 맞춤과 표면

`fit`은 프레임을 선택합니다: `page`(기본값)는 데스크톱 읽기 표면을 위한 경계가 있는 가운데 정렬 카드이고, `fill`은 호스트 컨테이너로 늘어나며 이는 표 본문이나 탭 패널이 원하는 형태입니다. `overlay`는 세 번째 프레임입니다. `position: absolute; inset: 0`으로 가장 가까운 위치 지정 조상 위에 놓이며, 페이지 루트는 자체 래퍼를 준비하지 않고도 빈 상태를 가운데 둘 수 있습니다——셸은 모든 하위 페이지의 빈 상태가 이 방식으로 가운데 놓이는 것을 보장합니다. 이 레이어는 포인터에 투명하여 아래 콘텐츠가 그대로 히트 판정을 받고, 카드 하위 트리는 `pointer-events: auto`로 되돌려지므로 액션 슬롯의 버튼도 클릭을 받습니다. 인라인 여백은 패밀리 지표를 따릅니다(하한 24px, 열 상한 56rem, 폰에서는 12px). `boxed`는 배경, 테두리, 블러로 이루어진 컴포넌트 자체의 표면을 그리고 기본적으로 꺼져 있습니다. 대부분의 호스트가 이미 표면을 제공하기 때문입니다. 카드 안의 boxed 빈 상태는 두 번째로 중첩된 플레이스홀더 레이어처럼 읽힙니다. overlay는 가장 가까운 position 지정 조상(`position: absolute; inset: 0`인 페이지 루트 또는 크기가 확정된 `relative`)을 기준으로 가운데에 놓이고 폭은 page 변형과 같은 규칙(휴대전화에서는 전체 폭 마이너스 12px, 데스크톱에서는 같은 상한)을 따르므로 `boxed` + `overlay`는 가운데 카드로 그려집니다. position 지정 조상이 없으면 뷰포트 전체를 덮으므로, 루트의 position을 빠뜨린 호스트는 셸 위에 표시하게 됩니다.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## 아이콘과 로딩 변형

아이콘 슬롯은 기본 48px 패키지 글리프를 대체합니다. Vue에서는 슬롯으로 넘긴 아이콘 컴포넌트나 렌더링 가능한 임의의 노드이고, Rust에서는 `icon` 엘리먼트 프로퍼티입니다. `loading`이면 패널은 글리프와 문구, 동작을 완전히 버리고 가운데 정렬된 스피너만 보여 주며, 처리 중인 `status` 영역이 됩니다 — 호스트가 같은 목록을 다시 가져오는 동안 쓰는 형태입니다.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## 접근성

- 로딩 변형은 `aria-busy="true"`와 화면 낭독기 전용 텍스트 줄(“Loading”)을 가진 `status` 영역입니다. 텍스트 없는 라이브 영역은 스피너가 나타날 때 아무것도 알리지 않기 때문입니다.
- 그 밖의 변형은 평범한 콘텐츠입니다: 제목은 제목 요소가 아닌 단락이므로, 패널이 페이지 개요에 나타나야 한다면 주변 페이지에서 패널에 별도의 제목을 주세요.
- 동작 슬롯은 평범한 포커스 가능 콘텐츠입니다. 패널이 하나의 다음 단계로 읽히도록 주요 동작은 정확히 하나만 두세요.
- 기본 글리프는 장식이며 레이블이 없습니다 — 부재를 설명해야 한다면 아이콘이 아니라 `title` / `description`에서 말하세요.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**속성** — `EmptyState`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## 관련 컴포넌트

- [HkSkeleton](./skeleton.md) — 아직 로딩 중인 영역을 위한 플레이스홀더 모양입니다.
- [HkSpinner](./spinner.md) — 로딩 변형의 기반이 되는 처리 중 지표입니다.
- [HkAddTile](./add-tile.md) — 목록을 위한 콘텐츠 내 “추가” 어포던스입니다.
- [HkLoadingVeil](./loading-veil.md) — 표면 전체의 대기를 위한 차단형 오버레이입니다.
- [Button](./button.md) — 동작 슬롯의 흔한 주인공입니다.
- [HkAlert](./alert.md) — 부재가 아니라 조건을 알리는 메시지 스트립입니다.
