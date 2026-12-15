---
title: 필터 칩
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip 필터 칩

`HkFilterChip`은 필터 패밀리의 패싯 구성원입니다. 팝오버(모바일에서는 바텀 시트)를 여는 칩 트리거로, 하나의 범주에 속한 선택지들을 한자리에 모은 다중 선택 필 그룹을 담습니다. 칩 자체의 텍스트가 선택을 그대로 반영하므로, 페이지는 아무것도 열지 않고도 필터 상태를 읽을 수 있습니다.

- 페이지가 한 줌의 **열거된** 패싯으로 나란히 필터링할 때 사용하십시오. 제공자, 등급, 지역처럼 각각이 알려진 값의 집합이고, 한 집합 안의 선택은 OR로 결합됩니다. 자유형 조건에는 [FilterTrigger](./filter-trigger.md)와 [FilterPanel](./filter-panel.md)을, 항상 보이는 행에는 [FilterBar](./filter-bar.md)를 사용하십시오.
- 이 칩은 `toggle`이 아닙니다. `toggle(value)`는 **하나**의 옵션이 뒤집혔음을 보고하고 `all()`은 전체 필을 보고하며, "전체"가 해제를 뜻하는지 전부 선택을 뜻하는지는 **호스트**가 결정합니다. 선택된 값은 여기서 결코 바뀌지 않습니다. `selected`가 유일한 진실의 원천입니다.
- 필 그룹 자체는 [PillToggleGroup](./pill-toggle-group.md)이고, 이 컴포넌트는 트리거, 레이블 미러, 팝업을 더합니다.

