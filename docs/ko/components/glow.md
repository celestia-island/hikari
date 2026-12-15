---
title: 글로우
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow 글로우

`Glow`는 Rust 크레이트의 스포트라이트 래퍼입니다. 자식 뒤와 주위에 방사형 스포트라이트를 칠하는 `div.hk-glow-wrapper`로, 자기 안에서 포인터를 따라가며 호버, 누름, 포커스에서 강도를 높입니다. 브라우저에서는 대상별 상호작용 상태 기계가 이를 구동하고, 그 바깥에서는 래퍼만 렌더링합니다.

이 페이지는 **Rust 크레이트 고유 컴포넌트(미러 이전의 원본)**를 문서화합니다. `Glow`는 컴포넌트 페이지가 생기기 전에 Rust 크레이트에서 태어났고, 오늘날에도 살아 있는 컴포넌트 안에서 조합됩니다. 살아 있는 `Menu`는 항목과 서브메뉴 제목을 이것으로 감싸고, 살아 있는 `Sidebar`는 섹션과 항목 헤더를 이것으로 그립니다. 디자인 시스템에는 이에 대한 Vue 쌍둥이가 없습니다. `packages/vue/src`에 `HkGlow`가 없으므로 Vue 배럴의 어떤 것도 이를 내보내지 않고, 이 선반의 다른 페이지들이 설명하는 공유 스타일시트 미러도 여기에는 대응물이 없습니다. 이 컴포넌트를 문서화하는 이유는 그 호출자들과, 이미 버튼과 입력을 이것으로 감싼 Rust 호스트가 계속 동작하게 하기 위해서입니다. 그 모양을 동결된 것으로 다루고, 새 표면에서 새로운 강조를 위한 집안 패턴으로 삼지 마십시오.

- 새 작업에서는 상태와 색을 직접 소유하는 컴포넌트로 강조를 표현하십시오. `Button` 변형, `Badge`, `Card` 테두리입니다. 포인터를 따라가는 글로우는, 그것 없이도 이미 읽혀야 하는 컨트롤 **위에 얹는** 장식입니다.
- 이 래퍼는 버튼이 아니라 버튼을 감쌉니다. 키보드와 포인터 의미론은 여전히 전적으로 자식에게 속하며, 호버에서 이 컴포넌트가 더하는 시각적 피드백은 아래의 포커스 상태 말고는 자신만의 키보드 대응물이 없습니다.
- 스스로 움직이는 글로우("라이브" 또는 "주의" 표시)가 `preset`의 용도이고, 결코 애니메이션되지 않는 정적 강조는 이 컴포넌트가 전혀 필요 없습니다.

