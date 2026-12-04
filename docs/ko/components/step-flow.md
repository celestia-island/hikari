---
title: StepFlow 스텝 플로우
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow 스텝 플로우

`HkStepFlow`는 여러 단계로 된 폼이나 마법사 본문의 컨테이너입니다. 현재 단계에 묶인 선택적인 단계 헤더 위로, 한 단계의 콘텐츠를 다음 단계로 방향을 인지하는 슬라이드와 함께 바꾸는 스테이지가 있습니다. 헤더는 `HkTimeline` 스텝퍼 그 자체이므로, "내가 어디에 있는가" 줄과 "그리로 돌아가기" 편의는 앱의 나머지가 쓰는 것과 조금 다른 두 번째 컴포넌트가 아니라 같은 컴포넌트에서 옵니다.

- 헤더만 필요할 때(본문이 붙지 않은 읽기 전용 진행 행이나 선택 가능한 스텝퍼)는 [HkTimeline](./timeline.md)을 쓰십시오.
- 단계 모델 없이 맞바꾸는 두 개의 콘텐츠는 `HkCrossfade`입니다. 이 컴포넌트는 스왑과 함께 헤더까지 도출하고 배치하고 애니메이션하는 쪽입니다.
- 단계를 가진 설정 대화상자는 스왑을 다시 구현하지 말고 이 컴포넌트를 조합합니다. 플로우가 시트 안에 살 때는 설정 표면들을 보십시오.

## 임포트

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수, `StepFlow(StepFlowProps { … })`입니다. 모든 prop에 Rust 기본값이 있어 `rsx!` 안에서 필수인 것은 없습니다. `steps`와 `current_key`는 Vue 쪽에서만 필수입니다(여기서는 `[]`와 `""`). `collapse`는 `auto`로 기본값이 잡히고, 본문들의 안무는 호스트가 구동합니다(마지막 절을 보십시오).

## 헤더와 스테이지

`steps`는 순서대로의 플로우(`key`, `label`, 선택적으로 `disabled`)이고 `current_key`는 무대에 오른 단계를 가리킵니다. 헤더는 그 쌍으로부터 `HkTimeline`과 똑같이 각 단계의 상태를 도출합니다. 현재보다 앞선 단계는 완료이고, 현재 단계는 활성이며 `aria-current="step"`을 지니고, 나머지는 대기입니다. `timeline_clickable`은 완료된 단계를 선택 가능하게 만들고 선택을 `update:modelValue`로 보고합니다. 사용자가 이전 단계로 되돌아가는 방식입니다.

`hide_timeline`은 헤더를 없애고 스테이지만 남깁니다. 단계가 다른 곳에서 이름 붙여지는 플로우를 위한 것입니다. `collapse`는 그대로 헤더로 전달되며, 헤더가 세 칸짜리 컴팩트 창 형태를 취하는 것은 `collapse`가 `always`일 때뿐이라는 점에 유의하십시오. `auto`는 플로우가 하지 않는 측정을 필요로 하기 때문입니다.

`direction`은 슬라이드를 구동합니다. 앞으로 이동하면 새 본문이 선행 쪽에서 밀려 들어오고, 뒤로 이동하면 후행 쪽에서 들어옵니다. TSX에서는 컴포넌트가 자체 인덱스 이력으로 이를 도출하고, Rust 미러에서는 넘기는 prop입니다. 호출할 도출 함수는 `step_flow_direction_from_keys`입니다.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

TSX 쪽은 플로우를 그것이 호스팅하는 맨 [HkTimeline](./timeline.md) 옆에 보여 줍니다. 같은 세 단계, 같은 current 키라서 플로우가 렌더링하는 헤더가 앱의 나머지가 쓰는 그 스텝퍼임이 눈에 보입니다. Rust 쪽은 두 번째 단계에 있는 플로우이고 `timeline_clickable`이 설정되어 완료된 헤더 단계가 버튼 계약을 취합니다. TSX에서 그 옆의 맨 `HkTimeline`은 플로우가 그리는 것과 같은 헤더입니다.

## 스왑: 슬라이드, 그다음 모프

단계 변경은 두 개의 연속된 창으로 재생됩니다. **슬라이드** 창에서는 옛 본문이 빠져나가고 새 본문이 들어오며, 둘 다 헤더를 함께 끌고 가고, 호스팅 시트의 높이는 고정으로 유지되도록 요청됩니다. **모프** 창에서는 옛 노드가 재활용되고 시트에 새 높이가 넘겨져 접힘(있다면)이 단독으로 훑고 지나갑니다. 두 창이 분리되어 있는 것은 의도적입니다. 동시 애니메이션 하나로는 휴대폰 GPU가 뒤처져 영역 전체가 번쩍이는 것처럼 보였습니다.

스테이지의 `data-direction`은 `forward` 또는 `back`이고, 본문 클래스들이 전환을 준비합니다(슬라이드 중 들어오는 본문에 `hk-stepflow-enter-from`, 떠나는 본문에 `hk-stepflow-leave-to`). 모션 감소와 스타일시트 없는 호스트는 둘 다 즉시 정착하며, 슬라이드도 없고 살아남을 타이머도 없습니다.

