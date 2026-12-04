---
title: AmbientLayer 앰비언트 레이어
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer 앰비언트 레이어

`HkAmbientLayer`는 모든 팝업 위(모달 배경 포함)에 그려져야 하는, 항상 보이는 **주석**의 공유 호스트입니다. 이 그룹에서 가장 작은 컴포넌트이며 자기 역할에 가장 엄격합니다: 뷰포트를 가로지르는 래퍼 하나, 고정된 문서 밴드 하나, 기본적으로 꺼진 포인터 이벤트, 그리고 보이는 모든 것은 호스트의 슬롯입니다.

- 창이 열려 있는 동안에도 읽을 수 있어야 하는 것에 사용하십시오: 보드 위의 화면 식별 번호, 녹화 표시, 키오스크 판독값 같은 것입니다. 그것은 상호작용이 아니라 주석입니다.
- 기본적으로 클릭할 수 있는 것, 또는 창이 소유하는 것에는 사용하지 마십시오. 대화 상자에서도 살아남아야 하는 상호작용 크롬은 [FloatingLayer](./floating-layer.md)이고, 메뉴나 앵커드 패널은 [Popover](./popover.md) 또는 [SelectPanel](./select-panel.md)입니다.
- 이 컴포넌트는 구체적인 결함(Vue, 2026-11-05) 때문에 존재합니다: 화면 식별 카드가 손으로 쓴 `z-index: 5000`과 함께 `<body>`로 텔레포트되어, 모달 트리가 그것을 묻었고 카드가 스크림 너머로 어두워진 배경처럼 비쳤습니다. 레이어 선택은 소비자별 숫자가 아니라 **라이브러리**의 결정입니다 — 하나의 HUD 루트, 하나의 밴드입니다.

## 임포트

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

Rust 형태는 `AmbientLayer(AmbientLayerProps { … })`입니다. 내용은 기본 슬롯인 `children: Element`이며, 이 그룹의 다른 레이어와 달리 포인터 이벤트가 *타입으로* 지정됩니다: `pointer_events: AmbientLayerPointerEvents`(`None` / `Auto`)이며, 이는 시트의 `data-pointer-events` 토큰으로 대응됩니다.

## 밴드를 숫자로 말하면

두 런타임이 같은 문서 밴드를 제공하며, Vue 모듈은 이를 표로 문서화합니다(`overlay/hudRoot.ts`의 값입니다):

| z-index | 표면 |
| --- | --- |
| 90000 | `#hk-overlay-root` — 모달 배경을 포함한 모든 팝업 |
| 90050 | `#hk-hud-root` — 애번에던트 HUD(이 레이어) |
| 95000 | 에러 랜딩 |
| 96000 | 긴급 경보 테이크오버 |
| 100001 | 셰의 창 제목 표시줄 |
| 100002 | `#hk-top-root` — 캡션 밴드 부속물 |

밴드는 커스텀 속성(`--hk-z-hud`, 대체값 `90050`)이므로, 테마 스케일 시트가 컴포넌트 코드를 건드리지 않고도 이동시킬 수 있습니다. `AMBIENT_LAYER_DOCUMENT_Z`는 같은 대체값을 담은 Rust 상수입니다.

Vue는 레이어를 `#hk-hud-root`로 텔레포트하고 래퍼에는 *지역* 순서만 줍니다 — `style={{ zIndex: String(props.zIndex) }}`, 기본값 `1` — 루트가 이미 문서 밴드에 앉아 있기 때문입니다. HUD 루트가 존재하는 이유도 같습니다: `#hk-overlay-root`는 모든 *상호작용형* 플로팅 레이어의 울타리친 집이며, HUD가 팝업 관리자의 z 계산에 끼어들 이유는 없습니다.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

두 카드 모두 같은 두 요소를 만듭니다: 안쪽에 주석을 담은 `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]`입니다. 다른 것은 *밴드가 어디서 오는가*입니다. TSX 카드는 지역 순서만 쓰고 90050 자리는 `#hk-hud-root`에 맡깁니다. Rust 카드에는 텔레포트할 HUD 루트가 없으므로 래퍼 자체가 계산을 지닙니다: 기본 자리에는 `z-index:calc(var(--hk-z-hud, 90050) + 0)`, 즉 `band + z_index - 1`이므로 `z_index: 1`이 밴드의 바닥이고 숫자가 클수록 사용자에 더 가까이 쌓입니다.

> **Rust 공백 — HUD 루트 없음.** `<Teleport>`도 `#hk-hud-root`도 없습니다: 레이어는 제자리에 렌더링되며, 시트의 `position: fixed`와 인라인 `z-index` 계산이 그것을 Vue HUD 루트가 차지하는 것과 같은 문서 밴드에 올립니다. 호스트는 이것이 변형된 조상이나 `contain`된 조상 안에 들어가지 않게 유지해야 합니다 — [FloatingLayer](./floating-layer.md)와 `Modal` / `Drawer` 미러가 문서화하는 것과 같은 차이입니다.