## 임포트

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow`는 평범한 함수 `Glow(GlowProps { … })`이고, `rsx!` 안에서 모든 prop을 생략할 수 있습니다. `blur`는 `GlowBlur::Medium`, `color`는 `GlowColor::Ghost`, `intensity`는 `GlowIntensity::Soft`, `preset`은 `GlowPreset::None`, `transition_duration`은 `"100"`, `class`는 `""`가 기본값입니다. `GlowProps`는 프렐류드에 있습니다. 네 가지 열거형은 없지만, `rsx!` 안에 쓴 열거형 값은 임포트가 전혀 필요 없습니다.

크레이트는 오래된 코드를 위해 이 컴포넌트를 세 가지 별칭으로도 재내보냅니다. `Acrylic`(컴포넌트), `AcrylicBlur`(`GlowBlur`), `AcrylicMode`(`GlowColor`)입니다. 같은 항목이므로 페이지는 어느 표기든 볼 수 있습니다.

## 블러, 색, 강도

세 가지 클래스 축과 하나의 인라인 색입니다.

- `blur` — `None` / `Light` / `Medium` / `Heavy`이며, `hk-glow-blur-none` … `hk-glow-blur-heavy`로 기록됩니다. `glow.scss`에는 이 네 클래스를 겨냥하는 규칙이 없어 지금은 아무것도 그리지 않습니다. 퍼짐은 intensity 클래스가 맡습니다.
- `intensity` — `Dim` / `Soft` / `Bright`이며, `hk-glow-dim` / `-soft` / `-bright`로 기록됩니다. 이것들이 기본 불투명도와 스포트라이트의 퍼짐을 정합니다(`0.15` / `0.30` / `0.50`, 퍼짐은 `2.4` / `1.6` / `1.3`).
- `color` — 스포트라이트의 잉크로, CSS 변수 참조(`--hi-glow-button-primary`, …; `Ghost`는 `--hi-ghost-glow`로 대체)로 사용자 지정 속성에 해석됩니다. 이 값은 시트가 `--hi-glow-color`로 소비하며 **오직** 브라우저 빌드에만 존재합니다.

`block`은 래퍼를 인라인 플렉스 형태에서 `hk-glow-wrapper-block`(전체 폭 열, 카드와 패널용)으로 바꾸고, `class`는 팔레트 클래스 뒤에 그대로 덧붙으며, `transition_duration`은 받은 그대로 렌더링되는 문자열입니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

그 세 스냅숏은 클래스 목록만 다르고, 스포트라이트 자체는 모두에서 보이지 않습니다. 래퍼는 `::before` 의사 요소로 글로우를 칠하는데, 그 불투명도가 `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`이고, **시트의 어떤 규칙도 `--glow-intensity-scale`에 0이 아닌 기본값을 주지 않습니다**. 래퍼는 `0`을 선언하고, 상호작용 코드(또는 자체 키프레임을 가진 프리셋 클래스)만이 이를 올립니다. 색, 블러, 강도 클래스는 모두 정지 프레임에 있지만, 무언가 애니메이션하기 전까지는 아무것도 빛나지 않습니다. 상호작용이 없는 헤드리스 Chrome에서 렌더링하면, 위의 세 래퍼 모두 스포트라이트 없이 맨 버튼(`Save`, `Publish`, `Delete`)만 보여 줍니다.

## 브라우저 전용 절반: 포인터 추적과 프리셋

래퍼는 빌드에 따라 다르게 렌더링됩니다. 브라우저(`wasm32`)에서는 초기 인라인 스타일 — `--glow-x: 50%`, `--glow-y: 50%`, 색, `--glow-intensity-scale: 0`, `--glow-spread-scale: 1.0` — 을 쓰고, 스포트라이트를 포인터 위치로 옮기고 강도를 구동하는 다섯 개의 마우스 핸들러를 붙입니다. 진입 시 `0.5`, 누름 시 `1.0`, 이탈 시 `0`, 그리고 놓을 때 상호작용 상태에서 복원입니다. 그 밖의 모든 대상(서버 렌더링, 네이티브 셸, 문서 스냅숏)에서는 인라인 스타일도 핸들러도 없이 맨 `div.hk-glow-wrapper`를 렌더링합니다.

`active_intensity`는 props 구조체에 선언되어 있지만 **컴포넌트가 결코 읽지 않습니다**. 상태 기계의 상태별 목표값은 브라우저 빌드에 하드코딩되어 있습니다. 다른 활성 강도가 필요한 호스트는 오늘날 그것을 위한 prop이 없습니다.

`preset`은 래퍼에 클래스로 연속 애니메이션을 더합니다.

- `Pulse` — `0.5`와 `1.0` 강도 사이를 오가는 2초 심장 박동입니다.
- `Breathe` — `0.3`과 `1.0` 사이를 오가는 4초의 느린 변화입니다.
- `Shimmer` — 요소 주위를 도는 3초의 빛점입니다.

셋 다 **포인터가 요소 위에 있는 동안 일시 정지**하므로(래퍼의 `:has(:hover)` / `:has(:active)`), 프리셋이 포인터가 구동하는 강도와 결코 충돌하지 않습니다. `GlowPreset::None`이 기본값이며 클래스를 전혀 쓰지 않습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

프리셋 클래스는 클래스 목록에 있고(`pulse` / `shimmer`, 컴포넌트가 그대로 씀), 키프레임은 시트에 있으므로, 정지 프레임은 애니메이션이 첫 프레임에서 멈춘 모습입니다. `0%` 키프레임으로, `pulse`는 절반 강도에, `breathe`는 3분의 1 미만에 있습니다. 그것이 스냅숏의 정직한 그림입니다. 클래스와 키프레임은 다 있고, 키프레임 사이의 훑기는 없습니다.

## 왜 Rust 크레이트 고유로 남는가, 그리고 대신 무엇을 할 것인가

Rust 크레이트 고유로 남는다는 것이 무엇을 의미하는지, 한 목록으로 정리하면 다음과 같습니다.

- **시각 효과가 wasm 전용 코드 경로에 쪼개져 있습니다.** 스포트라이트의 색(인라인 `--hi-glow-color`), 포인터 위치, 강도는 모두 `wasm32` 빌드가 씁니다. 그 밖의 모든 대상은 래퍼의 클래스 목록만 렌더링하므로, 서버 렌더링 페이지, 네이티브 임베드, 문서 스냅숏은 효과가 아니라 효과의 껍데기를 얻습니다. 어떤 대체물이든 강조를 CSS에 두어야 합니다.
- **상태는 래퍼가 아니라 자식의 것입니다.** 강도는 래퍼의 마우스 이벤트가 구동합니다. 시트는 한때 글로우 래퍼 안에서 자식을 우회해 버튼의 호버 `translateY`와 `focus-visible` / `active` 상자 그림자를 제거했지만, 그 규칙들은 버튼이 더 이상 내보내지 않는 `.hk-button`을 겨냥했고(살아 있는 것은 `hk-btn`) 아무것도 일치하지 않아 삭제되었습니다. 자식 자신의 피드백을 무력화하여 구현한 강조는 자식의 변형에 속합니다.
- **`transition_duration`에는 CSS 대응물이 없습니다.** props 구조체에 실려 있지만 시트에서 아무것도 소비하지 않으며, 시트의 전환은 `100ms`로 고정되어 있습니다. 더 긴 값을 넘긴 호스트도 여전히 `100ms`를 얻습니다.
- **상시 강조**에는 `Button` 변형이나 카드 자체의 표면을 쓰십시오. **라이브 표시**(진행 중인 동기화, 연결된 소켓)에는 컨트롤을 감싼 글로우 대신 상태 컴포넌트 자체의 맥동 점을 쓰십시오. 그러면 그 상태가 보조 기술을 위해 DOM에도 존재합니다.

<!-- api:start -->
## API

### Rust

**속성** — `Glow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## 접근성

