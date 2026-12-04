---
title: SelectPanel 셀렉트 패널
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel 셀렉트 패널

`HkSelectPanel`은 셀렉트가 여는 드롭다운 **표면**으로, 셀렉트의 트리거에서 분리되어 있습니다. 앵커와 행 콘텐츠를 주면 `HkSelect`가 열었을 패널과 똑같이 동작합니다. 데스크톱에서는 트리거 한쪽의 팝아웃, 휴대폰에서는 바텀 시트이며, 스크림, 그래버, 제목, 행이 모두 있습니다.

- `<select>`가 아니면서 드롭다운의 *모양과 동작*이 필요할 때 쓰십시오. 아이콘 버튼에 앵커된 필터 팝오버, 체크박스 리스트 팝오버, 커스텀 행 마크업을 가진 피커가 그런 경우입니다. 이미 자체 트리거를 가진 필드 모양의 컨트롤에는 [PopupSelect](./popup-select.md)를, 동작(verb) 메뉴에는 [ContextMenuProvider](./context-menu-provider.md)가 이 캔버스를 빌려 씁니다. 옵션 모델이 없는 자유 형식의 패널 콘텐츠에는 [Popover](./popover.md)를 쓰십시오.
- 이것은 그 연쇄의 **구조** 쪽 끝입니다. [PopupSelect](./popup-select.md)는 셀렉트 같은 리스트 앞에 트리거를 두는 컴포넌트이며, Vue 쪽에서 그것이 조합하는 것은 `HkPopover`이지 이 패널이 아닙니다. 둘이 공유하는 것은 그대로 꽂으면 되는 DOM 문법(`hk-select-popout*`, `hk-select-sheet*`, `.hk-select-option`)과 지오메트리 헬퍼입니다. 그래서 컨텍스트 메뉴와 셀렉트 팝아웃, 패널 팝오버가 모두 앵커를 기준으로 같은 방식으로 자리 잡습니다.
- 콘텐츠 띠가 둘이며 이것이 중요합니다. 기본 슬롯은 **스크롤되고**, 고정된 헤더는 그렇지 않습니다. 실시간 필터 검색 필드를 `pinnedHeader`에 두면 카탈로그가 아래에서 스크롤되는 동안 그 필드는 제자리에 있습니다.

## 임포트

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

Rust 형태는 `SelectPanel(SelectPanelProps { … })`입니다. 두 개의 prop 이름이 Vue와 다릅니다. 앵커는 **rect**(`SelectAnchorRect`, `PopoverAnchorRect`와 같은 모양)이고, Vue의 `pinnedHeader` *슬롯*은 `pinned_header: Option<Element>`입니다. 행은 임의의 마크업이 아니라 타입이 있는 모델(`Vec<SelectOption>`)입니다.

## 배치, 폭 일치, 상한

