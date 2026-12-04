---
title: Select 셀렉트
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select 셀렉트

`HkSelect`는 드롭다운 선택 필드입니다: 캡션, 선택된 옵션의 레이블(아무것도 고르지 않았을 때는 플레이스홀더)과 셰브론을 보여 주는 트리거 버튼, 그리고 열리면 나오는 옵션 목록이 있습니다. 데스크톱에서는 목록이 트리거에 고정된 팝아웃이고, 768px 미만에서는 대신 바텀 시트가 됩니다. 하나의 값이 정해진 순서 있는 목록에서 나오고 전체 집합을 한꺼번에 보여 주기에는 너무 길 때 사용하십시오.

- 페이지에 다 들어가는 몇 개의 옵션은 각각 하나의 컨트롤로 처리하는 편이 좋습니다: 하나를 고를 때는 [HkRadio](./radio.md), 여럿을 고를 때는 [HkCheckbox](./checkbox.md)입니다.
- 켜기/끄기 결정은 [HkSwitch](./switch.md)이고, 연속된 트랙 위의 값은 [HkSlider](./slider.md)입니다 — 둘 다 표면을 열지 않고도 상태를 말해 줍니다.
- 입력하는 대로 목록을 좁히는 필터 필드는 [HkSearchInput](./search-input.md)입니다.

## 임포트

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 형태는 평범한 함수 `Select(SelectProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있으며, 생략된 prop은 기본값을 취합니다. Vue 형태는 제어형(`modelValue` + `update:modelValue`)이고, Rust 형태는 정지 화면이므로 예제들이 필드가 담고 있는 값을 전달합니다. 두 형태 모두 펼침 상태를 — 그리고 Rust에서는 하이라이트된 행을 — 컴포넌트 바깥에 둡니다. [열기와 하이라이트](#opening-and-highlighting)를 참조하십시오.

## 옵션과 상태

`options`는 목록입니다: 각 항목은 `value`(발생시킬 값), `label`(행과 트리거가 읽는 값), 그리고 선택 사항인 `disabled`를 가집니다. 트리거는 `modelValue`와 일치하는 옵션의 레이블을 보여 줍니다. 일치하는 것이 없으면 원시 값이 보이고, `modelValue`가 비어 있는 동안에는 `placeholder`가 대신합니다. `label`은 캡션을 그리고, `required`는 `*` 표식을 덧붙이며, `error`는 트리거를 빨갛게 하고 그 아래에 한 줄을 인쇄하고, `disabled`는 필드 전체를 회색으로 만들고 탭 순서에서 빠지게 합니다.

패널은 스냅샷에 없습니다: 이 페이지의 스크린샷에서는 아래의 모든 단계가 닫힌 트리거만으로 보입니다. 다음 섹션의 첫 단계는 대신 열린 팝아웃을 보여 줍니다 — 정지 화면은 버튼을 누를 수 없으므로, 그 예제는 필드가 마운트된 뒤 트리거를 스스로 한 번 누릅니다.

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 열린 표면

트리거를 누르면 표면이 토글됩니다. 데스크톱에서는 트리거에 고정된 팝아웃이며, `placement`가 방향과 정렬을 정합니다 — `bottom-start`(기본값), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end` — 그리고 `top-*` 값에서는 위쪽으로 자라며, 이는 뷰포트 바닥에 붙은 필드가 필요로 하는 동작입니다. 768px 미만에서는 `placement`와 무관하게 같은 목록이 그랩바, 제목, ✕가 있는 바텀 시트로 도킹됩니다. `panelTitle`은 필드 자체에 캡션을 그리지 않고 열린 표면의 이름을 붙이므로, 캡션이 아닌 제목 있는 행으로 레이블이 붙은 필드도 표면에 이름을 등록할 수 있습니다.

