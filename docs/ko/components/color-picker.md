---
title: ColorPicker 색상 선택기
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker 색상 선택기

`HkColorPicker`는 이미 색상인 값을 위한 색상 스와치입니다: 트리거가 색상과 그 이름을 보여 주고, 누르면 RGB 채널마다 슬라이더 하나, 헥스 필드, 그리고 표면이 안전 대역을 선언했을 때 호스트가 허용할 색상 호의 작은 패널이 열립니다. 색상을 보고할 뿐 소유하지 않으므로, 패널은 호스트의 상태가 유지하는 `r` / `g` / `b`를 바라보는 뷰입니다.

- 고정 팔레트에서 오는 색상은 [HkRadio](./radio.md)들의 행이나 직접 만든 스와치 그리드가 더 낫습니다 — 이 선택기는 이름 붙은 선택지가 아니라 자유 색상을 위한 것입니다.
- 하나의 연속된 트랙 위의 값(불투명도, 확대 수준)에는 [HkSlider](./slider.md)를 쓰세요.
- 이 트리거를 감싸는, 캡션과 검증 줄이 있는 폼 필드는 [HkFormField](./form-field.md)입니다.

## 임포트

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 형태는 평범한 함수 `ColorPicker(ColorPickerProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 생략한 프로퍼티는 기본값을 취합니다. Vue 형태는 세 채널(`r`, `g`, `b`)을 필수 프로퍼티로 받고 `change`를 발생시키며, Rust 형태는 정지 화면이므로 예제가 필드가 담고 있는 색상을 직접 넘깁니다.

## 색상과 트리거 배치

색상은 각각 `0..=255`인 세 채널에, 스와치 아래(또는 옆)의 `label`을 더한 것입니다. `layout`은 트리거가 어떻게 읽힐지 결정합니다: `stack`(기본값)은 스와치 위에 가운데 정렬된 이름을 두며, 색상 몇 개를 다루는 다이얼로그에 어울립니다. `row`는 왼쪽에 18px 스와치를, 오른쪽 한 줄에 이름을 두고 말줄임표로 자릅니다 — 빽빽한 그리드에서 전체 이름을 여전히 읽을 수 있어야 할 때 필요한 형태입니다.

패널은 디스클로저입니다: 스냅샷에 보이는 것은 트리거뿐입니다. 다음 절은 열린 패널을 보여 줍니다.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };
const row: CSSProperties = { display: "grid", gap: "8px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={18} g={52} b={86} label="Ink" />
    <HkColorPicker r={209} g={56} b={56} label="Signal" />
    <div style={row}>
      <HkColorPicker r={46} g={160} b={67} label="Surface accent" layout="row" />
      <HkColorPicker r={255} g={255} b={255} label="Paper" layout="row" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 18, g: 52, b: 86, label: "Ink".to_string() }
        ColorPicker { r: 209, g: 56, b: 56, label: "Signal".to_string() }
        ColorPicker { r: 46, g: 160, b: 67, label: "Surface accent".to_string(), layout: ColorPickerLayout::Row }
        ColorPicker { r: 255, g: 255, b: 255, label: "Paper".to_string(), layout: ColorPickerLayout::Row }
    }
}
```

## 패널

열린 패널은 네 부분으로 이루어진 본체입니다. 세 채널 행은 각각 문자(`R` / `G` / `B`), 그 채널을 양 끝에서 미리 보여 주는 그라디언트 트랙, 현재 바이트 값을 담습니다. 트랙을 드래그하면 채널이 설정되고, 발생시키는 모든 값은 `0..=255`로 제한됩니다. 헥스 행은 `#` 접사가 붙은 공유 [Input](./input.md)입니다: 헥스 여섯 자리를 입력하면 패널이 색상을 발생시키고, 그보다 짧으면 여섯 번째 자리가 들어올 때까지 기다립니다. 호스트가 `hueClamp` / `sRange` / `lRange`를 넘기면 색상 호와 `S 20–80% · L 30–90%` 같은 캡션으로 이루어진 대역이 나타납니다.

Vue에서 패널은 트리거 아래에 고정되는 팝오버입니다(휴대폰에서는 하단 시트). Escape, 바깥 누름, 오버레이 자체의 `closeAll()`로 닫힙니다. Rust에서 패널은 `open`을 프로퍼티로 받는 인라인 블록이므로, 정지 화면에서 열어 두고 싶은 호스트는 `open: true`를 넘깁니다 — 아래 예제가 그렇게 보여 주는 방식입니다.

```hikari tsx
import { defineComponent, ref, type VNode } from "vue";
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "260px" };

export default defineComponent({
  setup() {
    const ink = ref({ r: 18, g: 52, b: 86 });

    // The trigger is the only disclosure control the component exposes, so a
    // still takes its opened state by pressing that button after mount.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-color-picker-swatch-btn");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkColorPicker
          r={ink.value.r}
          g={ink.value.g}
          b={ink.value.b}
          label="Line colour"
          onChange={(next: { r: number; g: number; b: number }) => {
            ink.value = next;
          }}
          onVnodeMounted={openOnMount}
        />
      </div>
    );
  },
});
```