- 글로우는 **장식일 뿐 그 외 아무것도 아닙니다**. `pointer-events: none`인 `::before`이고, 텍스트도, 역할도, 상태 속성도, `aria-*`도 없습니다. 아무것도 알려지지 않고, 아무것도 이것에 의존하지 않습니다. 스포트라이트를 볼 수 없는 독자는 정보를 잃지 않습니다.
- 포커스는 래퍼가 아니라 **자식**이 처리합니다. 시트는 자식 버튼의 `focus-visible` 상자 그림자를 억제한 적이 없습니다(그 규칙은 은퇴한 `.hk-button` 접두사를 겨냥했고 아무것도 일치하지 않았습니다). 그래서 버튼은 자기 포커스 링을 유지합니다. 감싸는 모든 컨트롤에서 포커스 가시성을 확인하십시오. 글로우 자체의 `overflow: visible`이 우연히 덮는 `focus-visible` 외곽선은 실제 회귀입니다.
- 호버와 누름은 강도를 올리며, 둘 다 키보드 대응물이 없습니다. 이 상호작용은 구조적으로 포인터 전용입니다. "글로우에 호버"를 정보를 드러내는 유일한 방법으로 만들지 마십시오.
- 프리셋은 연속으로 애니메이션하고 호버 / 누름에서만 멈춥니다. **시트에는 프리셋에 대한 `prefers-reduced-motion` 규칙이 없습니다.** 동작 줄이기 환경에서 `Pulse` / `Breathe` / `Shimmer`를 제공하는 호스트는 스스로 클래스를 억제해야 합니다.
- 세 프리셋은 모두 컨트롤을 감싼 래퍼의 지속 애니메이션입니다. 스크린 리더 사용자는 영향을 받지 않지만, 전정 감각이 민감한 독자는 영향을 받으며, 그래서 위의 선택 해제가 중요합니다.

## 관련 컴포넌트

- [Crossfade](./crossfade.md) — Rust로 미러링된 불투명도 교환으로, 글로우 같은 페이드가 실제로는 콘텐츠 교체에 관한 것일 때 사용합니다.
- [PaneHolder](./pane-holder.md) — 인스턴스가 지속되는 컨테이너 위의 미러링된 나타나기 애니메이션입니다.
- [ListTransition](./list-transition.md) — 하나의 강조된 컨트롤이 아니라 행을 위한, 미러링된 리스트 안무입니다.
