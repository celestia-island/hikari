---
title: 팝오버
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover 팝오버

`HkPopover`는 라이브러리의 범용 앵커 표면입니다. 트리거에 고정되고 DOM 흐름 밖으로 텔레포트되며, 열두 배치 중 어느 것에도 놓일 수 있고, 데스크톱에서는 뒤에 페이지 딤이, 휴대폰에서는 바닥 시트 형태가 있습니다. 표면만 소유하고 그 밖의 것은 소유하지 않으므로(콘텐츠는 호스트의 슬롯), "이 컨트롤 옆에 무언가 열기" 상호작용은 모두 이것으로 만듭니다.

- 콘텐츠가 트리거에 속하고 닫을 수 있어야 할 때 쓰십시오. 헤더 버튼에서 여는 필터 패널, 행에서 여는 상세 카드, 툴바 동사에서 여는 간결한 폼 등입니다. 호버 힌트에는 [Tooltip](./tooltip.md)(컨트롤을 담을 수 없는 말풍선)을, 선택지 리스트에는 [SelectPanel](./select-panel.md)나 [PopupSelect](./popup-select.md)를 쓰십시오.
- **이것이 이 그룹의 경첩입니다.** [PopupSelect](./popup-select.md)는 리스트 레이어를 위해 이것을 마운트하고(Rust 미러는 실제로 중첩 `Popover`를 렌더링함), [Tooltip](./tooltip.md)은 같은 팝업 관리자 밴드 위의 가벼운 형제이며, [ContextMenuProvider](./context-menu-provider.md)와 [SelectPanel](./select-panel.md)은 이 컴포넌트가 아니라 계열의 *표면* 문법(`.hk-select-popout*` 캔버스와 인라인 `position: fixed` 지오메트리)을 빌려 씁니다. [FloatingLayer](./floating-layer.md)와 [AmbientLayer](./ambient-layer.md)는 늘 켜져 있는 두 밴드이지 앵커 표면이 아닙니다.
- 트리거는 호스트의 것입니다. 이 컴포넌트는 결코 버튼을 렌더링하지도, 스스로 토글하지도, 언제 열지 정하지도 않습니다. `modelValue` / `open`은 양쪽에서 제어됩니다.

## 임포트

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

Rust 형태는 `Popover(PopoverProps { … })`이고, 콘텐츠는 `children: Element` 필드입니다. `rsx!` 안에서 패널 콘텐츠를 컴포넌트의 자식으로 **직접** 쓸 수 있고(기본 슬롯의 미러), 모든 prop을 생략할 수 있습니다. 단, `open`의 기본값은 `false`이므로 닫힌 팝오버는 아무것도 렌더링하지 않습니다. Rust 기본값에서 `backdrop`은 `true`, `placement`는 `bottom`입니다.

> **`open`의 Rust 기본값은 `false`이고, Vue 쪽은 필수 prop입니다.** Vue는 `modelValue`를 `required: true`로 만들어 그쪽에는 의견이 갈릴 "기본 상태"가 없습니다. 이 차이는 `open: true`를 잊은 Rust 호스트에게만 물립니다. 또한 이는 **이 페이지의 모든 Rust 예제가 `open: true`를 명시적으로 넘긴다**는 뜻입니다. 그렇지 않으면 앵커 패널이 스냅숏에 보이지 않고, 열려 있어도 패널은 대화형 런타임이 아니라 인라인 지오메트리로 칠해집니다.

## 배치, 지오메트리, 시트 팔

인스턴스는 `reposition()` 도 공개하여 다음 애니메이션 프레임에서 앵커와 패널을 다시 측정합니다. 관찰자가 볼 수 없는 레이아웃 이동(뷰어 줌이 조상 transform을 바꾸어 앵커를 옮기지만 크기는 그대로인 경우 등) 뒤에 호스트가 호출합니다.

열두 배치는 `side` × `start | center | end`이고, 맨 면(`top`, `bottom`, `left`, `right`)은 *가운데*를 뜻합니다. Vue는 패널이 열릴 때나 뷰포트가 움직일 때마다 앵커 요소를 측정하고 뷰포트 거터 안에서 뒤집고 클램프합니다. Rust 형태는 **rect**를 받습니다. 호스트가 `platform::get_bounding_client_rect`나 `anchor_rect_from_element_id("<id>")`로 측정하는 `PopoverAnchorRect { x, y, width, height }`이고, 순수 함수 `popover_position_style(placement, anchor, offset)`가 `left` / `top`(`Top*` / `Left*` 면에서는 `bottom` / `right`)과 정렬 `transform`을 씁니다. 면 오프셋은 양쪽 모두 기본 4px입니다.

