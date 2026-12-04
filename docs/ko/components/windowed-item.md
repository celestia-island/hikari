---
title: WindowedItem 윈도 항목
icon: frame
component:
  layer: layer2
  group: tables-lists
  order: 100
  vue: HkWindowedItem
  rust: WindowedItem
---

# WindowedItem 윈도 항목

`HkWindowedItem`은 가상화된 리스트의 항목 하나입니다. 항목이 스크롤 창 안에 있으면 콘텐츠를 렌더링하고, 밖에 있으면 콘텐츠 없이 그 항목의 **공간**을 유지하는 래퍼입니다. 그 예약된 박스가 트릭의 전부입니다. 콘텐츠가 창을 떠나도 스크롤 길이가 결코 줄지 않으므로 스크롤바가 떨지 않고 사용자가 드래그하는 동안 페이지가 다시 흐르지 않습니다. 그리고 래퍼는 어느 쪽이든 보이지 않으므로 어떤 항목 마크업과도 함께 쓸 수 있습니다.

- 래퍼는 항목 **하나**를 렌더링합니다. 리스트와 그 스크롤 루트, 어떤 항목이 존재하는지는 호스트의 것이며, 이 컴포넌트는 "이 항목이 지금 자식들을 그려야 하는가"에만 답합니다.
- Vue에서는 그 답이 스크롤 창 컨텍스트와 항목 자체의 지오메트리에서 옵니다. Rust에서는 넘기는 `in_window` prop이 답이며, 같은 산술을 순수 함수로 내보냅니다. 그 비대칭이 세 번째 절의 주제입니다.
- 사용자가 바닥에 닿을수록 **자라는** 리스트는 이 컴포넌트가 아니라 [InfiniteTail](./infinite-tail.md)입니다. 테일은 실제 행을 덧붙이고 결코 콘텐츠를 바꾸지 않습니다. 윈도 리스트는 스크롤바를 신뢰할 수 있는 고정 길이를 가집니다.
- Vue에서 스크롤 창 컨텍스트를 게시하는 컨테이너는 [ScrollContainer](./scroll-container.md)의 `windowed` 모드입니다.

## 임포트

```tsx
import { HkWindowedItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowedItem, windowed_item_in_buffer
use hikari_components::prelude::*; // WindowedItemProps, rsx!, VNode
```

Rust 형태는 일반 함수, `WindowedItem(WindowedItemProps { … })`입니다. `rsx!` 안에서 엘리먼트 형태는 `WindowedItem { … }`이고, `children`을 빼고 모든 prop을 생략할 수 있습니다(`children` 자체의 `Default`는 빈 엘리먼트입니다). Vue의 `as`는 Rust에서 `tag`로 표기되며(`as`는 Rust 키워드라 다른 미러들도 같은 개명을 적용합니다), `itemKey`, `estimatedHeight`, `overscanScreens`는 `item_key`, `estimated_height`, `overscan_screens`가 됩니다.

## 두 갈래: 실제 콘텐츠와 예약된 박스

루트 엘리먼트는 항상 데이터 속성 두 개를 나릅니다. `data-state`(`"real"` 또는 `"placeholder"`)와 `data-windowed-key`(항목의 정체성으로, 호스트가 주지 않으면 없습니다)입니다. 실제 갈래는 기본 슬롯을 렌더링하며 **인라인 스타일을 갖지 않습니다**. 플레이스홀더 갈래는 슬롯의 *부재*를 렌더링합니다. 자식이 전혀 없고, `aria-hidden="true"`이며, 높이를 예약하는 인라인 선언 하나가 있습니다. 호스트가 항목을 측정했으면 `measuredHeight`, 그 전까지는 `estimatedHeight`(기본값 96)입니다.

시트는 그 박스를 무효로, 그리고 투명하게 만듭니다. `pointer-events: none`과 투명한 배경이므로 누름을 받지도, 표면 위에 그려지지도 않습니다. 그래도 레이아웃에서는 실제 박스이며, 그래서 스크롤 길이가 안정적으로 유지됩니다.

