---
title: 테마 데코
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor 테마 데코

`HkThemeDecor`는 데코 **슬롯**을 주변 테마에 대고 해석해 그 테마(또는 `"*"` 대체값, 또는 hikari의 내장 바닥)가 그 슬롯에 등록한 것을 렌더링하며 그 이상은 하지 않습니다. 계약 전체가 *배치가 아니라 콘텐츠*입니다. **래퍼 요소를 렌더링하지 않으므로**(해석된 컴포넌트의 루트가 곧 레이아웃이 보는 노드입니다) 스스로 `position`을 설정하는 일도 없습니다.

- 페이지에 테마가 결정할 구멍이 있을 때 사용하십시오. 바닥 영역의 상태 트레이, 섹션 플레이스홀더, 배경 등이 그렇습니다. 테마가 각 테마의 위젯을 호스트가 임포트하지 않고도 그 구멍을 채울 수 있습니다.
- `size`는 `size` prop을 선언한 데코에만 전달됩니다. 사다리는 계약의 것(`xs` / `sm` / `md` / `lg`)이고, 기본 테마의 트레이는 `sm` / `md` / `lg`만 구현합니다.
- 등록되지 않은 슬롯은 아무것도 렌더링하지 않습니다. 플레이스홀더도 없고 예외도 없습니다. "이 테마에는 트레이가 없다"는 정당한 상태이며 조용한 상태입니다. 다만 hikari의 내장 바닥은 `placeholder.screen`, `placeholder.section`, `empty`, `divider`, `emergency.icon`(긴급 배너의 글리프 — [EmergencyAlert](./emergency-alert.md))을 등록합니다. 또한 배너는 이 글리프를 폴백으로 그리므로 `initTheme()` 없이도 나타납니다.
- 페이지를 덮는 배경화면은 [WallpaperBackdrop](./wallpaper-backdrop.md)이며, 호스트가 `backdrop` 슬롯에 등록하는 컴포넌트가 바로 그것입니다.

## 임포트

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```

Rust의 `ThemeDecor`는 크레이트 루트가 아니라 **`theme::`**에 있으므로 프렐류드에서 맨 이름을 쓸 수 없습니다. `rsx! { ThemeDecor { … } }`만 쓰면 ``cannot find function `ThemeDecor` in this scope``(E0425)로 실패합니다. 이 트리에서 네 가지 표기를 컴파일해 보았습니다.

| 표기 | 결과 |
| --- | --- |
| 크레이트/prelude glob만 있을 때 `rsx! { ThemeDecor { … } }` | **실패** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **실패** — `error: unexpected token`(`rsx!` 태그는 식별자이지 경로가 아닙니다) |
| `use hikari_components::theme::ThemeDecor;` 다음 `rsx! { ThemeDecor { … } }` | **컴파일됨** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};` 다음 맨 태그 | **컴파일됨** |

동작하는 두 형태 모두 `rsx!` 식 **앞에**, 같은 블록 안에 놓인 이름 있는 임포트입니다. 아래 예제들이 쓰는 서브트리 형태(`theme::theme_decor::…`)는 두 항목이 실제로 사는 모듈이며 `ThemeDecorRecord`도 함께 가져오기 때문에 고른 것입니다.

## 레코드, 해석 순서와 `render`가 받는 것

