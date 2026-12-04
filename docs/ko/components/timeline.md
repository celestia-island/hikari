---
title: Timeline 타임라인
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline 타임라인

`HkTimeline`은 디자인 시스템의 단계 스텝퍼입니다. 단계의 순서 있는 행(또는 열)로, 각 단계가 하나의 현재 키를 기준으로 완료, 활성, 대기 중 하나이고, 연결선으로 이어지며, 완료된 단계는 선택적으로 선택할 수 있습니다. 그 표시자는 위치 표시를 겸합니다. 이미 지나온 단계에는 체크를, 그 밖에는 단계 번호를 그립니다.

- 이것은 **단계** 스텝퍼이지 이벤트 피드가 아닙니다. 고정된 시퀀스를 지나는 진행을 보여 줍니다. Rust 미러의 모듈 노트도 퇴역한 `TimelineItem` 이벤트 피드 껍데기가 이 스텝퍼 표면으로 교체되었다고 기록하며 같은 말을 합니다. 날짜가 붙은 이벤트 목록을 그리던 더 오래된 집합 페이지가 이 컴포넌트가 *아닌* 모양입니다.
- `HkTimeline`은 `HkStepFlow`가 호스팅하는 헤더이기도 하므로, 바뀌는 본문을 구동하는 스텝퍼는 여기서 손으로 조립하지 말고 [StepFlow](./step-flow.md)에 속합니다. 크레이트의 별도 `Stepper`는 다른 단계 바입니다. 자체 `hk-step*` 클래스 가족을 쓰고, 단순한 `current` / `total` 쌍을 가지며 단계별 이름이 없습니다. 이것의 두 번째 이름이 아닙니다.
- 헤더는 페이지 콘텐츠 위에 놓입니다. 영역이 스크롤되는 동안 계속 보여야 하는 콘텐츠에는 핀 계약이 [ScrollPin](./scroll-pin.md)입니다.