시트 팔은 Rust에서 `sheet_on_mobile` + 실시간 뷰포트 폭(`< 768px`)에, Vue에서 `useBreakpoint().isMobile`에 걸립니다. 시트 팔에서 패널은 `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, 그랩 핸들, 제목 띠, 닫기 버튼을 갖고, 앵커 팔은 `role="dialog"` 외에는 모달스러운 것이 없습니다.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding`은 크레이트의 공유 인셋 열거형, 모든 컨테이너가 읽는 같은 `HkPad` 스케일을 받습니다. 그것은 prelude에도 크레이트 루트에도 없고 `hikari_components::utils`에 있습니다. 그래서 위의 두 번째 Rust 펜스는 자체 `use hikari_components::utils::HkPad;` 줄을 지닙니다. 엔진의 펜스 래퍼는 루트 glob과 prelude만 임포트하기 때문입니다. `padding`을 생략하면 그 줄이 필요 없습니다.

두 카드 모두 같은 수정자로 같은 열린 패널을 칠합니다. `role="dialog"`와 `aria-label="Details"`를 가진 `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content`입니다. TSX 카드는 실제 팝오버처럼 동작합니다. 트리거를 누르고, 다른 곳을 클릭하고, Escape를 누르십시오. Rust 카드는 열린 프레임의 정적 선언이며, 테두리 있는 무대에 놓여 있어 그렇지 않으면 카드 전체를 어둡게 할 것이므로 `backdrop: false`입니다.

> **스냅숏 주석.** Vue 팝오버는 열림 경계(`machine.mounted`) 이후에만 마운트되므로, 정적 스냅숏에 나타나는 것은 `open`이 거기서 `true`로 시작하기 때문일 뿐입니다. Rust 미러는 `open: true`이면 첫 페인트부터 렌더링하며, 기다릴 애니메이션 기계가 없고, 그것이 Rust 카드가 이탈 전환을 보여 줄 수 없는 이유이기도 합니다.

`[D]` **Rust에는 자동 뒤집기도 클램프도 없습니다.** 미러는 놓인 side/align을 그대로 쓰며, 이것이 Vue의 `autoFlip: false` 경로입니다. 뒤집기와 클램프에는 패널의 *측정된* 상자가 필요하고 크레이트에는 ref + 측정 짝이 없기 때문입니다. 실제로는 뷰포트 가장자리 근처의 Rust 패널이 넘칠 수 있으며, 호스트가 맞는 배치를 고릅니다.

## 닫기: 방패, 호스트, 그리고 거기에 없는 것

Vue는 패널이 열려 있는 동안 캡처 단계의 `document` 클릭 리스너를 설치합니다. `closeOnBackdrop`이 그것을 제한하며, 배경이 페이지를 어둡게 하든 하지 않든 적용됩니다. 또한 앵커(`anchorRef.contains(target)`)를 보호하고, 결정적으로 더 *높은* 팝업 레이어도 보호하므로, 중첩 팝아웃 안의 옵션을 고르는 것이 부모 패널을 쾅 닫지 않습니다.

Rust 미러는 같은 규칙을 유지하고 크레이트의 페이지 전역 바깥 클릭 방패(`overlay::outside_click`)를 재사용합니다. 앵커 분기가 열려 있는 동안 레이어 호스트 밖이자 `anchor_selector` 밖의 클릭은 `on_open_change(false)`로 호스트에 닫기를 요청합니다. **트리거의 선택자를 `anchor_selector`에 넘기십시오.** 그렇지 않으면 트리거 클릭이 트리거 자체 토글보다 먼저 패널을 닫고, 토글이 그것을 다시 열 것입니다.

`popover_shields(close_on_backdrop, sheet_branch)`는 게이트의 순수한 선언입니다. 앵커 분기만, 그리고 `closeOnBackdrop`이 허용할 때만입니다. 시트 분기는 스크림으로 닫힙니다.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

두 카드는 "닫기를 호스트가 소유한다"는 형태를 보여 줍니다. TSX 쪽은 `backdrop={false}`(페이지 딤 없음)로, 열린 패널 밖을 클릭하면 닫히는 것을 볼 수 있습니다. 배경 없는 팝오버도 `closeOnBackdrop`이 다르게 말하지 않는 한 바깥 클릭으로 닫히기 때문입니다. Rust 카드는 그 경로를 아예 끄고, 게다가 `anchor_selector`를 넘기는데, 어느 요소가 트리거인지 알리는 유일한 방법입니다. Rust 카드는 `#details-trigger`를 결코 렌더링하지 않습니다. 스냅숏에는 그릴 트리거가 없고, 들을 페이지가 없으면 선택자는 무효입니다(다음 주석 참고).