Rust 쪽에서 등록은 `ThemeDecorRecord`입니다. 호스트가 레지스트리를 소유하고 이를 prop으로 넘기므로 컴포넌트 자체는 순수합니다.

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```

해석은 세 단계 사다리이고 각 단계는 서로 구분됩니다. **정확히 일치하는** 테마 id가 먼저, 그다음 `"*"` 와일드카드, 마지막으로 `builtin` 바닥입니다. 슬롯에 아무것도 없으면 아무것도 해석되지 않습니다. `render`는 `Callback<Option<String>, Element>`이며 **실효 전달 크기**를 받고, prop 조립(등록된 기본값과 호스트의 재정의를 병합)은 그 안에서 일어납니다. 이로써 Vue의 우선순위 규칙, 즉 "명시적 `size`는 대상이 그것을 선언했을 때만 적용된다"가 유지됩니다.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

두 번째 데코는 와일드카드 단계가 하는 일입니다. `theme_id: "day"`는 정확히 일치하는 레코드가 없으므로 `"*"` 플레이스홀더가 대신 해석됩니다. 이 레코드의 `declares_size`는 `false`이며, 그래서 버려진 호스트의 `size`가 DOM 노드에 새지 않습니다.

## 크기, 재정의와 두 개의 반응 축

Vue의 `decorProps`는 등록된 기본값을 이기는 호스트 재정의입니다. 이들이 `size`와 상호작용하는 방식은 대상에 달려 있습니다. 데코가 `size` prop을 **선언하면** 명시적 `size`가 이기고 `decorProps.size`는 무시됩니다. 선언하지 **않으면** 명시적 `size`는 버려지고 `decorProps`가 그대로 전달되므로, `decorProps` 안의 `size` 키는 prop과 달리 Vue 속성 폴스루를 통해 대상의 DOM 노드에 붙습니다. Rust 미러도 같은 우선순위를 지키며, 레코드의 `declares_size`가 Vue의 내성 검사(`declaresSize`)를 대신합니다.

Vue에서는 해석이 두 축 모두에서 반응적입니다. `useTheme().currentTheme`을 바꾸면 그 자리에서 다시 해석되고, 첫 렌더링 이후에 도착한 등록도(`themeDecorVersion`) 다시 해석됩니다. 요소가 다시 마운트되는 것은 새 테마가 다른 컴포넌트로 해석될 때뿐이며, 이는 Vue 자체의 vnode 타입 규칙이지 이 컴포넌트가 더하는 것이 아닙니다.

**[D]** Rust 미러에는 반응성이 전혀 없습니다. 테마 전환이나 늦은 등록이 다시 해석되는 것은 **호스트가 새 props로 다시 렌더링하기 때문**입니다. 이것이 문서화된 델타이며, 그 이유로 레지스트리는 이쪽에서 명시적 prop입니다.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```

두 번째 카드는 빈 슬롯 계약을 한 줄로 보여 줍니다. 슬롯이 아무것도 해석하지 않고 컴포넌트가 빈 vnode를 반환하므로, 그리드 행은 구멍을 남기는 대신 접힙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**속성** — `ThemeDecor`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->

## 접근성

- 컴포넌트는 자체 요소를 렌더링하지 않으므로 역할, 이름, 랜드마크를 기여하지 않습니다. 해석된 데코가 무엇이든 보조 기술이 보는 것은 그것입니다. 접근 가능한 이름이 필요한 데코는 스스로 이름을 지녀야 합니다.
- 등록되지 않은 슬롯은 아무것도 렌더링하지 않습니다. 알릴 "빈 트레이" 플레이스홀더도, 잡을 오류도 없습니다. 다른 것을 보여 줘야 하는 호스트는 `fallback` 컴포넌트를 HkThemeDecor에 넘깁니다. 아무것도 등록되지 않았을 때 슬롯 안에 그것이 렌더링됩니다(긴급 배너는 바닥 글리프로 이렇게 합니다).
- `size`는 그 prop을 선언한 데코에만 전달되므로, 잘못 크기가 지정된 데코가 DOM 노드에 엉뚱한 `size="md"` 속성을 남기지 않습니다. 전달 규칙이 사 가는 접근성 관련 이득이 바로 이것입니다.
- `backdrop` 슬롯은 [WallpaperBackdrop](./wallpaper-backdrop.md)이 등록하는 자리이며, 그 컴포넌트는 자기 루트를 `aria-hidden="true"`로 표시합니다. 다른 슬롯에 등록된 데코를 숨길지 이름을 줄지는 호스트의 책임입니다.
- `backdrop` 슬롯에 등록되는 데코는 뷰포트 고정 레이어이므로 변형되거나 필터가 걸린 조상 안에 마운트하면 안 됩니다.

## 관련 컴포넌트

- [WallpaperBackdrop](./wallpaper-backdrop.md) — `backdrop` 슬롯에 기본 제공되는 설치자이며, hikari가 호스트의 명시적 등록을 기대하는 유일한 데코입니다.
