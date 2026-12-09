---
title: 태그 (Rust 버전)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust) 태그 (Rust 버전)

`Tag`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)입니다: Rust 크레이트의 원래 칩으로, 팔레트의 `TagClass` 유틸리티에서 클래스를 가져오고 `closable`이 설정되면 12px 닫기 글리프를 가진 맨 `<button>`을 렌더링하는 `<span>`입니다. 기존 Rust 페이지가 계속 빌드되게 유지하며, 새 코드는 Vue 칩인 [HkTag](./tag.md)를 선호해야 합니다.

- 이름을 공유하는데도 둘은 서로의 미러가 **아닙니다**. `HkTag`는 자체 스타일시트와 ×를 위한 표준 16px 아이콘 버튼을 갖춘 Vue 전용 컴포넌트이고, `Tag`는 `hi-*`에서 파생된 클래스와 맞춤형 닫기 버튼을 갖춘 이 Rust 컴포넌트입니다. 두 언어에서 같은 이름은 서로 다른 두 컴포넌트를 뜻합니다.
- 이미 이 형태를 렌더링하는 Rust 페이지를 마이그레이션하는 동안에는 이것을 사용하고, 그 페이지가 Vue 면을 갖게 되면 Vue 칩의 문법으로 옮기십시오.
- 결코 해제되지 않는 정적 레이블은 [Badge](./badge.md)입니다 — 같은 톤 계열에 닫기 동작이 없습니다.

## 임포트

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

Rust 형태는 평범한 함수 `Tag(TagProps { … })`입니다. `rsx!` 안에서 톤, 닫기 플래그, class, style 모두 기본값이 있으며, 아래 예제들은 모든 칩에서 톤을 명시적으로 설정합니다 — 컴포넌트 자체의 기본값은 `TagVariant::Default`입니다.

## 변형

여섯 가지 톤이 있습니다: `Default`, `Primary`, `Success`, `Warning`, `Danger`, `Info`로, 팔레트의 `TagClass` 변형에 대응됩니다. 클래스 목록은 레이아웃 유틸리티도 함께 가져오므로 — inline-flex, 중앙 정렬, 작은 간격 — 칩은 하나의 엘리먼트로 된 조합이 되고 호스트가 클래스를 추가할 필요가 없습니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## 선행 글리프와 호스트 클래스

칩의 내용은 기본 슬롯이므로, 글리프도 그저 또 다른 자식입니다 — 크레이트 자체의 `Icon`을 12px로 텍스트 앞에 둡니다. `class`는 컴포넌트 자체 클래스 뒤에 덧붙여지고 `style`은 같은 `<span>`에 적용됩니다. 둘 다 새 컴포넌트 없이 일회성 틴트나 여백이 필요한 호스트를 위한 탈출구입니다.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## 닫기 가능

`closable`은 크레이트의 `MdiIcon::Close` 글리프를 담은 `<button class="hk-tag-close hk-icon-button-16">`를 덧붙입니다. 글리프 자체는 크기를 갖지 않습니다. 이 컨트롤은 표준 16px 아이콘 버튼 단계이므로 박스와 글리프가 모두 그 패밀리의 사다리(`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`, 현재 12px)에서 정해지고, 사다리를 다시 조율하는 테마를 따라갑니다. 이 버튼에는 텍스트도 접근 가능한 이름도 없으며, `Tag`는 이를 줄 prop을 제공하지 않습니다 — 그려지는 닫기는 맨 글리프 버튼입니다. 누르면 `on_close`가 호출되고, 칩은 스스로를 제거하지 않으므로 호스트가 목록을 소유합니다.

핸들러는 클로저로 이동되기 전에 복제됩니다. 클로저가 `Fn`이고 필드가 그 안에서 차용되기 때문입니다 — 스냅샷은 버튼을 누를 수 없으므로, 샘플은 연결만 보여 줍니다.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**속성** — `Tag`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 참고

- 닫기 글리프는 크레이트의 `Icon`이 그리며 `aria-hidden`으로 표시되지 않습니다. 그것이 들어 있는 버튼도 이름을 지니지 않습니다. 실제로는 ×를 포인터 전용으로 취급하고, 둘러싼 행에 같은 동작으로 가는 키보드 경로를 마련하십시오.
- 칩의 클래스는 컴포넌트 스타일시트가 아니라 팔레트의 유틸리티 빌더에서 오므로, `.hk-tag*` 규칙을 덮어쓰는 테마가 Vue 칩에 닿는 방식으로 이것에 닿지 못할 수 있습니다.
- `style`은 `<span>`에 그대로 기록되며, 인라인 스타일이 자연스러운 곳에서만 클래스에서 파생된 규칙을 이깁니다 — 칩을 다시 칠해야 하는 호스트는 규칙 전체가 아니라 색 속성을 씁니다.
- Vue 칩 [HkTag](./tag.md)는 새 표면에 선호되는 표기입니다: 표준 아이콘 버튼 ×, `closeLabel`, 그리고 이 컴포넌트에 없는 `hk-tag-<size>` 단계를 제공합니다.

## 접근성

- 칩은 `<span>`이며 포커스할 수 없습니다. 도달 가능한 것은 닫기 버튼뿐이며, 그것은 실제 `<button>`이므로 Enter와 Space로 활성화됩니다.
- 닫기 버튼에는 접근 가능한 이름이 없습니다. 이름 없는 버튼으로 안내되므로, 스크린 리더 사용자는 그것이 어느 칩에 속하는지 알 수 없습니다. 제거가 중요하다면 칩 바깥에서 이를 드러내십시오.
- 톤은 시각적일 뿐이며 — 의미는 텍스트가 전달합니다.

## 관련 컴포넌트

- [HkTag](./tag.md) — 같은 이름의 Vue 칩으로, 선호되는 표기이며 이 컴포넌트의 미러가 아닙니다.
- [Badge](./badge.md) — 정적인 톤 레이블입니다.
- [HkCornerBadge](./corner-badge.md) — 다른 엘리먼트의 모서리에 고정된 표시입니다.