`as`(Rust `tag`)는 엘리먼트를 고르며 기본값은 `div`, `ul` 안에서는 `li`, 기사 리스트에서는 `article`입니다. 래퍼는 `display: block`과 `break-inside: avoid` 이상의 외곽을 더하지 않으므로, 항목 자체의 마크업이 시각 구조 전부를 소유합니다.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };
const card: CSSProperties = { padding: "12px 16px", border: "1px solid rgba(127,127,127,0.3)", borderRadius: "8px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-7">
      <div style={card}>row-7 — inside the window, so its content is drawn.</div>
    </HkWindowedItem>
    <p style={note}>
      A placeholder arm carries the same height and no content at all.
    </p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-7".to_string()),
            span { class: "row-body", "row-7 — inside the window, so its content is drawn." }
        }
        p { style: "margin:0;color:#8a929e;font-size:12px", "A placeholder arm carries the same height and no content at all." }
    }
}
```

스크롤 창 컨텍스트 밖에서 래퍼는 항상 실제 갈래를 취합니다. Vue는 없는 컨텍스트를 "겨룰 것이 없음"으로 다루고, Rust 미러의 `in_window: None`도 같은 뜻입니다. 그래서 혼자 있는 `HkWindowedItem`은 평범한 래퍼입니다. 첫 예제가 감싸지 않은 항목처럼 똑같이 렌더링되는 이유입니다.

## 누가 창을 결정하는가

Vue에서 래퍼는 스스로 결정하지만, 그것은 페이지가 리스트를 `windowed` 스크롤 컨테이너에 넣어 게시하는 스크롤 창 컨텍스트 안에서만입니다. 마운트 시 그 컨텍스트(스크롤 루트와 기본 overscan)를 읽고, 그려진 사각형을 `clientHeight`에 대조해 항목이 루트로부터 overscan 한 화면 안에 있는지 판정하며(줌이나 스케일이 적용된 루트는 사각형을 레이아웃된 높이보다 크게 만들므로 버퍼를 루트의 그려진 스케일에 맞춰 조정합니다), 그다음 `root`가 스크롤 루트이고 `rootMargin`이 overscan인 `IntersectionObserver`로 답을 살아 있게 유지합니다. `rootMargin`은 루트 자체 박스의 위아래에 대한 백분율인 `Math.round(overscan * 100)%`이라서, 화면 높이를 가정하지 않고 컨테이너와 함께 스케일됩니다. 항목이 다시 들어오면 예약된 박스가 실제 높이를 따라가도록 높이를 다시 측정합니다.

overscan은 항목의 `overscanScreens`, 그다음 컨텍스트 값, 그다음 한 화면 순으로 해석됩니다. 스케일 산술과 마진 문자열은 Rust 미러가 `windowed_item_overscan_scale` / `windowed_item_in_buffer`와 `windowed_item_root_margin`으로 내보내므로, 자체 관찰자를 돌리는 호스트가 판정을 정확히 재현합니다.

Rust 미러는 두 절반 중 어느 것도 실행할 수 없습니다(vdom에는 DOM 라이프사이클이 없습니다). 그래서 소속 여부는 **제어형 prop**입니다. `in_window: Some(true)`는 실제 갈래를, `Some(false)`는 예약된 박스를, `None`은 무조건 실제 갈래를(Vue의 컨텍스트 없음 경우) 렌더링합니다. `measured_height`도 마찬가지로 호스트의 마지막 양수 판독값을 담는 prop이며, 미러는 이를 클램프하지 않습니다. 클램프하면 박스가 예약한 높이와 조용히 어긋나기 때문입니다.

```hikari tsx
import { HkWindowedItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "8px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkWindowedItem itemKey="row-6" as="li" estimatedHeight={120}>
      <div>row-6 — the estimate reserves 120px until the item is measured.</div>
    </HkWindowedItem>
    <HkWindowedItem itemKey="row-8" as="li" estimatedHeight={120} overscanScreens={2}>
      <div>row-8 — a wider overscan keeps it mounted two screens away.</div>
    </HkWindowedItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;width:440px",
        WindowedItem {
            item_key: Some("row-6".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            div { "row-6 — the estimate reserves 120px until the item is measured." }
        }
        WindowedItem {
            item_key: Some("row-8".to_string()),
            tag: "li".to_string(),
            estimated_height: 120.0,
            overscan_screens: Some(2.0),
            div { "row-8 — a wider overscan keeps it mounted two screens away." }
        }
    }
}
```

`overscanScreens`는 미러의 prop 중 DOM에 결코 도달하지 않는 유일한 것입니다. 호스트 자신의 관찰자와 `windowed_item_in_buffer`가 소비하는 숫자입니다. Vue에서는 관찰자의 마진에 도달합니다. 위의 두 예제는 둘 다 실제 갈래로 해석됩니다(미러의 기본값 `in_window: None`). 정적 렌더가 보여 줄 수 있는 갈래가 그것이기 때문입니다.

## 정지 프레임

윈도 리스트는 움직임으로 정의됩니다. 사용자가 스크롤하면 행이 창을 떠나고 그 박스는 뒤에 남습니다. 스냅샷에는 스크롤도, 테일에 상대적인 뷰포트도, 관찰자도 없으므로 **이 페이지의 모든 예제가 실제 갈래를 렌더링합니다**. 플레이스홀더 갈래는 정적 렌더가 보여 줄 수 없는 유일한 것입니다. 스냅샷에서 예약된 박스를 읽으려면 Rust에서 `in_window: Some(false)`를 명시적으로 구동하거나(Vue 컴포넌트를 `windowed` 스크롤 컨테이너 없이 마운트하고 실제 갈래를 받아들이거나) 하십시오. 속성은 `data-state="placeholder"`, `aria-hidden="true"`, `height:` 선언 하나입니다.

**[D]** 바로 이를 위해 미러 전용 prop 둘이 있습니다. `offset_top`은 예약된 높이 옆에 `top:{V}px`를 찍으며, 윈도 행을 절대 위치로 배치하는 호스트를 위한 것입니다(Vue는 배치를 전적으로 호스트의 흐름에 맡기고 이 파일은 그것을 지어낼 수 없습니다). `offset_top: None`이면 style 속성이 Vue와 바이트 단위로 같습니다. 그리고 `class`는 Vue가 루트에 자동으로 병합하는 클래스를 미러가 표기하는 방식이며, `hk-windowed-item` 뒤에 덧붙습니다.

윈도 리스트의 항목들은 호스트의 관심사입니다. 이 컴포넌트는 항목 하나를 렌더링하고, 루프와 키, 전체 길이는 페이지의 것입니다. [ScrollContainer](./scroll-container.md)의 `windowed` 모드가 게시하는 Vue 쪽의 스크롤 창 제공자에는 Rust 대응물이 없습니다. 그곳에서는 스크롤 루트가 호스트의 것이고 overscan이 각 항목의 prop으로 옵니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `itemKey` | `String` | `undefined` | — |
| `estimatedHeight` | `Number` | `96` | — |
| `overscanScreens` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `as` | `String` | `"div"` | — |

### Rust

**속성** — `WindowedItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item_key` | `Option<String>` | `None` | The item's identity, stamped as `data-windowed-key` (Vue: `itemKey`; absent when the host has no key). |
| `estimated_height` | `f64` | `96.0` | Height reserved by the placeholder before the item is measured, in px (Vue: `estimatedHeight`, default 96). |
| `overscan_screens` | `Option<f64>` | `None` | The window buffer in screens (Vue: `overscanScreens`, default `null`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `as`, default `div`). |
| `in_window` | `Option<bool>` | `None` | CONTROLLED window membership (Vue: `inWindow` + the presence of the scroll-window context). |
| `measured_height` | `Option<f64>` | `None` | The host's last measured height, in px (Vue: `measuredHeight`). |
| `offset_top` | `Option<f64>` | `None` | &#91;D&#93; Mirror-only: the item's `top` offset in px for an absolutely positioned windowed row (Vue leaves positioning to the host's flow). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `children` | `Element` | `(empty)` | The item's content (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 실제 갈래는 자체 역할이 없는 평범한 콘텐츠이므로, 항목의 의미는 `as`가 정한 엘리먼트와 호스트가 그 안에 넣는 것에서 옵니다. `as="li"` 래퍼들의 `ul`은 실제 리스트이고, 그것들의 `div` 더미는 아닙니다.
- 플레이스홀더 갈래는 `aria-hidden="true"`에 포인터 무효입니다. 스크린 리더는 빈 박스를 결코 만나지 않고 포인터도 결코 누르지 않습니다. 예약된 높이는 레이아웃 전용입니다. 사용자가 리스트에서 얼마나 내려왔는지는 보조 기술에 아무것도 전달되지 않으며, 그곳에는 콘텐츠가 없으므로 옳습니다.
- 여기서는 아무것도 포커스를 관리하지 않습니다. 항목을 창 밖으로 스크롤하면 그 콘텐츠가 DOM에서 사라지므로, 포커스된 엘리먼트를 담은 항목은 떠나게 두어서는 안 됩니다. 포커스된 항목을 overscan 안에 유지하거나, 창이 그것을 지나가기 전에 포커스를 안정된 컨트롤로 옮기십시오.
- 플레이스홀더에는 접근 가능한 이름도 라이브 영역 역할도 없습니다. "21~40행을 표시 중"을 알리고 싶은 리스트는 이 래퍼들이 아니라 자체 상태 텍스트로 그것을 말합니다.
- 플레이스홀더는 가능한 곳에서는 추정 높이가 아니라 측정된 높이를 예약하므로, 키보드나 스크린 리더 사용자가 움직이는 스크롤바가 안정적으로 유지됩니다. 크게 벗어난 추정은 스크롤을 점프로 만들어 버리며, 이것은 시각적 문제이기 전에 사용성 문제입니다.

## 관련 컴포넌트

- [InfiniteTail](./infinite-tail.md) — 실제 행으로 자라는 리스트로, 스켈레톤 플레이스홀더와 끝 노트를 가집니다.
- [ScrollContainer](./scroll-container.md) — Vue에서 스크롤 창 컨텍스트를 게시하는 컨테이너로, 이 래퍼가 읽는 `mode="windowed"`와 `overscanScreens`를 가집니다.
- [CardList](./card-list.md) — 통째로 넘기기에 충분히 짧은 리스트를 위한, 가상화하지 않는 리스트 표면입니다.
- [Skeleton](./skeleton.md) — 예약이 빈 공간이 아니라 로딩처럼 보여야 할 때 쓰는 플레이스홀더 원자입니다.
- [Table](./table.md) — 윈도 데이터가 항목의 칼럼이 아니라 칼럼들일 때 쓰는 표 형식의 형제입니다.