## 임포트

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 일반 함수, `Timeline(TimelineProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고, 그러면 `current_key`가 빈 문자열로 기본값이 잡히며 어느 단계에도 맞지 않아 모든 단계가 대기로 남습니다. `currentKey`가 아무것도 가리키지 않을 때 Vue가 갖는 모양과 같습니다.

위 TSX 임포트의 두 줄은 대칭이 아니어서 한마디 붙일 만합니다. `HkTimeline`은 패키지 루트에서 재내보내지지만 단계 타입은 그렇지 않습니다. 배럴은 컴포넌트의 `default` 바인딩만 내보내므로 `TimelineStep`(과 `TimelineCollapse`)은 컴포넌트 자체 모듈 경로인 `@celestia-island/hikari/components/HkTimeline`에서 오며, 패키지의 `./components/*` 하위 경로 내보내기가 이를 감쌉니다. 루트 수준의 `import type { TimelineStep } from "@celestia-island/hikari"`는 `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`로 `vue-tsc`에서 실패합니다.

## 현재 키로부터의 상태

모든 상태는 `current_key` 하나로부터 도출됩니다. 그보다 앞선 단계는 `completed`이고 표시자에 체크를 그리고, 그에 있는 것은 `active`이며 `aria-current="step"`을 나르고, 그 뒤의 것은 `pending`이며 1부터 시작하는 인덱스를 그립니다. 마지막 단계만 `data-last`로 표시되고, 나머지 모든 단계는 뒤에 연결선을 나릅니다.

`orientation`은 같은 스텝퍼를 열로 바꿉니다. `horizontal`(기본값) 또는 `vertical`이며, 연결선은 축을 따릅니다.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## 클릭 가능한 단계

`clickable`이 있으면 완료된 단계 중 비활성이 아닌 것이 동작 가능해집니다. `data-clickable`, `role="button"`, `tabindex="0"`을 취하고, 클릭되거나 그 위에서 Enter / Space가 눌리면 자기 키를 보고합니다. 그 밖에는 아무것도 듣지 않습니다. 활성 단계와 대기 단계는 핸들러를 전혀 받지 않으므로, 스텝퍼는 사용자가 이미 끝낸 작업으로만 되돌아갈 수 있습니다. 클릭 불가능한 스텝퍼에서는 어떤 단계도 동작 가능하지 않으므로 Tab 정지점을 전혀 더하지 않습니다.

`disabled`는 단계를 숨기지 않고 그 경로에서 빼 두는 것입니다. 아래 샘플에는 아직 방문하면 안 되는 `Archive` 단계가 있어서 흐름 안에서 읽히되 클릭하면 안 됩니다. Rust 쪽은 같은 스텝퍼에 키보드용 속성을 갖춘 것이며, 스냅샷은 핸들러를 결코 발생시키지 않습니다.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## 컴팩트 창과 두 형태가 다른 점

`collapse`는 행이 호스트에 들어맞지 않을 때 스텝퍼가 무엇을 할지 정합니다. `always`는 컴팩트 창 형태(이전, 현재, 다음 단계를 세 개의 고정 칸으로, 단계를 여전히 숨기는 쪽에서는 링크 오버레이를 페이드 아웃)를 렌더링하고, `never`는 항상 전체 행을 렌더링하며, `auto`는 먼저 측정합니다. 창은 보여 줄 수 있는 것보다 단계가 많을 때만 말이 되므로, 세 단계짜리 타임라인은 그 자체로 창이고 `collapse`가 무엇을 말하든 전체 모드에 머뭅니다.

**[D]** `auto`는 두 형태가 공유할 수 없는 유일한 칼럼입니다. Vue는 `ResizeObserver` 아래에서 화면 밖 `max-content` 복제로 행의 자연 폭을 측정하며, 다시 펼쳐지기 전에 16px의 이력 현상이 있습니다. Rust 미러는 아무것도 측정하지 않습니다. `collapsed`는 호스트가 보고하는 **제어형 prop**이므로, 호스트가 그렇게 말한 뒤에야 `auto`가 창을 켭니다. **[D]** `nav_dir`(컴팩트 창이 닦고 지나가는 방향)도 인덱스 이력 대신 prop이며, `None`은 `data-dir`을 없는 채로 두므로 첫 렌더에서 아무것도 애니메이션하지 않습니다. 정확히 Vue의 계약입니다. **[D]** `TimelineStep::icon`은 두 타입 모두에 존재하지만 어느 렌더러도 결코 렌더링하지 않습니다. 타입 대칭을 위해서만 나릅니다.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"`는 창의 이식성 있는 형태입니다. 측정이 필요 없으므로 호스트가 `collapsed`를 보고하지 않아도 두 샘플이 일치합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `string` |

### Rust

**속성** — `Timeline`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## 접근성

- 활성 단계는 `aria-current="step"`을 나르며, 스크린 리더 사용자가 모든 레이블을 읽지 않고도 흐름에서 자기 위치를 잡을 수 있게 하는 것이 바로 이것입니다.
- 표시자는 `aria-hidden="true"`이고 그 안의 숫자나 체크는 장식입니다. 단계의 접근 가능한 이름은 레이블 텍스트이므로, 단계는 위치가 아니라 무엇인지로 이름 붙이십시오.
- 클릭 가능한 스텝퍼에서 완료된 단계는 `role="button"`, `tabindex="0"`, Enter / Space 처리를 취합니다. 선택할 수 없는 단계는 Tab 순서에 없으므로, 순수하게 정보용인 스텝퍼는 키보드 정지점을 전혀 더하지 않습니다.
- `disabled` 단계는 리스트에 남고 읽힐 수 있는 채로 남습니다. 숨겨지는 것이 아니라 무효이므로, 흐름의 모양이 게이트를 넘어 살아남습니다.
- 컴팩트 창에서 링크 오버레이는 `aria-hidden="true"`입니다. 세 칸은 여전히 같은 상태와 같은 `aria-current` 표식을 나르므로, 축소된 뷰가 의미를 잃지 않습니다. 화면에 없는 단계만 빠질 뿐입니다.

## 관련 컴포넌트

- [HkStepFlow](./step-flow.md) — 단계 사이를 바꾸는 본문의 헤더로서의 스텝퍼입니다.
- [Stepper](./stepper.md) — 크레이트의 다른 단계 바로, `current` / `total` 쌍 위의 번호 박스이며 단계별 이름도 선택도 없습니다.
- `HkCrossfade` — 단계 모델이 없는 뷰를 맞바꿀 때 쓰는 제자리 디졸브입니다.
- [ScrollPin](./scroll-pin.md) — 헤더를 스크롤 영역 위에 고정합니다.
- [SectionCard](./section-card.md) — 설정 페이지에서 스텝퍼가 보통 그 위에 놓이는 제목 달린 패널입니다.