Vue 예제는 마운트 후 자체 트리거를 누릅니다. 정지 화면이 열린 패널을 보여 줄 수 있는 유일한 방법입니다: 팝아웃이 필드에 고정되고, 현재 값이 표시된 채 같은 옵션을 나열하며, 모든 행이 평범한 `div`입니다 — 라이브 페이지에서 트리거를 누르면 표면이 토글됩니다.

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## 열기와 하이라이트

펼침 상태는 Vue 내부에 있습니다: 컴포넌트가 `isOpen`을 소유하고, 트리거를 누르면 그것이 뒤집힙니다. Rust 미러에는 담아 둘 인스턴스별 상태가 없으므로, 그곳에서는 같은 플래그가 prop 쌍 — `open` + `on_open_change` — 이 됩니다. 이는 트리거 누름, 행 확정, Escape, 필드 바깥 클릭에 대해 요청된 상태를 보고하고 호스트가 이를 되써 넣습니다. Vue 호출자는 선택된 값을 `update:modelValue`에서 읽으며, `open`을 바인딩할 필요가 없습니다.

하이라이트는 두 번째 쌍이며, 두 형태 사이의 유일한 실질적 차이입니다. Vue는 `highlightedIndex`를 로컬 ref에 두고, 패널이 열릴 때 현재 선택으로 초기화하며, 방향키와 포인터로 움직입니다. Rust 미러에는 담아 둘 인스턴스별 상태가 없으므로, 인덱스는 `highlighted_index` + `on_highlight_change`가 됩니다: 호스트가 이를 저장하고 다시 넘겨주며, 행은 호스트가 마지막으로 기록한 값으로부터 `data-highlighted`를 그립니다. 데스크톱 팝아웃에서는 행들이 같은 채널로 포인터 호버도 보고합니다.

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `Select`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## 접근성

- 트리거는 실제 `<button type="button">`입니다: Enter와 Space가 필드를 열고, 방향키가 하이라이트를 옮기며, Enter가 하이라이트된 행을 확정합니다 — 비활성화된 행은 확정을 조용히 거부합니다.
- Escape는 열린 패널을 닫고 전파를 멈추므로, 한 번 누르는 것으로 드롭다운과 그 드롭다운이 들어 있는 대화 상자가 함께 닫히는 일은 없습니다. 닫힌 필드는 Escape를 호스트로 통과시킵니다.
- `required`는 `aria-required` 어트리뷰트가 아니라 캡션의 `*` 표식으로 그려집니다. 보조 기술이 그 요구 사항을 들어야 한다면 주변 문구에도 함께 적어 주십시오.
- 캡션은 두 형태 모두 `for`가 없는 평범한 `<label>`이고, 트리거에는 `aria-labelledby`가 없습니다. 필드의 이름을 짧게 유지하고, 필드 자체의 캡션이 행 헤더에 있는 경우 표면 제목(`panelTitle`)에도 그 이름을 반복하십시오.
- 열린 표면은 `panelTitle`(또는 `label`)에서 온 `aria-label`을 지닙니다. 모바일 시트는 `aria-modal`을 가진 `role="dialog"`이므로, 스크린 리더는 트리거의 상태가 아니라 목록을 안내합니다.
- 행은 네이티브 컨트롤이 아닙니다: 선택 표시가 아니라 넘겨준 레이블을 통해 그 상태를 읽어 주십시오.

## 관련 컴포넌트

- [HkRadio](./radio.md) — 옵션이 모두 보이는 짧은 목록에서 하나를 고르는 것입니다.
- [HkCheckbox](./checkbox.md) — 표면이 필요 없는 여러 개의 선택입니다.
- [HkSwitch](./switch.md) — 공간을 차지하지 않는 켜기/끄기 상태입니다.
- [HkSlider](./slider.md) — 연속된 트랙 위의 값입니다.
- [HkSearchInput](./search-input.md) — 입력하는 대로 목록을 거르는 필드입니다.
- [HkFormField](./form-field.md) — 캡션, 컨트롤, 메시지 줄을 위한 공용 래퍼입니다.
