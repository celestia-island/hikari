---
title: PillToggleGroup 필 토글 그룹
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup 필 토글 그룹

`HkPillToggleGroup`은 분할형 필 트랙입니다: 하나의 프레임을 공유하는 작은 토글 버튼 행으로, 모든 필이 동시에 켜질 수 있습니다. 탭 스트립의 다중 선택 대응품입니다 — 탭의 미끄리는 지시자가 "이 중 하나"라고 말하지만, 필 자체의 색은 "이것이 켜져 있으며 이웃도 켜져 있을 수 있다"고 말합니다. 몇 개의 독립적인 항목을 함께 켜고 끄을 때 쓰십시오: 필터 바, 표시 열 집합, 뷰의 오버레이.

- 짧은 목록에서 하나를 고르는 것은 [HkRadio](./radio.md) 그룹이거나 분할형 컨트롤이고, 목록을 열어야 하는 다섯 개 이상의 선택지는 [HkSelect](./select.md)에 속합니다.
- 캡션이 필요한 독립적인 켜기/끄기는 [HkCheckbox](./checkbox.md)에, 폼 행에서 순수한 스위치인 것은 [HkSwitch](./switch.md)에 속합니다.
- 트랙 위의 단일 값은 [HkSlider](./slider.md)입니다.

## 임포트

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```

그룹은 의도적으로 얕습니다: `selected`가 유일한 진실 원천이고 컴포넌트는 그것을 절대 변경하지 않습니다 — 누르면 `toggle(value)`를 보고하고, 당신의 상태가 새 집합을 다시 씁니다. 선택적인 선행 필은 `all()`을 보고하고 그 의미는 호스트가 결정합니다: 필터를 지우거나 모두를 고르는 것.

## 선택과 all 필

`options`는 목록이고 각 항목은 `value`, `label`, 선택적으로 `icon`(컴포넌트 또는 미리 만든 vnode)과 `tone`입니다. `selected`는 고른 값의 `Set`이고, 필은 그 값이 안에 있을 때 켜져 있으며 `allLabel` 필을 아무것도 선택되지 않았을 때 정확히 켜집니다 — "제한 없음"을 의미하는 항목에 필요한 바로 그 동작입니다. `allLabel`을 생략하면 선행 필은 전혀 렌더링되지 않습니다.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```

## 톤

`tone`은 필이 켜져 있을 때 입는 색을 결정합니다. 생략하거나 `primary`라고 하면 기본 색이고, `success`, `secondary`, `warning`, `error`, `muted`는 활성 필만 다시 칠하므로 필터 바가 각 항목의 고유색을 유지하면서도 모든 필이 같은 프레임을 공유합니다. 비활성 필은 톤과 관계없이 침묵을 유지하므로 트랙의 절반이 켜져 있어도 읽기 쉬워 집니다.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```

## 팬이 가능한 스트립

트랙은 필에 밀착한 한 줄이고 필이 넘치면 팬합니다: 휠은 옷구리를 옷로 올리고(세로 능을 가로 축으로 변환합니다), 마우스 드래그는 팬하고, 터치 스와이프는 네이티브로 스크롤합니다. 스트립이 넘치면 호스트가 스타일할 수 있도록 `data-h-overflow` 마커를 올립니다. 컴포넌트 자체는 가장자리 페이드를 제공하지 않습니다. 누름은 포인터가 5px 벗어날 때만 팬이 되므로 단순 클릭은 여전히 토글하고, 팬이 남기는 클릭은 정확히 한 번 삼킨니다 — 드래그가 실수로 항목을 전환하는 일은 없습니다. 휴대폰에서 트랙은 줄바꿈 그룹으로 되돌아가며 거기서는 팬이 필요 없습니다.

트랙은 레인을 채우지 않고 필에 밀착하므로, 좌은 테이블 셀 안의 두 선택지 그룹은 테두리 넓은 빈 박스 대신 자기 너비만 프레임합니다. `disabled`는 all 필을 포함해 모든 필을 무효화합니다 — 비활성화된 편집기가 호스트가 거부할 전환을 제안해서는 안 됩니다.

`renderTrailing`은 필 레이블 뒤에 당신의 노드를 덧습니다 — 렌더링된 필마다 한 번 호출되고 all 필에는 `null`, 나머지에는 옵션의 `value`가 전달됩니다. 매 렌더링마다 다시 평가되므로 노드는 호스트가 지니는 상태를 따릅니다: 정렬 방향 화살표, 개수, 작은 배지.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->

## 접근성

- 트랙은 접근 가능한 이름이 `label`인 `role="group"`입니다 — 필수이며, 이름 없는 필 묶음은 무엇을 전환하는지 말하지 않기 때문입니다.
- 각 필은 네이티브 `<button type="button">`이고 `aria-pressed`를 내보내므로 켜기/끄기 상태가 색으로 추론되지 않고 알려집니다. all 필도 같은 의미의 토글이며 아무것도 선택되지 않았을 때 눌린 상태입니다.
- 모든 필은 Tab으로 도달 가능하고 Enter 또는 Space로 활성화됩니다. 트랙 자체는 포커스를 받지 않으며, 팬은 필을 탭 순서에서 제거하지 않는 포인터 제스처입니다.
- 아이콘은 레이블에 덧붙는 장식일 뿐입니다: 필의 이름은 항상 텍스트이므로 아이콘만 있는 옵션은 표현할 수 없습니다 — 모든 옵션에 `label`을 주십시오.
- `disabled`는 모든 필에 네이티브 `disabled` 쏀성을 설정하므로 탭 순서에서 빼지고 보조 기술에 사용할 수 없음을 알립니다.

## 관련 컴포넌트

- [HkCheckbox](./checkbox.md) — 저마다 캡션이 붙는 독립적 선택입니다.
- [HkRadio](./radio.md) — 짧은 목록에서 하나를 고르는 것입니다.
- [HkSwitch](./switch.md) — 폼 행의 단일 켜기/끄기입니다.
- [HkSlider](./slider.md) — 연속 트랙 위의 단일 값입니다.
- [HkSelect](./select.md) — 표면을 여는 더 긴 목록입니다.
- [HkButton](./button.md) — 상태가 아니라 동작입니다.
