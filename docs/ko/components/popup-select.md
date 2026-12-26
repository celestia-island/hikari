---
title: 팝업 선택기
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect 팝업 선택기

`HkPopupSelect`는 제어된 선택기입니다. 필드 모양의 트리거와 앵커된 리스트 팝아웃이 있고, 휴대폰에서는 바닥 시트입니다. 기본 `<select>`로 두면 지나치게 크게 읽힐 조밀한 행(필터 조건의 값, 툴바의 단위, 테이블 셀의 소유자)을 위해 존재하며, 이 그룹에서 표면이 아니라 *완전한 컨트롤*인 가장 작은 컴포넌트입니다.

- 네이티브 `<select>`가 행 구조(두 번째 설명 줄, 체크 표식, 스크롤 상한)를 담을 수 없고, 둘레의 행이 이미 필드를 이름 붙였을 때(`hideLabel`) 쓰십시오. 평범한 폼 필드에는 [Select](./select.md)를, 콘텐츠가 값 리스트가 아닌 패널에는 [Popover](./popover.md)를 쓰십시오.
- **이 그룹의 나머지를 소비합니다.** Vue에서는 레이어로 `HkPopover`(`placement="bottom"`, `offset: 4`, `backdrop: false`, `sheetOnMobile`, 시트 제목으로 필드 레이블)를, 스크롤 뷰포트로 `HkScrollContainer`를 렌더링합니다. Rust에서는 정확히 그 prop으로 미러된 `Popover`를 마운트하며(앵커 지오메트리는 그 미러를 통해 `feedback::popover::popover_position_style`에서 옴), 그래서 이 페이지의 표면 동작은 [Popover](./popover.md)의 것이고 필드 동작은 자체 것입니다.
- 리스트 행은 [SelectPanel](./select-panel.md)과 같은 `data-highlighted` / `data-select-index` / `data-checked` 문법을 지닙니다. 두 컴포넌트는 형제이지 서로의 레이어가 아닙니다.

## 임포트

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

Rust 형태는 `PopupSelect(PopupSelectProps { … })`입니다. Vue는 `options` prop뿐 아니라 `HkPopupSelectOption`의 기본 슬롯도 받지만, Rust 미러는 `options`만 렌더링합니다. 그 슬롯의 커스텀 행은 렌더링마다 `HkPopupSelectSlot` 스코프를 받습니다 — `select(value)`는 값을 내보내고 닫고, `close()`는 닫기만 하며, `highlight(i)`와 `active(i)`는 키보드 커서를 옮기고 칠합니다 — 기본 행과 같은 배선입니다. 앵커는 `PopoverAnchorRect`이고(Vue는 자체 `triggerRef`를 측정함) 재사용되는 `Popover`로 그대로 넘깁니다.위/아래 화살표는 `options.length`를 기준으로 커서를 순환하므로, 슬롯이 `options` 너머에 추가한 행은 포인터로만 도달할 수 있습니다. 스크롤 위치 맞춤은 행의 `data-select-index`를 키로 합니다.

## 트리거: 무엇을 말하고, 어떻게 단계를 밟는가

트리거의 텍스트는 모델이 비어 있으면 플레이스홀더, 아니면 일치하는 옵션의 레이블, 아니면 원시 값입니다. `popup_select_display_label`이 그 폴백 체인의 내보내진 선언이고, `popup_select_trigger_value`는 마지막 가드(해석된 레이블이 비면 다시 플레이스홀더로 폴백)를 더합니다. 셰브론은 `md`에서 16px, `sm`에서 14px이고, `data-state`가 `open` / `closed`를 보고합니다.

키는 순수 함수 `popup_select_key_action(key, open)`으로 다시 표현됩니다.

- `Enter` / Space — 토글합니다.
- **닫혀 있을 때** `ArrowDown` / `ArrowUp` — 엽니다(Vue는 그다음 감시자를 통해 모델에서 커서를 다시 초기화하며, `popup_select_open_highlight`가 그 초기화입니다).
- **열려 있을 때** `ArrowDown` / `ArrowUp` — 커서를 한 칸 옮기며, 끝에서 감깁니다.
- 열려 있을 때 `Escape` — 닫고 **소비**하므로 이 선택기를 담은 표면은 자체 Escape를 유지합니다. 닫혀 있을 때 — 버블링을 유지하는 조용한 무동작입니다.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

