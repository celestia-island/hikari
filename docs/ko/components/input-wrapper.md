---
title: InputWrapper 입력 래퍼
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper 입력 래퍼

`InputWrapper`는 레거시 마이그레이션 표면입니다: 호출자 자신의 입력 엘리먼트를 왼쪽과 오른쪽의 아이콘 어포던스 클러스터 사이에 배치하는 테두리 필드 셸입니다. 값도, 레이블도, 검증 상태도 소유하지 않습니다 — 박스와 두 쪽 클러스터, 그리고 버스 상태를 따라가는 하이라이트만 그립니다. 이들은 기존 페이지를 위해 유지되는 레거시 마이그레이션 표면입니다. 새 코드는 [Input](./input.md)을 선호해야 하며, 그 박스, 캡션, 힌트, 오류 줄, affix 슬롯이 현재 시트로 같은 영역을 덮습니다.

- 이미 이런 방식으로 필드를 구성한 페이지를 마이그레이션하는 동안에 쓰십시오: 래퍼는 임의의 `input` 엘리먼트와 양쪽의 아이콘 버튼 및 맨 글리프의 어떤 조합이든 받습니다.
- 오늘 새로 만드는 필드에는 [Input](./input.md)을, 숫자 필드에는 같은 후미 단계 열을 가진 [NumberInput](./number-input.md)을 쓰십시오.
- 하이라이트는 상태 기계가 아니라 프리셋 묶음입니다: `glow`, `glow_blur`, `glow_intensity`, `glow_color`는 렌더 시에 고정됩니다.

## 임포트

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

Rust 형태는 평범한 함수 `InputWrapper(InputWrapperProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며 생략된 prop은 기본값을 취합니다. 아래 예제는 이 페이지가 방금 보여 준 임포트를 생략합니다.

## 크기와 상태

`size`는 박스 단계(`InputWrapperSize::Small`, `Medium` — 기본값 —, `Large`)와 그에 따라 글리프 버튼의 박스를 24, 32, 40 픽셀로 설정합니다. `disabled`는 래퍼의 비활성화 마커를 덧하고, 색을 흐리게 하며, 내부의 모든 글리프 버튼을 비활성화합니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## 사이드 클러스터

`left`와 `right`는 `InputWrapperItem` 리스트입니다. 각 항목은 다음 중 하나입니다:

- `InputWrapperItem::icon(icon)` — 평범한 글리프 표시이며, 항상 기본 하이라이트를 가진 비활성화된 아이콘 버튼으로 렌더링됩니다.
- `InputWrapperItem::button(icon, on_click)` — 활성 아이콘 버튼입니다. `button_with_color`는 잉크를 더하고 `button_disabled`는 죽은 상태로 렌더링합니다.
- `InputWrapperItem::custom(element)` — 텍스트 접두사나 배지 같은, 자신의 임의의 노드입니다.

항목은 순서를 유지하며, 클러스터는 내용이 있을 때만 렌더링됩니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## 하이라이트

기본적으로 박스는 호스트의 기본 하이라이트를 가집니다(`glow: true`). `glow: false`로 두면 그것을 제거하고 평범한 테두리 박스만 남습니다. 그렇지 않으면 `glow_blur`, `glow_intensity`, `glow_color`가 프리셋을 고릅니다. `class`와 `style`은 고정 클래스 가족 뒤에 박스 자체에 적용됩니다.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `InputWrapper`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## 주의

- 래퍼는 필드가 아니라 셸입니다: 값을 보관하지 않고, 변경을 발생시키지 않으며, 아무것도 검증하지 않습니다. 필드가 보여 주는 상태는 모두 `input`으로 전달한 엘리먼트 안에 있어야 합니다.
- 모든 항목은 아이콘 버튼으로 렌더링됩니다. `icon` 항목도 포함되며, 항상 비활성화되어 표시 전용 글리프로 읽힙니다.
- `disabled`는 전파됩니다: 래퍼가 자신을 표시하고 렌더링하는 각 글리프 버튼을 비활성화합니다. 전달한 `input` 엘리먼트는 직접 비활성화해야 합니다.
- `custom` 항목은 그대로 삽입되며 래퍼의 버튼 의미로나 크기 족정에 가담하지 않습니다.
- 예제는 스타일이 없는 자신의 `<input>`을 전달합니다: 래퍼는 넘겨받은 엘리먼트에 스타일을 입히지 않습니다.

## 접근성

- 래퍼는 자체적으로 의미를 더하지 않습니다. 필드의 접근 가능한 이름은 전달한 엘리먼트에서이거나 래퍼 밖의 캡션에서 오야 합니다.
- 아이콘 버튼에는 이름이 필요합니다: 이 표면은 글리프 버튼을 `aria-label` 없이 렌더링하므로, 스크린 리더에 의존하는 호스트는 자신의 동작을 명시적 레이블을 가진 `custom` 항목으로 감싸거나 [Input](./input.md)의 affix 슬롯으로 이동해야 합니다.
- `icon` 항목은 비활성화된 버튼입니다 — 버튼 역할을 가진 장식이므로 의미에서 빼두십시오. 진짜로 상호작용하지 않는 글리프는 `custom` 엘리먼트를 선호하십시오.
- 래퍼의 `disabled`는 박스를 흐리게 하지만 글리프 버튼에게만 미컩니다. 전달한 `input`은 직접 비활성화하지 않는 한 자신의 활성 상태를 유지합니다.

## 관련 컴포넌트

- [Input](./input.md) — 현재의 텍스트 필드입니다: 박스, 캡션, 힌트, 오류 줄, affix 슬롯.
- [NumberInput](./number-input.md) — 후미 단계 열이 붙은 숫자 필드입니다.
- [SearchInput](./search-input.md) — 바로 그 검색 필드입니다.
