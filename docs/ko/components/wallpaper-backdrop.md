---
title: 배경화면 백드롭
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop 배경화면 백드롭

`HkWallpaperBackdrop`은 배경화면 스택의 **페이지를 덮는 표면**입니다. `z-index: -1`인 고정된 뷰포트 크기 레이어 하나와 그 안의 아트 레이어 하나(`<img>`, `<video>` 또는 `<canvas>`, 배경화면 상태가 고릅니다)로 구성됩니다. `HkThemeDecor`의 `backdrop` 슬롯에 등록하도록 설계되어 있어, 호스트가 이 컴포넌트를 모든 레이아웃에 배선하지 않고도 테마 배경화면을 얻습니다.

- **루트가 단색 바닥입니다.** 루트는 `rgb(var(--color-background))`를 칠하며, 이는 "단색"이 늘 뜻해 온 것, 즉 배경화면 색이 아니라 페이지 배경이 보이는 상태입니다. 이미지, 비디오, 파이프라인 모드는 이 위에 자기 레이어를 마운트합니다.
- 페이지 전역에 관한 것은 모두 호스트에 남습니다. `body { background-image }`, 페이지 색조 스크림, `html[data-wallpaper-art]`는 이 컴포넌트가 쓰지 않습니다. 대신 자기 루트에 `data-hk-wallpaper-art="true"`를 노출하고 호스트가 그것으로 스크림을 게이트합니다.
- 역할이 다른 장식용 테마 위젯은 [ThemeDecor](./theme-decor.md)이고, 전체 페이지 브랜딩 상태는 [Splash](./splash.md)입니다.

## 임포트

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

Rust의 `WallpaperBackdrop`은 **`theme::`**에 있으므로 크레이트 글롭에 맨 이름이 없습니다. 이 트리에서 네 가지 표기를 컴파일해 보았습니다.

