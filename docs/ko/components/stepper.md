---
title: Stepper 스텝퍼
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper 스텝퍼

`Stepper`는 Rust 전용 단계 바입니다. 연결선으로 이어진 `total`개의 번호 원이 있고, 각 단계의 상태는 `current`로부터 도출됩니다. 앞선 단계는 완료로, `current`에 있는 것은 활성으로, 나머지는 아직 오지 않은 것으로 읽힙니다. 이것은 리스트가 아니라 개수입니다. 바는 레이블도, 설명도, 자체 버튼도 렌더링하지 않습니다.

이 페이지는 **레거시 마이그레이션 표면**을 문서화합니다. `Stepper`는 컴포넌트 페이지가 존재하기 전에 Rust 크레이트에 자리를 잡았고, `packages/vue/src`는 `HkStepper`를 배포하지 않습니다. 가장 가까운 Vue 컴포넌트는 `HkStepFlow`이며, 맨 바가 아니라 마법사 전체(단계 리스트와 애니메이션되는 본문 스왑)를 소유합니다. `Stepper`의 형태는 고정된 것으로 취급하십시오. 진행 표시만 필요한 새 표면은 자체 번호 행을 그리거나, 마법사가 필요할 때 Vue 스텝 플로우를 쓰십시오.

- 폐기된 형제 `Steps`도 여기서 문서화합니다. `current`, `steps` 리스트의 길이, 방향을 `Stepper`로 전달하고 그 밖의 것은 모두 버리는 얇은 별칭이며, 아래의 "Steps, 폐기된 별칭" 절에서 다룹니다.
- `Stepper`는 진행 판독값이며, 각 단계의 콘텐츠는 호스트 자신의 마크업이고, 보통 바 옆의 `Section`이나 카드입니다.
- 채워진 트랙을 가진 비율은 `ProgressBar`이고, 시퀀스 안의 위치가 아닌 한 단계의 상태는 `Badge`에 속합니다.