`placement`는 `bottom-start`(양쪽 기본값), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`입니다. `offset`은 앵커까지의 간격(양쪽 4px)이고 `matchAnchorWidth`는 팝아웃의 최소 폭을 트리거에 묶는데, 이것이 모든 드롭다운에 필요한 셀렉트 일치입니다.

`maxHeight`는 **데스크톱 팝아웃**만 제한하고 그 밖의 것은 제한하지 않습니다. `.hk-select-popout`에 `--hk-select-panel-max-height`로 게시되며, 모바일 시트는 이를 의도적으로 무시합니다(시트는 뷰포트의 80%라는 가족 상한까지 콘텐츠에 밀착합니다). 잘못된 형식의 값은 정리되지 않습니다. 계산값 시점에 무효가 되어 `max-height: none`, 곧 상한 없음으로 귀결됩니다.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

두 카드 모두 트리거 아래에 열린 팝아웃을 보여 줍니다. `div.hk-select-popout-host[data-side="bottom"][data-align="start"]`가 `div.hk-select-popout[aria-label="Mailbox"]`을 감싸고, 상한은 안쪽 패널에 걸립니다. Vue의 행은 슬롯이 렌더링하는 것이 무엇이든 그대로이고, Rust의 행은 `options`로부터 네 개의 `data-*` 표식과 함께 생성됩니다. TSX 카드는 실제로 동작하는 패널입니다 — 트리거를 누르고, 행 영역을 클릭하고, Escape를 누르거나 바깥을 클릭해 보십시오. Rust 카드는 주어진 프레임을 그리며, `active_branch`가 `Popout`으로 고정되어 있어서 서버 렌더(데스크톱 폭을 보고합니다)가 시트 갈래로 흘러갈 수 없습니다.

> **스냅샷이 보여 줄 수 없는 것 (Rust).** 팝아웃은 `SelectAnchorRect`로부터의 인라인 `position: fixed` 지오메트리로 렌더링되고, 미러는 그것을 텔레포트하지 않습니다. 따라서 호스트가 쓴 박스 안에 그려집니다. 그래서 이 페이지의 모든 예제가 명시적인 `anchor`를 넘기고 패널을 경계가 있는 래퍼 안에 두는 것입니다. `data-hk-outside` 방패 속성은 정적 렌더에서 **없습니다**. 브라우저 밖에서 `outside_click::arm`은 "페이지가 없어 리스너를 붙이지 않는다"고 보고하며, 여기서 이것이 없는 것은 동작상의 결함이 아닙니다.

## 두 가지 폼 팩터와 고정 띠

`sheetOnMobile`(양쪽 기본값 `true`)은 768px 미만에서 패널을 바텀 시트로 도킹합니다. 스크림(클릭하면 닫힘), `role="dialog"` + `aria-modal="true"` 패널, 그래버, ✕가 있는 제목 행, 그다음 리스트입니다. 브레이크포인트 위에서는 앵커된 팝아웃입니다. Vue는 여는 시점에 한 번 결정하고 태어난 폼 팩터(`activeBranch`)를 기억하므로, 도중에 뷰포트를 넘어가도 태어난 모양으로 닫힙니다. Rust 미러는 이를 제어형 `active_branch` prop으로 받거나, 렌더링할 때마다 현재 뷰포트에서 다시 결정합니다.

`pinned_header` / `pinnedHeader` 슬롯은 스타일이 아니라 구조적 결정입니다. 이것이 있으면 팝아웃에 `is-pinned-header` 수정자, `.hk-select-popout-pinned` 헤드, 그리고 `.hk-select-popout-body-host` → `.hk-select-popout-body` 스크롤 영역이 생깁니다(시트는 제목 행과 본문 사이에 `.hk-select-sheet-pinned`를 얻습니다). 이것이 없으면 팝아웃은 슬롯 이전의 DOM을 바이트 그대로 유지하며 하나의 박스로 스크롤됩니다.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

두 카드 모두 띠를 가집니다. TSX 카드는 `pinnedHeader` 슬롯으로(슬롯의 *존재 여부*를 `hasPinnedHeader()`가 매 렌더링마다 읽습니다), Rust 카드는 `pinned_header: Some(...)`로 가집니다. 결과 열은 같습니다. 고정 헤드, 본문 호스트, 본문, 행이며, 행은 같은 `.hk-select-option` 표식입니다. `max_height`는 여전히 패널에 걸립니다. 고정 헤더가 있으면 본문을 경계 짓는 닫힌 flex 열이 패널이기 때문입니다.

> **Rust 격차 — 전환도, 크기 변형도, 오버레이 스크롤바도 없습니다.** 이 크레이트는 진입/이탈 전환(`hk-select-popout-*` / `hk-select-sheet-*`는 Vue `<Transition>` 이름입니다)도, 표면 상태 머신도, 뒤로 가기 가드도, `scrollIntoView`도, 오버레이 스크롤바도 제공하지 않습니다. 같은 박스를 렌더링하고 네이티브 바는 시트에 맡기는데, 시트는 패널에서와 똑같이 본문에서 그것을 숨깁니다. 고정 띠는 스크롤바가 *놓일* 자리를 바꿀 뿐이지, 스크롤바가 있다는 사실은 바꾸지 않습니다.

## 키, 바깥 클릭, 상태의 분할

Vue는 `open`의 쓰기 권한을 부모에 두고 `highlightedIndex` / `activeBranch`를 로컬 ref에 둡니다. 패널은 자신의 표면에서 `keydown`을 전달하므로, 옵션 모델을 가진 소유자(예: `HkSelect`)가 자체 방향키/Enter 탐색을 실행할 수 있습니다. Rust 미러는 아무것도 저장하지 않습니다. `open`, `highlighted_index`, `active_branch`가 모두 prop이고 `on_open_change` / `on_highlight_change` / `on_value_change`가 쓰기 함수입니다. 키 문법은 순수 함수 `select_panel_key_action(key)`입니다. 방향키는 커서를 순환 이동시키고, Enter는 하이라이트된 행이 비활성화가 아니면 확정하며, Escape는 닫으면서 **키를 정확히 한 번 소비**하므로 패널을 호스팅하는 대화 상자가 같은 키 입력에 닫히지 않습니다.

바깥 클릭은 팝아웃 갈래에서만 크레이트의 페이지 전역 방패로 동작합니다(시트는 자체 스크림으로 닫힙니다). 여기에는 `anchor_selector`에 트리거의 셀렉터가 필요합니다. 그렇지 않으면 트리거를 클릭했을 때 트리거 자체의 토글이 실행되기 전에 패널이 닫힙니다. `select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)`는 호스트가 직접 물어볼 수 있는 내보내진 술어입니다.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

위쪽 배치는 요점 그 자체입니다. 페이지 아래쪽에 가까운 컨트롤이 트리거 **위로** 패널을 엽니다. 두 카드 모두 이를 `top-start`로 보여 주며(Rust 지오메트리는 `top` 대신 `bottom`을 쓰므로 패널 높이가 필요 없습니다), Rust 카드는 rect가 "누른 지점이 트리거에 떨어졌는가?"에 답할 수 없기 때문에 `anchor_selector`를 더합니다. 그리고 `sheet_on_mobile: false`가 Rust 쪽에서 팝아웃을 고정하는데, TSX 카드는 미리보기에서 데스크톱 브레이크포인트를 벗어나지 않아 이것을 공짜로 얻습니다.

`[D]` **자동 뒤집기 없음, 클램프 없음.** 두 기능 모두 *측정된* 패널 박스(`offsetWidth` / `offsetHeight`, 팝업 뷰포트, 거터 클램프)를 필요로 하는데, 크레이트에는 ref와 측정을 짝지을 장치가 없습니다. Rust 미러는 배치된 side/align을 그대로 쓰며, 이는 정확히 Vue의 `autoFlip: false` 경로입니다. 그래서 Vue가 **해석된** 방향을 `data-side` / `data-align`에 쓰는 곳에서 Rust 미러는 **배치된** 방향을 씁니다.

`[D]` **브레이크포인트 자동 닫기 없음.** Vue는 뷰포트가 768px를 넘어설 때 열린 패널을 닫습니다. Rust 갈래는 렌더링마다 다시 결정되거나(또는 `active_branch`로 고정되거나) 하며, 호스트는 내보내진 `select_panel_branch(sheet_on_mobile, viewport_width)`를 통해 리사이즈 시 다시 평가합니다.

> **소스 결함 (Rust).** `SelectPanelProps::open`은 "Vue: `open`, 필수 — CONTROLLED (부모가 플래그를 소유)"라고 문서화되어 있으나 **`#[default]`를 갖지 않습니다**. 위의 생성된 API 표는 도구가 타입 자체의 기본값으로 폴백하기 때문에 Default 열에 `false`를 보여 줄 뿐입니다. 따라서 Rust 호출 지점은 *반드시* `open:`을 적어야 하고, `..Default::default()`는 조용히 `open: false`를 냅니다. 무언가 깨지는 것은 아니지만, `..Default::default()`로 prop을 만들어 조용히 아무것도 렌더링하지 않는 호스트가 생길 위험이 있습니다. 닫힌 패널은 설계상 빈 vnode를 생성하기 때문입니다("닫힌 패널은 표면을 마운트하지 않는다"). `open: true`(또는 호스트의 실제 플래그)를 명시적으로 넘기십시오.