```hikari rust
// `open` is a prop here, so the panel shows without a press.
let ink = use_signal(|| ColorRgb { r: 18, g: 52, b: 86 });
let ink_open = use_signal(|| true);
let ink_sink = ink.clone();
let ink_open_sink = ink_open.clone();
rsx! {
    ColorPicker {
        r: ink.read().r,
        g: ink.read().g,
        b: ink.read().b,
        label: "Line colour".to_string(),
        open: ink_open.read(),
        on_open_change: Some(event_handler(move |open: bool| ink_open_sink.set(open))),
        // Every value the panel produces, already band-clamped: the host
        // stores it and hands it back through r / g / b.
        on_change: Some(event_handler(move |next: ColorRgb| ink_sink.set(next))),
    }
}
```

## 안전 대역

색상환의 한 구간만 인쇄하는 호스트는 그 사실을 알릴 수 있습니다: `hueClamp`는 색상을 `center ± range`도로 고정하고(원형), `sRange` / `lRange`는 `0..1` 범위의 채도와 명도 안전 대역입니다. 패널은 어떤 입력도 거부하지 않습니다 — 발생시키는 모든 색상을 호스트가 보기 전에 그 대역 안으로 제한하므로, 슬라이더를 훑어도 저장 경로에서 고쳐야 할 색상이 나올 수 없습니다. `hueClamp`는 허용된 호를 그리고 그 안의 현재 색상 위치에 썸을 두는데, 바로 이것이 제한을 놀라움이 아니라 눈에 보이게 만듭니다. 색상 호 없이 채도와 명도 대역만 주면 캡션만 그려집니다.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={46} g={160} b={67} label="Foliage" />
    <HkColorPicker
      r={46}
      g={160}
      b={67}
      label="Foliage, safe band"
      hueClamp={{ center: 120, range: 40 }}
      sRange={[0.2, 0.8]}
      lRange={[0.3, 0.9]}
      onChange={(next: { r: number; g: number; b: number }) => {
        console.log("safe colour", next);
      }}
    />
  </div>
);
```

```hikari rust
// The same colour with the same bands; only the emitted colour is clamped,
// the trigger keeps painting what the host passes, so the two stages below
// look alike by design.
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 46, g: 160, b: 67, label: "Foliage".to_string() }
        ColorPicker {
            r: 46,
            g: 160,
            b: 67,
            label: "Foliage, safe band".to_string(),
            hue_clamp: Some(ColorHueClamp {
                center: 120.0,
                range: 40.0,
            }),
            s_range: Some((0.2, 0.8)),
            l_range: Some((0.3, 0.9)),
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
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**속성** — `ColorPicker`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `r` | `u8` | `0` | Red channel (Vue marks it required; a Rust prop needs a `Default`). |
| `g` | `u8` | `0` | Green channel. |
| `b` | `u8` | `0` | Blue channel. |
| `label` | `String` | `""` | Trigger label (Vue: `label`, default `""`). |
| `layout` | `ColorPickerLayout` | `ColorPickerLayout::Stack` | — |
| `hue_clamp` | `Option<ColorHueClamp>` | `None` | Optional physical-color clamp: hue locked to `center ± range` degrees. |
| `s_range` | `Option<(f64, f64)>` | `None` | Optional saturation safe band, `0..=1`. |
| `l_range` | `Option<(f64, f64)>` | `None` | Optional lightness safe band, `0..=1`. |
| `open` | `bool` | `false` | The panel's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the trigger is pressed. |
| `on_change` | `Option<EventHandler<ColorRgb>>` | `None` | Vue's `change`: every value the panel produces, already band-clamped. |
| `class` | `String` | `""` | Host classes, appended to the root. |
| `style` | `String` | `""` | Host style, applied to the root. |

<!-- api:end -->

## 접근성

- 트리거는 실제 `<button type="button">`이며 그 자체로 포커스를 받습니다. 버튼이 아웃라인을 제거하므로, 스타일시트가 사내 포커스 링으로 키보드 표시를 복원합니다.
- Vue에서는 디스클로저 의미론이 팝오버에 있습니다 — 패널은 트리거의 `label`을 이름으로 하는 다이얼로그(레이블이 비어 있으면 지역화된 “Pick a color”)로 알려집니다. 모든 선택기에 `label`을 주세요. 그렇지 않으면 한 표면에 있는 두 선택기를 구별할 수 없습니다.
- Rust 형태에서는 트리거 자체가 `aria-haspopup="dialog"`, `aria-expanded`, 그리고 `label`과 헥스 값으로 만든 `aria-label`을 가지므로, 패널이 닫혀 있어도 현재 색상이 알려집니다.
- 채널 슬라이더는 숫자 값을 보여 주는 포인터 표면이지 `role="slider"` 위젯이 아닙니다 — 키보드 사용자는 이들을 드래그할 수 없습니다. 정확한 색상으로 가는 접근 가능한 경로는 헥스 필드이며, 이 필드는 여섯 자리가 모두 들어와야 발생시킵니다.
- 안전 대역은 호와 캡션(`S 20–80% · L 30–90%`)으로 표시됩니다. 캡션은 평문이므로 패널과 함께 읽힙니다.

## 관련 컴포넌트

- [HkRadio](./radio.md) — 고정된 집합에서 고르는 이름 있는 색상입니다.
- [HkCheckbox](./checkbox.md) — 한 표면에 있는 여러 독립적인 스위치입니다.
- [HkSlider](./slider.md) — 트랙이 보이는 하나의 연속된 값입니다.
- [HkInput](./input.md) — 헥스 행이 만들어지는 필드입니다.
- [HkFormField](./form-field.md) — 선택기를 감싸는 캡션, 컨트롤, 메시지 줄입니다.
- [HkSelect](./select.md) — 조합해서 만드는 것이 아니라 목록에서 고르는 값입니다.