## 포인터 이벤트: 옵트인은 자식에게만 적용됩니다

래퍼는 뷰포트를 가로지릅니다. 그러므로 그것은 유령입니다: 기본은 `pointer-events: none`이고, `pointerEvents="auto"`는 **슬롯 자식에만** 포인터 이벤트를 되살립니다. 래퍼 자체에서 다시 켜면 "상호작용형" HUD 뒤의 모든 클릭을 삼키게 됩니다 — Vue 라이브러리의 R2 S2 수정입니다. 상호작용형 HUD의 점유 면적은 작게 유지해 주석 대상 위를 절대 덮지 않게 하십시오.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

TSX 카드는 실제 동사가 있는 주석 칩입니다 — 옵트인이 존재하는 유일한 경우입니다. Rust 카드는 타입이 있는 열거형으로 같은 것을 말합니다: 래퍼에 `data-pointer-events="auto"`가 붙고 래퍼 자체의 히트 영역은 투명하게 유지되며, 안쪽 버튼이 누름을 받습니다. `z_index: 2`는 첫 예제의 자리보다 한 단계 위에 두며, 이것이 이 컴포넌트가 이해하는 유일한 순서입니다 — 창과 비교하는 일은 없습니다.

`[D]` **빈 레이블은 다른 레이어의 `aria_label`과 대칭이 아닙니다.** Vue는 `aria-label={props.label}`을 무조건 바인딩하고 레이블이 비어 있지 않을 때만 `role="region"`을 추가하므로, `label: ""`과 "레이블 없음"은 다릅니다: 빈 문자열도 여전히 `aria-label=""`를 출력합니다. Rust 미러는 이를 정확히 재현합니다 — `Option<String>`의 `None`은 두 속성을 모두 생략하고, `Some("")`은 role 없이 `aria-label=""`를 출력합니다 — 그리고 role을 정하는 내보내진 술어가 `ambient_layer_landmark(label)`입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**속성** — `AmbientLayer`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## 접근성

- `label`은 레이어의 랜드마크 이름입니다: 비어 있지 않은 값은 `role="region"` **과** `aria-label`을 줍니다. 정보를 담은 주석에는 이름을 붙이고("Screen 12", "Recording"), 순수하게 장식인 호스트는 레이블을 전혀 지니지 않아야 합니다.
- **다시 알리지 마십시오.** 안쪽 카드는 보통 자체 상태 role을 지니며(화면 식별 카드는 양쪽 모두 `role="status"`입니다), 이 래퍼는 그 주위에 랜드마크를 추가합니다. 여기에 라이브 영역을 두면 이중 알림이 발생합니다.
- `pointerEvents="auto"`이면 상호작용 콘텐츠는 포커스 가능하지만, 그것이 들어 있는 래퍼는 여전히 뷰포트 크기의 유령입니다: HUD 안의 탭 정지 개수는 하나나 둘로 유지하고, 키보드를 소유한다고 가정하는 컨테이너를 중첩하지 마십시오.
- 항상 보이는 주석은 항상 접근성 트리에 있습니다. 필요할 때 읽어야 할 만큼 긴 것은 이곳이 아니라 팝오버 뒤에 두어야 합니다.
- `[D]` Vue 루트는 `#hk-hud-root`(`pointer-events: none`, `isolation: isolate`)입니다. Rust 미러에는 루트가 없고 밴드를 래퍼에 둡니다. 두 루트 모두 의도적으로 `aria-hidden`이 아닙니다: 2026-11-10의 Vue 리뷰(#1206)는 모든 팝업을 보조 기술에서 묻어 버린다는 이유로 통째로 숨겨진 오버레이 루트를 제거했습니다. 이를 대체한 규칙은 양쪽 모두에 적용됩니다 — 장식 *레이어*는 스스로 `aria-hidden`을 표시하고, 공유 *루트*는 절대 그렇게 하지 않습니다.

## 관련 컴포넌트

- [FloatingLayer](./floating-layer.md) — 다른 항상 켜진 밴드입니다: 구조상 포인터 투명하며, 주석이 아니라 페이지 도구를 위한 것입니다.
- [Modal](./modal.md) — 이 레이어가 반드시 위에 그려야 하는 배경을 가진 창입니다.
- `HkScreenIdentifyCard` / `ScreenIdentify` — 이 레이어가 방지하려고 존재하는 2026-11-05 결함의 상태 카드입니다. 이것은 이 래퍼가 의도적으로 추가하지 않는 `role="status"` 알림을 지닙니다.
- [Popover](./popover.md) — 트리거에 속하고 닫을 수 있는 콘텐츠용입니다.