두 카드 모두 **닫힌** 컨트롤을 보여 줍니다. `div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]`이고, `span.hk-popup-select-value`가 "Inbox"를 읽으며 셰브론이 붙습니다. 그것은 Rust 예제의 한계가 아니라 정직한 기본값입니다. 누군가 열기 전까지 양쪽 모두에서 `open`이 `false`이기 때문입니다. TSX 카드는 살아 있습니다. 누르고, 화살표로 단계를 밟고, 행을 고르십시오. Rust 카드는 prop이 서술하는 프레임을 렌더링하고 고른 값을 `on_value_change`로 보고합니다.

> **출처 격차(Rust).** 재사용되는 `Popover`에 Teleport가 없으므로, 레이어는 `anchor`에서 도출한 인라인 `position: fixed` 지오메트리로 제자리에 칠해집니다. Rust `PopupSelect`에 (아래 두 번째 예제처럼) 명시적 `anchor`를 주십시오. 그렇지 않으면 팝오버가 스타일시트의 기본 상자로 폴백합니다. 그리고 정적 렌더에서는 `data-hk-outside` 방패 속성이 없으며(들을 페이지가 없음), 이는 고장이 아니라 예상된 일입니다.

## 열린 프레임, 그리고 행 구조

`description`이 있는 옵션은 두 줄 본문(`span.hk-popup-select-item-body` → `-label` + `-desc`)으로 늘어나고, 없는 옵션은 **정확히** 기본 행을 유지합니다. 맨 레이블 span, 래퍼 없음, 광학 이동 없음입니다. 그 비대칭은 상류에서 의도된 것(R2 계약)으로, 서술 구조가 서술할 것이 없는 행으로 새어 나가면 안 됩니다.

Rust 쪽에서 `open`, `highlighted_index`, `anchor`는 제어됩니다(`on_open_change` / `on_highlight_change` 라이터). 크레이트가 아무것도 저장하지 않기 때문입니다. Vue는 셋 모두를 지역 변수에 두고 모듈 수준 `activePopupId` 싱글턴으로 인스턴스를 조정해 한 번에 팝업 하나만 열리게 합니다.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

Rust 카드는 **열린** 프레임을 prop으로 씁니다. `open: true`, 커서는 1번 행, 앵커 rect를 주는데, 스냅숏이 트리거를 누를 수 없기 때문입니다. 칠하는 것은 재사용된 팝오버의 레이어(`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`)에 안쪽 `div.hk-popup-select-viewport`, 옵션마다 `div.hk-popup-select-item` 하나이고, 두 번째에 `data-highlighted`, 첫 번째에 `data-checked`가 붙습니다. TSX 카드는 닫힌 채로 시작합니다. 누르면 두 줄 행과 기본 행이 나란히 있는 같은 레이어를 실제로 볼 수 있습니다.

`[D]` **인스턴스 간 싱글턴이 없습니다.** Vue의 `activePopupId`는 하나가 열리면 다른 모든 열린 팝업을 닫습니다. Rust 미러는 아무것도 저장하지 않으므로, "한 번에 하나"를 원하는 호스트는 자체 상태에 공유 열린 id를 두고 나머지를 닫힌 채로 렌더링합니다.

`[D]` **`scrollIntoView`가 없습니다.** Vue는 `[data-select-index="…"]`를 조회해 커서를 화면 안으로 스크롤합니다. 미러는 같은 `data-select-index` 훅을 내보내므로 호스트가 할 수는 있지만, 커서 자체는 움직이기만 합니다.

`[D]` **`HkScrollContainer`가 없습니다.** 그 컴포넌트에는 Rust 미러가 없으므로, `.hk-popup-select-viewport`를 직접 렌더링하며 컨테이너의 두 역할을 인라인으로 씁니다(`popup_select_viewport_style()`: flex 열, `--space-2` 간격과 인셋, 그리고 패널 자체의 240px 상한이 잘리는 대신 스크롤되도록 `overflow-y: auto`). 오버레이 스크롤바 크롬도 같은 규칙으로 없습니다.

## 크기, 레이블, 오류, 캡션 없는 변형

`size`는 밀도 단계입니다. `md`는 폼 필드 기본값(트리거 2.5rem)이고 `sm`은 조밀한 행용 컴팩트(2rem)로, `DatePicker`와 `Input`이 지니는 같은 구분입니다. `error`는 트리거에 색을 입히고(`data-error`가 메시지 문자열을 그대로 유지) 컨트롤 아래에 `p.hk-popup-select-error` 줄을 렌더링합니다. `required`는 캡션 안에 `*` 표식을 덧붙입니다.