> **소스 결함 (Rust).** 시트 갈래의 ✕ 글리프는 Vue의 16이 아니라 `IconButtonSize::glyph_px`(크기 32에서 20px)로 그려집니다. `IconButton` 미러가 모든 호출 지점을 위해 기록해 둔 행 수준의 차이입니다. 외형적인 문제이지만, 시트의 닫기 버튼이 Vue 쪽보다 Rust 쪽에서 눈에 띄게 더 크다는 뜻입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**속성** — `SelectPanel`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 접근성

- `title`로 표면에 이름을 붙이십시오. 그것이 팝아웃의 `aria-label`이 되고, 시트에서는 제목이자 접근 가능한 이름이 됩니다. 제목이 없는 패널은 이름 없는 레이어입니다.
- 시트 갈래는 실제 대화 상자입니다. `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, 그래버, 그리고 현지화된 "Close"로 레이블된 ✕가 있습니다. 팝아웃 갈래에는 자체 `role`이 없으며, 의미는 행이 담당할 것으로 기대합니다. Vue는 `keydown`을 소유자에게 전달해 그 옵션 모델이 `aria-selected` / listbox 역할을 제공하게 하고, Rust 미러는 `div.hk-select-option` 표식을 렌더링하며 역할은 호스트 자신의 래퍼에 맡깁니다.
- Escape는 레이어 하나를 닫고 키를 소비하므로(`select_panel_key_action` → `CloseAndConsume`), 패널을 호스팅하는 대화 상자는 자신의 Escape를 유지합니다. 방향키는 순환하고, Enter는 확정 가능한 행만 확정하며, 나머지 키는 모두 전달됩니다.
- 키가 도달하려면 패널이 포커스를 가져야 하며, Vue의 시트는 열릴 때 스스로 포커스를 받습니다. Rust 미러는 그렇지 않으므로 호스트가 포커스를 들여보내고 닫을 때 돌려놓아야 합니다.
- 행은 **존재 여부만 있는** 속성으로 상태를 표시합니다. `data-highlighted`, `data-checked`, `data-disabled`는 존재하거나(`="true"`) 아예 없으며 결코 `="false"`가 아닙니다. 직렬화된 `"false"`도 `[data-*]` 셀렉터에 매치되기 때문입니다. 문자열이 아니라 불리언으로 읽으십시오.
- 검색 필드는 스크롤되는 콘텐츠가 아니라 `pinnedHeader`에 두십시오. 그렇지 않으면 첫 스와이프가 필터(와 그 포커스 링)를 시트 밖으로 스크롤해 버립니다.
- `[D]` Vue는 모바일 시트에서 중복 제목 필터를 돌립니다(`.hk-sheet-dup-title`은 패널 제목을 반복하면서 여는 콘텐츠를 숨깁니다). Rust 미러는 행만 렌더링하고 절대 스캔하지 않으며, 그 클래스는 자체 마크업을 슬롯하는 호스트를 위한 훅으로 남습니다.

## 관련 컴포넌트

- [PopupSelect](./popup-select.md) — 이 패널 옆에 지어진 트리거 더하기 리스트 컨트롤입니다.
- [Popover](./popover.md) — 콘텐츠에 옵션 모델이 없을 때 쓰는 일반 앵커 표면입니다.
- [ContextMenuProvider](./context-menu-provider.md) — 이 캔버스 위의 포인터 앵커 메뉴입니다.
- [Select](./select.md) — 이 표면이 추출된 표준 필드입니다.
