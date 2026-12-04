---
title: DockBar 독 바
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar 독 바

`HkDockBar`는 단일 독 컨테이너입니다: 페이지의 가장자리나 모서리에 붙는 모든 플로팅 표면 — 아래 가운데 크루즈 독, 모서리 단계 페이지네이터, 플로팅 채팅 바, 명판 필 — 이 자기 콘텐츠를 이 컨테이너 안에 마운트하며, 페이지는 슬롯만 공급합니다. 하나의 크롬(표면, 블러, 테두리, 반경)이므로 어떤 독도 자기 배경이나 그림자, 가장자리 간격을 다시 선언하지 않습니다.

- 스크롤 영역 **안에** 사는 독은 [HkScrollContainer](./scroll-container.md)의 `dockTop` / `dockBottom` 독 슬롯에 속하고 이 컴포넌트에 속하지 않습니다. 이쪽은 페이지나 캔버스 위에 뜨는 독을 담습니다.
- 가장자리 간격은 하나의 CSS 커스텀 속성 계열이므로, 더 큰 간격을 원하는 호스트는 `gap`(Vue)을 넘기거나 (양쪽 형태 모두) 조상에 `--hk-dock-gap` / `--hk-dock-gap-<edge>`를 설정합니다. JS에서 CSS 길이를 읽는 일은 결코 없습니다.
- 독 안의 콘텐츠는 평범한 마크업입니다 — [HkButton](./button.md) 행, [HkIconButton](./icon-button.md) 집합, 동작이 독이 아니라 떠야 할 때는 [HkFab](./fab.md)입니다.

## 임포트

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `DockBar(DockBarProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있으며, 생략된 `anchor`는 `Page`, 생략된 `surface`는 `Glass`로, Vue 기본값과 정확히 같습니다. Rust 미러에는 문서화된 차이 하나가 있습니다: `gap` prop을 받지 않으므로, 기본이 아닌 간격이 필요한 호스트는 대신 조상 래퍼에 커스텀 속성을 설정합니다(아래 참고).

## 앵커

`anchor`는 독을 나르는 평면을 고릅니다. 나침반은 양쪽이 같습니다: `page`(기본값, 남쪽 가장자리)와 `bottom`은 같은 형상이고, `top`은 북쪽 가장자리, `left` / `right`는 세로 가장자리의 중간점이며, 네 모서리는 두 가장자리에 붙고, `plane`은 예외입니다 — **흐름 안에** 있어서, 이미 배치를 소유한(고정 푸터 밴드 같은) 호스트가 표면을 가운데 정렬하고 하단 간격만큼 띄우는 데 씁니다.

앵커드 형태는 가장 가까운 위치 지정 조상을 기준으로 `position: absolute`이며, 앵커 박스 자체는 포인터 이벤트에 투명해서(`pointer-events: none`) 아래의 캔버스가 제스처를 유지합니다. 이벤트는 안쪽 `.hk-dock-bar-surface`가 받습니다. 무대에 위치 지정된 크기 있는 박스를 주십시오 — 그렇지 않으면 절대 배치된 독이 페이지로 달아나 뷰포트 가장자리에 떨어집니다.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## 표면

`surface`는 패널의 마감입니다: `glass`(기본값)는 배경 블러가 있는 반투명 표면, `solid`는 블러 없는 불투명 표면이며, 움직이는 캔버스를 위해 존재합니다 — 그렇지 않으면 독 아래의 WebGL 장면이 매 프레임 배경을 다시 샘플링할 것입니다. 토큰은 루트에 `data-surface`로 놓이며, 시트가 두 마감의 단일 진실 공급원입니다.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## 크기와 가장자리 간격

`width`, `maxWidth`, `maxHeight`, `padding`은 표면에 `--dock-width`, `--dock-max-width`, `--dock-max-height`, `--dock-padding` 커스텀 속성으로 기록되는 CSS 값 문자열입니다. 아무것도 설정하지 않으면 표면은 콘텐츠에 맞춰 수축합니다. `gap`은 독이 붙는 가장자리로부터의 정지 인셋으로, 인라인 `--hk-dock-gap`으로 기록됩니다. 가장자리별로 `--hk-dock-gap-<edge>` → `--hk-dock-inset` → 기반 기본값 16px 순으로 해석되므로, 설정하지 않으면 호스트의 리듬을 그대로 상속합니다.

`plane` 앵커는 크기 속성을 보기에 자연스러운 곳입니다. 컨테이너가 배치하는 것이 표면뿐이기 때문입니다. Rust 미러도 같은 네 가지 크기 prop을 지니고 `gap`은 없으므로, 아래 샘플은 간격을 감싸는 요소에 줍니다.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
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
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**속성** — `DockBar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 독은 양쪽 모두 맨 `<section>`입니다: 자체 랜드마크 role도, `role`도, `aria-*`도 없습니다. `<section>`은 호스트가 이름을 줄 때만 `region` 랜드마크가 되므로, 랜드마크 목록에서 도달할 수 있어야 한다면 독에 `aria-label`을 주십시오(Vue: 컴포넌트 루트의 평범한 속성, Rust: 호스트가 감싸는 요소의 `aria-label`). 제목을 지어내면 다른 형태에는 없는 이름을 트리에 넣게 됩니다.
- 상호작용 부분은 독이 아니라 콘텐츠입니다: 슬롯의 버튼은 자기 이름과 포커스 순서를 유지하며, 상태 줄만 담은 독은 포커스 정지를 추가하지 않습니다.
- 앵커드 박스는 `pointer-events: none`이고 표면은 auto이므로, 포인터 사용자는 독을 "클릭으로 통과"할 수 없습니다. 키보드 사용자는 문서 순서대로 콘텐츠에 바로 닿습니다.
- 두 형태 모두 정지 거리에 안전 영역 인셋을 더하므로, 노치가 있는 장치에서도 독은 간격을 유지하고 시스템 바 아래로 미끄러져 들어가지 않습니다.

## 관련 컴포넌트

- [HkScrollContainer](./scroll-container.md) — `dockTop` / `dockBottom` 슬롯을 통해 스크롤 영역 안에 사는 독을 소유합니다.
- [Fab](./fab.md) — 표면이 바가 아니라 버튼일 때의 단일 앵커드 동작입니다.
- [Button](./button.md) — 독 슬롯의 흔한 콘텐츠입니다.
- [IconButton](./icon-button.md) — 독의 끝 클러스터를 구성하는 컴팩트 행입니다.