> **스냅숏이 보여 줄 수 없는 것(Rust).** `outside_click::arm`은 서버/네이티브 플랫폼에서 `false`를 반환하므로(들을 문서가 없음) 렌더링된 스냅숏에서 레이어 호스트는 **어떤** `data-hk-outside` 속성도 지니지 않습니다. 동작은 브라우저 빌드에 존재하고, 여기 보이는 마크업은 정직한 정적 프레임입니다. 빠진 속성을 "방패가 동작하지 않는다"로 읽지 마십시오.

> **소스 결함(Rust).** `Popover`의 Escape 처리는 Vue의 `onPanelKeydown`과 달리 `defaultPrevented` 가드가 없습니다. Vue는 이미 키를 소비한 슬롯 안의 컨트롤에 키를 의도적으로 양보하지만(`HkModal` / `HkDrawer` 우선순위 규칙), Rust 미러는 조건 없이 닫습니다. 자체 Escape 처리를 담은 패널(중첩 선택기, 타입어헤드)은 같은 누름에서 내부 핸들러를 실행하면서 팝오버도 닫을 것입니다. 고쳐지기 전까지는 Escape를 소유하는 컨트롤을 Rust `Popover` 안에 한 단계 중첩하지 마십시오.

> **소스 결함(Rust).** 시트 모드의 `aria-modal="true"`는 Vue가 내보내는 그대로 미러가 내보내지만, Rust 미러 안에서 포커스를 가두거나 시트로 옮기는 것은 없습니다(`tabindex="-1"`은 찍히지만 포커스는 결코 놓이지 않음). 포커스가 트리거에 남아 있는 대화 상자 표시 표면은 보조 기술 사용자가 알아챌 모순입니다. Vue 형태는 열 때 패널에 포커스를 주고, Rust 호스트가 그것을 해야 합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**속성** — `Popover`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## 접근성

- 앵커 패널은 `title`을 `aria-label`로 가진 `role="dialog"`입니다(Vue는 `title || undefined`를 넘기고, Rust는 빈 title을 뺍니다). **비모달**입니다. `aria-modal`과 `tabindex`는 시트 팔에서만 더해집니다. title을 주십시오. 제목 없는 팝오버에는 접근 가능한 이름이 아예 없습니다.
- 시트 팔은 `aria-modal="true"`와 포커스(`tabindex="-1"`), 닫는 그랩 핸들, 지역화된 "Close"로 이름이 붙은 ✕ 버튼이 있는 제목 행을 더합니다. 휴대폰에서 팝오버는 *말 그대로* 창 레이어입니다. 그 안에 두 번째 대화 상자를 넣지 마십시오. Rust에서는 포커스 절반이 일어나지 않습니다. 위의 소스 결함을 보십시오.
- `closeOnBackdrop`은 실수로 인한 *닫기 제스처*를 지배하지, 닫을 수 있음을 지배하지 않습니다. Vue는 모달 스택 브레드크럼이 시트를 닫을 때 그것을 결코 참조하지 않고, 시트는 항상 자체 ✕를 렌더링합니다. 그것을 "모달" 스위치로 용도 변경하지 마십시오.
- Escape는 **그 안의 컨트롤이 키를 먼저 소비하지 않는 한** 패널을 닫습니다(Vue는 `defaultPrevented`를 검사). 그 우선순위 덕분에 중첩 선택기가 혼자 닫힐 수 있습니다.
- 팝오버는 열려 있는 동안 앵커와 그 하위 요소의 네이티브 `title` 툴팁을 억제하므로(Vue), 호버 힌트가 열린 표면 위에서 터질 수 없습니다. 열린 *후에* 하위 트리에 더한 title은 억제되지 않습니다. 그것들은 의도된 콘텐츠입니다.
- Rust: 포커스 관리가 없습니다. 호스트는 열 때 패널로 포커스를 옮기고, 닫을 때 트리거로 돌려주며, 표면을 더 큰 창 안에 두었을 때 Escape로 패널을 닫아야 합니다.
- `[D]` Vue의 `mouseenter` / `mouseleave`는 패널 전체에서 발생하므로, 호스트는 열기 → 나가기 → 닫기 → 들어오기의 루프 없이 트리거와 패널 사이의 호버 의도 이동을 구현할 수 있습니다. Rust 미러에는 그런 짝이 없습니다.

## 관련 컴포넌트

- [PopupSelect](./popup-select.md) — 이 레이어 위에 만든 선택기입니다.
- [Tooltip](./tooltip.md) — 텍스트 힌트를 위한 호버 전용 형제입니다.
- [SelectPanel](./select-panel.md) — 같은 캔버스와 지오메트리를 빌려 쓰는 드롭다운 표면입니다.
- [FilterTrigger](./filter-trigger.md) — 팝오버에 패널을 담는 헤더 어포던스입니다.
- [FloatingLayer](./floating-layer.md) — 트리거의 패널이 아니라 창 스택보다 오래 사는 페이지 크롬입니다.