| 표기 | 결과 |
| --- | --- |
| 크레이트/prelude glob만 있을 때 `rsx! { WallpaperBackdrop { … } }` | **실패** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope`(그리고 `WallpaperSourceKind`에 대해 `E0433`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **실패** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` 다음 맨 태그 | **컴파일됨** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` 다음 맨 태그 | **컴파일됨** |

테마 미러의 `*Props` 구조체는 프렐류드에 있으므로, 이름 있는 임포트는 함수와 그것이 받는 열거형만 덮으면 됩니다.

## 모드 사다리와 성능 저하 방식

Vue 형태는 모든 것을 `useWallpaper()`에서 도출합니다. Rust 형태는 **제어식**이며 같은 결정이 props로 도착하므로, 사다리가 순수하고 DOM 없이도 검증할 수 있습니다. 요청 모드는 다음 순서입니다.

1. `isSolid` → **solid**.
2. 파이프라인 **이고** 프리셋 id가 있음 → **pipeline**.
3. 비디오 **이고** 비어 있지 않은 미디어 url이 있음 → **video**.
4. 비어 있지 않은 미디어 url이 있음 → **image**.
5. 그 밖 → **solid**.

### 유일한 후퇴 규칙

그다음 실효 모드에 후퇴 규칙 하나가 적용됩니다. **pipeline** 요청은 동작 줄이기 상태이거나 부착에 실패한 뒤에는 **solid**로 성능 저하되며, "빈 캔버스"로 가는 일은 없습니다. Vue 쪽에서 동작 줄이기는 컴포넌트 자체의 `useMediaQuery` 구독이고(부착을 후퇴시키는 것이 실제로 `onFrame` 루프를 멈춥니다), Rust 쪽에서는 두 게이트가 모두 props(`reduce_motion`, `pipeline_stood_down`)입니다.

모드가 정해지면 루트는 여전히 단색 바닥을 칠하고, 게이트 속성 `data-hk-wallpaper-art`는 solid가 아닌 모든 경우 `"true"`입니다. 호스트의 페이지 스크림이 이것을 키로 삼습니다.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

위 TSX 카드의 프리뷰는 의도적으로 비어 있습니다. Vue 루트가 `position: fixed; inset: 0; z-index: -1`이므로 문서 예제 안에서는 박스 안이 아니라 페이지 뒤에 놓입니다. 이는 렌더링 버그가 아니라 계약이며, 아래 "마운트" 절을 참조하십시오.

## 표시 설정, 밝기, 파이프라인 캔버스

`display`는 `{ position, scale, effect, brightness }`입니다. `position`은 `left` / `center` / `right`(출력 스타일에서는 `left center` 등으로)이고, `scale`은 `cover` / `stretch` / `contain`(`stretch`는 `object-fit: fill`이 됩니다), `effect`는 `none` / `frosted` / `acrylic`이며, `brightness`는 `[-50, 50]`으로 클램프되는 정수입니다. 미디어 레이어와 캔버스 모두 하나의 필터 빌더를 읽으므로 분기들 사이에서 외관이 일치합니다.

파이프라인 캔버스는 필터와 함께 변형도 받으며, 두 문자열 모두 순수 이식입니다(JS `toFixed` 서식까지 포함). 따라서 Vue와 Rust 방향이 바이트 단위로 같은 스타일 문자열을 만듭니다.

**[D]** Rust 파이프라인 분기는 **비활성 캔버스**를 렌더링합니다. 드라이버 부착에는 살아 있는 캔버스 ref와 Rust 렌더 레이어가 노출하지 않는 WebGL2 컨텍스트가 필요하므로 `createSurface` 핸드셸이크가 없습니다. 호스트는 대역 밖에서 드라이버를 부착하고 결과를 `pipeline_stood_down`으로 보고합니다. `power_preference`는 호스트 자체의 컨텍스트 생성용으로 함께 전달됩니다. Vue 쪽에서 그 역할을 하는 prop이 `createSurface`이고, 팩터리가 없는 것 자체가 하나의 후퇴입니다.

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## 마운트, 그리고 호스트가 가질 수 있는 두 인스턴스

Vue 컴포넌트는 모든 레이어를 **자기 루트 안에** 렌더링하며 `document.body`에 쓰지 않고, 고정 전역 id도, 모듈 수준 정리도 없습니다. 그래서 두 인스턴스는 서로 독립된 표면입니다. 이는 대체한 소비자 구현에 대한 의도적 수리입니다. 그 구현에서는 두 레이아웃이 같은 렌더러를 마운트하며 전역 id 한 세트와 싱글턴 파이프라인 정리를 공유했습니다.

`body`에 덧붙이지 않는 비용은 호스트가 **`position: fixed`의 컨테이닝 블록을 만드는 조상이 없는 곳**에 이것을 두어야 한다는 것입니다. 위쪽의 `transform`, `filter`, `will-change`는 무엇이든 레이어의 기준을 조용히 바꿉니다. 앱 트리 맨 위에 두십시오.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**속성** — `WallpaperBackdrop`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## 접근성

- 루트는 모든 모드에서 양쪽 모두 `aria-hidden="true"`를 지니고, `<img>` 레이어는 `alt=""`도 함께 제공합니다. 배경은 장식이며 결코 낭독되지 않습니다.
- 배경에서 포커스 가능하거나 조작 가능한 것은 없으므로 Tab 정지점도 포인터 대상도 더하지 않습니다. 비디오 레이어는 `muted`, `autoplay`, `playsinline`, `disablepictureinpicture`이며, 브라우저가 자동재생할 수 있는 이유가 바로 이것입니다.
- 동작 줄이기 게이트는 실제이며 props를 쓸 때 호스트가 존중해야 합니다. `prefers-reduced-motion` 사용자 아래에서 `reduce_motion`을 `false` 기본값으로 남겨 둔 Rust 호스트는 계약이 결코 존재해서는 안 된다고 말하는 애니메이션 레이어를 만듭니다.
- 레이어가 페이지 뒤에 있으므로 손상되었거나 실패한 미디어 소스는 깨져 보이는 대신 보이지 않습니다. 언제나 되돌아갈 단색 바닥이 있기 때문입니다.

## 관련 컴포넌트

- [ThemeDecor](./theme-decor.md) — 이 컴포넌트를 등록하도록 만들어진 슬롯 리졸버이며, 테마가 배경이 무엇인지 결정하는 유일한 자리입니다.
