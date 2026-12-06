---
title: 사용자 가이드 (레거시)
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide (legacy) 사용자 가이드

`UserGuide`는 Rust 크레이트의 가이드 투어 오버레이입니다. 어둡게 처리한 전체 화면 레이어와, 스크립트된 온보딩의 현재 단계(제목, 카운터, 설명, 건너뛰기 버튼, 이전 / 다음 탐색, 진행 점 행)를 보여 주는 툴팁 카드 하나로 구성됩니다. 기존 Rust 페이지가 계속 빌드되도록 유지하며, 새 표면은 대신 [StepGuide](./step-guide.md)를 사용해야 합니다.

- 이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. Rust 전용이며 Vue 쌍둥이도, 미러링된 스타일시트도, 자체 Hikari 시트도 없습니다. 그 CSS는 `display::user_guide` 안의 문자열 리터럴이고, 클래스 이름은 컴포넌트 시트가 아니라 `hikari_palette`의 `UserGuideClass`에서 옵니다.
- 어떤 것도 앵커되지 않습니다. `GuideStep.target`은 구조체에 담겨 있지만 렌더링이 **결코 읽지 않으므로**, 카드는 모서리에 `position: fixed`로 놓이고 `placement`는 화살표 장식이 어느 쪽에 놓이는지만 뒤집습니다. 요소를 가리켜야 하는 투어는 호스트 자체 팝오버와 단계 목록으로 만들어야 합니다.
- 삽화가 있는 단계의 연속은 [StepGuide](./step-guide.md)에 속합니다. 실제 `<ol>` 의미, 컨테이너 쿼리 레이아웃, 완료 체크리스트를 지니며 양쪽 모두에서 렌더링됩니다.

## 임포트

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide`는 일반 함수 `UserGuide(UserGuideProps { … })`입니다. `GuideStep`과 `GuidePlacement`는 크레이트 루트에서 옵니다(`display::user_guide`가 둘 다 재내보내고 `pub use display::*`가 끌어올립니다). `UserGuideProps`는 프렐류드에 있습니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고 기본 렌더링은 **아무것도 아님**입니다. `visible`의 기본값은 `true`이지만 `steps`의 기본값은 비어 있고, 빈 목록은 빈 vnode를 반환합니다.

## 단계, 현재 인덱스와 클램프

단계는 `{ target, title, description, placement }`입니다. 칠해지는 것은 `title`과 `description`뿐이며, `target`은 아무 효과가 없고 `placement`(`top` / `bottom` / `left` / `right`)가 배치 클래스를 고릅니다.

`current`는 평범한 `usize`이며 사용 전에 마지막 단계로 **클램프**됩니다. 단계가 셋인데 `99`를 넘기면 세 번째를 얻게 됩니다. 이 클램프가 유일한 보호이며 오류도 경고도 없습니다. 그러므로 인덱스를 소유한 호스트가 "마지막 단계"와 "범위 밖"을 구별하고 싶다면 직접 클램프해야 합니다.

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## 건너뛰기, 다음, 완료와 제어되는 인덱스

카드는 완전히 제어됩니다. 스스로 진행하는 일은 결코 없습니다. 두 버튼은 콜백을 호출할 뿐입니다.

- **다음 / 완료**는 마지막이 아닌 단계에서 `on_step_change(current + 1)`을, 마지막 단계에서 `on_finish(())`를 호출합니다. 그 마지막 단계에서 레이블이 "Finish"로 바뀌고 뒤따르던 셰브론이 사라집니다.
- **이전**은 `on_step_change(current - 1)`을 호출하며 첫 단계에서는 렌더링되지 않습니다.
- **건너뛰기**는 `skippable`(기본값 `true`)일 때 렌더링되고 조건 없이 `on_skip(())`을 호출합니다. 안내를 숨기지는 않으며, 호스트가 `visible`을 뒤집거나 언마운트해 반응합니다.

### 두 플래그가 바꾸는 것

`show_progress`(기본값 `true`)는 두 가지를 합니다. 제목 옆에 카운터(`1 / 3`)를 더하고 점 행을 렌더링합니다. 점은 단계가 둘 이상일 때만 나타납니다. `visible: false`나 빈 `steps`는 빈 vnode를 반환하므로 "숨김"과 "아직 만들어지지 않음"이 같은 DOM입니다.

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## 미러가 실제로 렌더링하는 것, 그리고 알려진 결함

출력되는 마크업은 자식 둘을 가진 단편 하나입니다. 빈 `div.hk-user-guide-overlay`와 배치 클래스를 지닌 카드 `div.hk-user-guide-container`입니다. 오버레이는 `pointer-events: none`이고 핸들러가 없으므로 페이지 위에서 아무것도 어둡게 하지 않고 클릭도 삼키지 않습니다. 장식입니다.

이 컴포넌트에 관한 네 가지는 기능이 아니라 결함으로 여기에 기록합니다. 마이그레이션하는 페이지가 그것들에 기대어 만들면 안 되기 때문입니다.

- **배치 클래스 목록이 끝에 공백 하나를 남깁니다.** `ClassesBuilder`는 `class`가 `""`일 때도 밀어 넣으므로, 컨테이너가 후행 공백이 붙은 `class="hk-user-guide-container hk-user-guide-placement-right "`로 렌더링됩니다. DOM에서는 해가 없지만, 호스트가 class 속성을 정확히 일치시킬 수 없다는 뜻입니다.
- **진행 점은 결코 둥글게 나오지 않습니다.** `.hk-user-guide-progress-dot`은 `border-radius: 50%`로 작성되었지만, 시트가 컴파일된 시트가 아니라 생 CSS 문자열이므로 출력되는 스타일에서 백분율이 사라집니다. 점은 원이 아니라 잘린 쐐기로 칠해집니다.
- **`GuidePlacement`가 스스로와 모순됩니다.** 손으로 쓴 `Default` 구현은 `Bottom`을, 파생된 기본값은 `Top`을 말합니다. `#[define_props]`는 props 구조체의 리터럴 기본값에 파생된 것을 쓰는 반면 손으로 만든 `GuideStep { ..Default::default() }`는 손으로 쓴 것을 쓰므로, 같은 단계도 어떻게 만들었느냐에 따라 위나 아래를 가리킬 수 있습니다.
- **`target`은 아무 쓸모가 없습니다.** 공개 구조체에 있고 앵커로 문서화되어 있지만 어떤 코드 경로도 읽지 않습니다. 앵커링은 호스트의 몫입니다.