`hideLabel`은 캡션을 억제하면서 `label`을 **의미론적으로** 유지합니다. 트리거가 그것을 `aria-label`로 받고 시트가 그것을 제목으로 유지합니다. [FilterPanel](./filter-panel.md)의 `[field | operator | value]` 그리드가 필요로 하는 형태입니다. 필드는 이미 행에서 이름이 붙었으므로, 컨트롤 위의 두 번째 캡션은 중복으로 읽힙니다.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

두 카드 모두 캡션 없이 오류가 난 컨트롤을 렌더링합니다. `label.hk-popup-select-label`이 없고, 대신 트리거에 `aria-label="Scope"`가 붙으며, 트리거에 `data-error="Pick a scope before saving."`도 붙고, 메시지 줄이 아래에 있습니다. `hideLabel`이 켜진 뒤 `required`가 하는 일에 주목하십시오. `*`는 캡션 안에 사므로 표시할 캡션이 없습니다. 이 형태에서 `required` 플래그는 양쪽 어디에서도 **가시적 효과가 없습니다**. 이 형태가 "required"를 말해야 한다면 플레이스홀더나 오류 텍스트에서 말하십시오.

`[D]` **sm 단계 아래에서는 트리거 마크업이 다릅니다.** Vue는 `md`에 `class={["hk-popup-select-trigger", ""]}`(빈 배열 항목)을 렌더링하고, Rust 미러는 빈 단계를 버려 클래스 목록이 두 칸 공백을 직렬화하지 않습니다. 미관상의 일이지만, 두 트리 사이의 엄격한 `class="…"` 문자열 비교는 모든 `md` 선택기에서 달라진다는 뜻입니다.

`[D]` **disabled 속성이 다르게 직렬화됩니다.** Vue는 맨 불리언 `disabled`를 렌더링하고, Rust 미러는 `disabled=""`를 씁니다. 둘 다 유효한 HTML이고 둘 다 `[disabled]`에 걸리지만, 정확한 속성 문자열로 조회하거나 단언하는 호스트는 불일치를 보게 됩니다. `[disabled="true"]`가 아니라 `[disabled]`로 시험하십시오.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `PopupSelect`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## 접근성

- 트리거는 실제 `button type="button"`이고, 캡션이 숨겨지면 `aria-label={label}`로 이름이 붙으므로 `hideLabel`이 컨트롤의 이름을 잃게 하는 일은 없습니다. 숨길 때도 `label`은 설정해 두십시오.
- 팝업은 [Popover](./popover.md)의 것입니다. 필드 레이블로 이름이 붙은 `role="dialog"` 패널이고, 휴대폰에서는 그랩 핸들과 ✕를 가진 차단 시트로 도킹합니다. 행 자체는 `data-*` 표식을 지닌 평범한 div입니다. 이 컨트롤은 겉모습만 리스트박스이고, `role="listbox"` / `aria-activedescendant`는 양쪽 모두 내보내지 않습니다. 페이지에 리스트박스 의미가 필요하면 호스트가 이 컨트롤 둘레에 공급합니다.
- 방향키는 시각적 커서인 하이라이트를 움직이며 선택을 옮기지 않습니다. 값은 행을 누르거나 `Enter`를 쓸 때만 바뀌고, `Escape`는 레이어 하나만 닫습니다.
- `error`는 텍스트로 *그리고* 트리거의 `data-error`로 렌더링되며, 메시지는 양쪽 모두 `aria-describedby`나 `aria-invalid`에 연결되지 않습니다. 검증 실패를 알려야 한다면 둘레의 폼 필드가 그것을 담아야 합니다.
- `required`는 시각적입니다. 트리거에 `aria-required`가 없고, `hideLabel` 형태에서는 표식이 아예 렌더링되지 않습니다.
- `disabled` 트리거는 클릭으로도 어떤 키로도 열리지 않습니다(`popup_select_key_action`은 비활성이 아닐 때만 참조됨). 하지만 캡션은 여전히 렌더링되므로 비활성 필드도 이름을 유지합니다.

## 관련 컴포넌트

- [Popover](./popover.md) — 이 컨트롤이 마운트하는 레이어입니다.
- [SelectPanel](./select-panel.md) — 값 리스트 대신 사용자 정의 콘텐츠를 위한 다른 드롭다운 표면입니다.
- [Select](./select.md) — 네이티브처럼 보이는 컨트롤로 충분할 때의 기본 필드입니다.
- [FilterPanel](./filter-panel.md) — `hideLabel`이 겨냥한 행 그리드입니다.