## 임포트

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption`은 **루트 배럴 내보내기가 아닙니다**. 패키지 루트에서의 명명된 임포트는 실패하고(`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`), 위의 서브패스 임포트가 해석되는 표기입니다. Rust 형태는 `FilterChip(FilterChipProps { … })`이고, 옵션 타입은 `FilterChipOption`(`value`, `label`, `icon`, `trailing`)입니다. `rsx!` 안에서 `options`, `selected`, `hint`, 세 글리프 이음새, 핸들러는 생략할 수 있으며, `label`과 `all_label`은 필수입니다.

## 레이블 미러와 전체 필

칩 텍스트는 아무것도 선택되지 않았을 때 `allLabel`이고, 그렇지 않으면 선택된 레이블들을 **표준 옵션 순서**(클릭한 순서가 아님)로 쉼표로 이어, 세 개에서 자르고 ` +N` 꼬리를 붙인 것입니다. 선택이 열두 개인 패싯이 띠를 넓히면 안 되기 때문입니다. `chipText`는 칩이 다른 것을 말하는 호스트를 위해 미러를 전적으로 덮어씁니다(범위 코리더는 "VI – ★"로 읽습니다). 접근 가능한 이름도 같은 규칙을 따릅니다. 선택이 없으면 `label`만, 선택이나 덮어쓰기가 걸리면 `label: chipText`가 되어, 보이는 상태가 맨 범주 이름에 가려지지 않습니다. `icon`은 트리거를 **아이콘 앵커** 버튼으로 바꿉니다. 접힌 칩은 자기 텍스트 대신 그 글리프(미리 만든 vnode, `h('svg', …)` 등)를 고스트 툴바 버튼(패밀리의 28px 아이콘 단)으로 그립니다. 선택 상태는 그 변형 자신의 `--on` 면에 실립니다. `label`은 접근 가능한 이름으로 남으므로 버튼이 이름 없는 글리프로 읽히는 일은 없고, 선택 미러는 눈에는 더 이상 보이지 않아도 그 이름에 닿습니다.

선행하는 "전체" 필은 아무것도 선택되지 않았을 때에만 활성 색조를 입습니다. "전체"는 동작이 아니라 상태입니다. 눌러도 `all()`을 발생시킬 뿐 스스로는 아무것도 바꾸지 않습니다.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

네 개 모두 선택되어 두 카드 모두 **DeepSeek, OpenAI, Anthropic +1**로 읽히고, 칩은 활성 얼굴을 입습니다. TSX 카드의 칩을 눌러 필 그룹을 여십시오. Rust 카드는 닫힌 스냅숏이므로 거기서는 팝오버가 열리지 않습니다.

## 팝업, 힌트 그리고 호스트의 이음새

팝업 안에서 모든 필은 `aria-pressed`를 가진 `role` 없는 버튼이고(그룹은 `label`로 이름이 붙는 `role="group"`입니다), 각 필은 선행 글리프(`icon`)와 후행 글리프(옵션별 `trailing`, 전체 필에는 `allTrailing`)를 가질 수 있습니다. `hint`는 그룹 아래에 한 줄을 덧붙입니다. 패싯의 의미론("다중 선택", "다른 것들을 해제")은 컴포넌트가 아니라 호스트가 전할 이야기입니다. `chipText`는 설명한 대로 미러를 덮어씁니다.

호스트 이음새는 이 컴포넌트의 일이 아닌 띠 수준 관심사를 위해 존재합니다. 정렬/방향 화살표(트리거의 `renderChipTrailing`, 각 필의 `renderPillTrailing(value)`), 팝업 콘텐츠의 안쪽 여백(`padding`, 팝업이 메뉴 항목이 아니라 콘텐츠를 담으므로 기본값 `lg`), 그리고 자체적인 해제를 소유한 모음을 위한 외부 닫기(`closeOnBackdrop`)입니다.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

여기서 칩 텍스트는 명시적 덮어쓰기 `This month`이고, 힌트 줄은 필 아래에 있습니다. 두 카드 모두 이 **열린** 프레임을 보여 줍니다. TSX 카드는 `open` ref가 참으로 시작하기 때문이고, Rust 카드는 `open: true`가 스냅숏에서 이를 열 수 있는 유일한 방법이기 때문입니다. TSX 칩을 닫으면 같은 덮어쓰기 텍스트를 가진 접힌 트리거가 보입니다.

## 단일 선택 패싯, Rust 격차 그리고 톤

**단일** 선택으로 동작해야 하는 패싯은 컴포넌트의 규칙이 아니라 호스트의 규칙입니다. `onToggle`을 읽고, 그 값 하나만으로 `selected`를 다시 구성하십시오(위 예제가 그렇게 합니다). 필 그룹은 구조적으로 다중 선택입니다.

> **Rust 격차.** 미러에는 네 가지가 있습니다. 여기 나열한 것은 Vue 쪽에만 있는 prop과 이음새이며, 이쪽에서 빠뜨린 것이 아닙니다. `selected`가 `Set`이 아니라 `Vec<String>`입니다(포함 여부가 계약이 요구하는 전부이고, Vec은 prop을 비교 가능하게 유지합니다). `icon`은 그룹이 해석하는 컴포넌트나 이름이 아니라 `Element` 슬롯입니다. **아이콘 앵커 모드도 없습니다** — 트리거는 항상 텍스트를 그리고, 이쪽의 `icon`은 필의 앞 글리프(`FilterChipOption::icon`)를 가리킵니다. 그리고 **톤 채널이 없습니다**. Vue의 `options[].tone` / `data-tone`(레인별 색조)에는 대응물이 없어 미러는 `data-active`만 출력합니다. 벤더드 시트의 톤 규칙은 Rust 형태에서 틀린 것이 아니라 무효입니다.

Rust에는 모바일 바텀 시트 분기도 없습니다. `sheetOnMobile`은 Vue가 팝오버 런타임에서 얻는 표현이고, 미러는 호스트가 폼 팩터를 결정하는 동안 고정 레이어를 유지합니다.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

아무것도 선택되지 않았습니다. 칩은 쉬는 얼굴로 "All tiers"로 읽히고, 안의 전체 필이 색조를 입은 쪽입니다. Rust 카드는 `padding`을 갖지 않습니다. 안쪽 여백은 Vue 팝오버의 관심사이고, 미러의 본문은 시트 자체의 상자입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**속성** — `FilterChip`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## 접근성

- 트리거는 `aria-haspopup="dialog"`와 살아 있는 `aria-expanded`를 가진 실제 버튼입니다. 그 접근 가능한 이름(선택이 없을 때 `label`만, 있을 때 `label: chipText`)에는 선택이 걸린 뒤 눈이 보는 텍스트가 항상 들어 있으므로, 상태가 범주 이름에 가려지지 않습니다. `title`은 맨 범주를 담으며, 긴 칩에 필요한 툴팁입니다.
- 트리거는 **캐럿을 렌더링하지 않습니다**. 펼침은 `aria-expanded`로 알려지므로 그 속성은 선택적인 장식이 아닙니다. 펼침 상태가 시각적으로만 드러나도록 칩을 스타일링하지 마십시오.
- 필 그룹은 `label`로 이름이 붙는 `role="group"`입니다. 모든 필은 `aria-pressed`를 가진 토글 버튼이며, 전체 필도 같은 그룹의 일부이므로 그 눌림 상태("모두 표시됨")는 선택과 같은 어휘로 명시됩니다.
- 힌트 줄은 그룹 아래의 평범한 텍스트로, 역할이 없습니다. 패싯의 의미론(다중 선택, 다른 것 해제)이 중요하다면 `hint`로 또는 그룹의 맥락으로 말해 스크린 리더 사용자가 듣게 하십시오.
- Rust 레이어에는 포커스 관리도 외부 클릭 닫기도 없습니다. 호스트가 `open`을 써서 열고, 첫 번째 필에 포커스를 주고, Escape나 외부 클릭으로 닫고, 포커스를 칩으로 돌려놓습니다.

## 관련 컴포넌트

- [PillToggleGroup](./pill-toggle-group.md) — 이 팝업이 감싸는 다중 선택입니다.
- [FilterBar](./filter-bar.md) — 이 칩들이 자리하는 띠입니다.
- [FilterTrigger](./filter-trigger.md) — 알려진 옵션 집합이 아닌 필터를 위한, 구조화된 조건 대안입니다.
- [FilterPanel](./filter-panel.md) — 패싯 하나로 부족할 때 트리거 뒤의 조건 행입니다.
- [SearchTrigger](./search-trigger.md) — 이 칩들과 헤더를 공유하는 키워드 어포던스입니다.