**[D]** Rust 미러는 그 안무의 순수 상태 머신이며 Vue의 타이머나 측정, ref를 하나도 유지하지 않습니다. 스왑 전체를 하나의 값으로 받습니다. `swap`(`Some(StepFlowSwap::slide(leaving_key))`가 슬라이드 창을 열고, `settle()`이 모프 창으로 넘어가며, `None`은 유휴)이고 `leaving_children`으로 떠나는 본문을 렌더링합니다. 이를 결정하는 헬퍼들은 내보내집니다 — `step_flow_begin_swap`, `step_flow_direction_from_keys`, `step_flow_bodies`, `step_flow_body_classes` — 그리고 `step_flow_is_complete` / `step_flow_completed_count`는 호스트가 그리는 마무리 편의가 무엇이든 "플로우가 끝났는가"라는 질문에 답합니다. **[D]** `data-body-id`는 Vue의 단조 증가 마운트 카운터이지만 미러에는 마운트 정체성이 없으므로, 본문의 스테이지 서수(`0`은 떠나는 본문, `1`은 현재 본문)를 나릅니다. **[D]** 측정된 높이 차이와 함께 발생하는 `hk-stepflow-swap` 커스텀 이벤트에는 Rust 대응물이 없습니다. 측정과 시트 둘 다 호스트가 소유합니다.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

Rust 쪽은 슬라이드 중간이라 무대에 두 본문을 모두 보여 줍니다. 떠나는 것이 먼저이고 `hk-stepflow-leave-to`로 준비됩니다. TSX 쪽에는 대응하는 prop이 없습니다. Vue는 두 본문을 스스로 마운트하고 퇴역시키며 창을 닫는 측정과 타이머도 함께 가지므로, 그 스테이지는 정지 상태에서만 관찰됩니다. 이 페이지에 스왑 상호작용 데모가 없는 이유도 같습니다. 보여 줄 가치가 있는 모든 상태가 전환 중간 프레임이며, 그것들을 제어하는 것이 정확히 Rust prop입니다.

## 고정 헤더와 호스트의 몫

`sticky_header`는 스크롤 호스트의 위쪽에 헤더를 고정하며 스크롤 핀 계약을 따릅니다. 헤더가 `hk-scroll-pin`, `data-side="top"`, 그리고 `bleed`(기본값) 또는 `offset`인 `data-strategy`를 취합니다. Vue는 가장 가까운 스크롤 호스트가 `data-pad-cover`를 선언하면 스스로 `offset`을 고릅니다. **[D]** Rust 미러는 그 선택을 제어형 `sticky_strategy` prop으로 받습니다.

**[D]** 스크롤 핀 스타일시트 자체는 이번 웨이브에서 미러되지 않으므로, Rust 헤더는 표식을 내보내지만 호스트가 그 레이어를 배포하지 않으면 핀은 붙지 않은 채로 동작합니다. **[D]** 포커스 처리도 호스트에 남습니다. Vue는 첫 애니메이션 프레임 전에 떠나는 본문의 포커스된 필드를 블러합니다(포커스된 input이 Android의 자동 채우기 패널을 슬라이드 내내 명멸시켰습니다). 그러면서도 변경을 이끌어 낸 타임라인 단계에는 의도적으로 포커스를 유지하는데, 그에는 `document.activeElement`와 미러가 다루지 않는 실시간 DOM 순회가 필요합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `StepFlow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## 접근성

- 헤더는 실제 `HkTimeline`입니다. 활성 단계가 `aria-current="step"`을 지니고, `timeline_clickable`이 설정되면 활성화된 모든 단계가 `role="button"`과 `tabindex="0"`을 가진 요소가 되어 Enter와 Space, 클릭에 응답합니다. 아직 완료되지 않은 단계는 Tab 순서 밖에 남으므로, 키보드 경로는 사용자가 돌아갈 수 있는 단계만 걸어 다닙니다.
- 단계 본문은 자체 랜드마크가 없는 평범한 `<div>`입니다. 변경 시 본문이 다시 마운트되므로, 플로우가 보조 기술에 중요하다면 변경을 직접 알리십시오. 헤더의 `aria-current`는 옮겨 가지만 "네 단계 중 두 번째"를 자동으로 알리는 것은 없습니다.
- Enter로 제출하는 폼으로 플로우를 만들지 마시고, Enter를 본문에 한정하십시오. 타임라인 단계는 버튼이며, 그 위의 엉뚱한 Enter는 제출이 아니라 이동을 하게 됩니다.
- 스왑은 본문에서 포커스를 빼앗습니다. Vue는 첫 애니메이션 프레임 전에 떠나는 본문의 포커스된 필드를 블러하므로, 단계 안에서 입력하던 키보드 사용자는 이동 시 그 필드를 잃습니다. 확정은 필드의 Enter에 기대지 말고 본문 자체의 버튼 안에 두고, 플로우가 계속될 때는 포커스를 의도적으로(새 단계의 첫 필드로) 옮기십시오. 모션 감소에서는 슬라이드가 제거되고 스왑이 즉시 정착하므로 그 블러만 전환으로 남습니다.
- 본문이 다시 마운트된 단계는 새 서브트리입니다. 프로그램적으로 포커스를 그 안으로 되돌린다면 슬라이드 도중이 아니라 스왑이 정착한 뒤에 하십시오.

## 관련 컴포넌트

- [HkTimeline](./timeline.md) — 이 컴포넌트가 호스팅하는 헤더이며, 바꿀 본문이 없을 때의 옳은 선택입니다.
- `HkCrossfade` — 단계 모델 없이 두 뷰를 맞바꿀 때 쓰는 제자리 디졸브입니다.
- [ScrollPin](./scroll-pin.md) — `sticky_header`가 따르는 여백 계약입니다.
- [SectionCard](./section-card.md) — 스텝 플로우가 보통 그 위에 놓이는 제목 달린 패널입니다.