## 임포트

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper`는 일반 함수, `Stepper(StepperProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. `current`는 `0`, `total`은 `5`, `direction`은 `StepperDirection::Horizontal`, `class`는 `""`로 기본값이 잡힙니다. `StepperProps`는 프렐류드에 있고 `StepperDirection`은 없으므로, 그 enum을 이름으로 쓰는 호스트는 `hikari_components`에서 가져와야 합니다(`rsx!` 안에 쓴 enum 값은 임포트가 전혀 필요 없습니다). 같은 분할이 별칭에도 적용됩니다. `StepsProps`는 프렐류드에 있고 `StepData` / `StepStatus` / `StepsDirection`은 없습니다.

## 가로 바

기본 방향은 단계를 flex 행으로 배치합니다. 각 단계는 1부터 시작하는 인덱스를 담은 `div.hk-step-number`를 지니고, 마지막을 제외한 단계마다 연결선이 그려집니다. `current: 0`과 기본 `total`로는 첫 원이 활성이고 나머지 네 개는 대기입니다.

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## 현재 단계와 상태 이름

`current`는 `total` 단계 안의 0부터 시작하는 인덱스입니다. 컴포넌트의 클래스 이름은 화면과 반대로 읽힙니다. `current`보다 앞선 단계는 `hk-step-pending`을, `current`의 단계는 `hk-step-active`를, 그 뒤의 단계는 `hk-step-finished`를 얻습니다. 활성 원은 빌더 번들(`stepper.scss`, 테두리 있는 주색 원)과 컴파일된 스타일 레지스트리(`stepper.rs`, 채워진 주색 원)에서 모두 강조됩니다. 나머지 두 톤은 더 조용하므로, 원이 현재 단계의 어느 쪽에 있는지 말해 주는 것은 클래스 이름뿐입니다.

`total` 이상의 인덱스는 어느 단계에도 맞지 않으므로, 다섯 단계에 `current: 9`인 바는 `current: 5`인 것과 똑같이 보입니다. 아무것도 활성이 아니고 모든 원이 이후 상태입니다. 값을 넘기기 전에 클램프하십시오.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## 세로 바와 호스트 클래스

`direction: StepperDirection::Vertical`은 바를 열로 바꾸고 각 단계에 전체 폭 행을 주며, 연결선을 둘 사이의 선이 아니라 이전 원에서 아래로 내려가는 위치 규칙으로 그립니다. `class`는 컴포넌트 자체 클래스 뒤에 덧붙으므로 호스트가 시트를 포크하지 않고 한 인스턴스만 다시 겨냥할 수 있습니다. `style` prop은 없습니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps, 폐기된 별칭

`Steps`는 예전에 자체 단계별 데이터(`StepData`), 자체 방향 enum(`StepsDirection`), 자체 `StepStatus`를 가진 두 번째 독립 단계 바 구현이었습니다. 지금은 얇은 별칭입니다. `Stepper`를 만들어 `current`, `total: steps.len()`, 방향, `class`를 전달하고, **개수 기반 바가 표현할 수 없는 모든 것**을 무시합니다. 각 항목의 `title`, `description`, `icon`, `status`, 그리고 `StepsProps` 자체의 `style`과 `on_change`입니다. 따라서 `Steps`로 그린 바는 그 리스트의 길이를 가진 `Stepper`와 같은 그림입니다. 페이지가 원하는 레이블은 바 옆에 속합니다.

별칭과 그 두 타입 모두 `#[deprecated]` 노트를 나릅니다. `#[component]` 매크로는 함수 시그니처만 다시 내보내므로 `Steps` 자체의 노트는 rustc에 결코 도달하지 않습니다. 사용자가 보는 경고는 모든 호출이 만들어야 하는 폐기된 `StepsProps` / `StepData` / `StepsDirection` 타입에서 옵니다. 소스에 적힌 제거 조건은 아무것도 이들을 참조하지 않게 되면 이 네 항목을 없앤다는 것입니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Stepper`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**속성** — `Steps`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## 접근성

- 바는 평범한 `div`의 연속입니다. 리스트도, 그룹 역할도, 이름도 없습니다. 스크린 리더는 단계 번호를 어느 것이 현재인지에 대한 표시 없이 따로 떨어진 텍스트("1", "2", …)로 읽으므로, 위치는 호스트 자신의 텍스트로 밝혀야 합니다. 바 옆의 "Step 2 of 5: Review" 같은 줄이 이식성 있는 해법입니다.
- 바 안의 어떤 것도 포커스를 받지 않고 클릭되지 않으므로 Tab 순서에 정지점을 더하지 않고 단계로 가는 키보드 경로도 주지 않습니다. 단계 사이를 이동하는 것은 호스트의 콘텐츠이자 호스트의 관심사입니다.
- 상태는 `hk-step-*` 클래스 이름과 원의 톤으로만 전달됩니다. 완료와 예정을 구별하는 아이콘도, 시각적으로 숨긴 레이블도 없으므로 색이 유일한 채널입니다. 색조에 기대지 말고 함께 쓰는 텍스트를 명시적으로 두십시오.
- `Steps`는 `Stepper`가 렌더링하는 바로 그 바를 렌더링하므로 위의 모든 점을 그대로 물려받습니다. 받아들이는 단계별 `title` / `status`는 결코 표시되지 않으므로 의미를 나를 수도 없습니다.

## 관련 컴포넌트

- `HkStepFlow` — Vue 마법사로, 단계 리스트와 단계 사이를 바꾸는 본문입니다.
- `ProgressBar` — 채워진 트랙 하나가 번호 행보다 더 많은 것을 말해 줄 때의 비율 판독값입니다.
- `Section` — 보통 바 옆에서 단계의 콘텐츠를 담는 블록입니다.
- [Layout](./layout.md) — 단계 바가 폼 페이지를 이끌 때 쓰는 레거시 페이지 프레임입니다.