`show_progress`를 `false`로 하면 "1 / 3" 카운터가 점들과 함께 사라집니다. 둘은 두 개의 스위치가 아니라 하나입니다.

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

두 번째 카드는 클램프와 호출 지점 클래스를 한 번에 보여 줍니다. `current: 5`는 마지막 단계("Then refine", "Finish", 셰브론 없음)를 렌더링하고, `skippable: false`는 건너뛰기 버튼을 없애며, 호스트 클래스는 후행 공백을 포함해 배치 클래스 뒤에 덧붙습니다.

<!-- api:start -->
## API

### Rust

**속성** — `UserGuide`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## 접근성

- 카드에는 **역할도 접근 가능한 이름도 없고** 그 안에서 하나로 묶여 낭독되는 것도 없습니다. 오버레이는 맨 `div`, 제목은 `span`, 설명은 `div`입니다. 카드에 도달한 스크린 리더는 서로 무관한 텍스트 세 덩어리를 읽습니다.
- 포커스를 가두는 것도, 카드가 나타날 때 포커스를 그 안으로 옮기는 것도 없으므로 키보드 사용자는 결코 도달하지 못할 수 있습니다. 그리고 오버레이가 `pointer-events: none`이므로 아래 페이지는 여전히 완전히 조작 가능하며, 이는 투어가 원하는 것의 정반대입니다.
- 건너뛰기 / 다음 / 완료는 보이는 텍스트가 있는 실제 `<button>` 요소이므로 유일하게 조작 가능한 부분입니다. 첫 단계에서 버튼은 건너뛰기와 다음뿐이고, 마지막에서는 건너뛰기와 완료입니다.
- 진행 점은 레이블도 `aria-current`도 없는 장식용 `div`이므로 리더는 점에서 "3단계 중 2단계"를 얻지 못합니다. 텍스트 카운터(`show_progress`)가 스크린 리더가 들을 수 있는 유일한 진행 신호입니다.
- 건너뛰기와 다음 레이블은 하드코딩된 영어 문자열("Skip", "Next", "Finish")입니다. 컴포넌트 어디에도 i18n 키가 없으므로, 지역화된 페이지는 그것을 우회해 번역하거나 교체해야 합니다.

## 관련 컴포넌트

- [StepGuide](./step-guide.md) — 대체재로, 실제 리스트 의미와 선택 사항인 완료 체크리스트를 갖춘 삽화 단계 카드이며 양쪽 모두에서 제공됩니다.
