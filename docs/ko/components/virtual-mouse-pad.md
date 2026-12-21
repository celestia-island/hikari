---
title: 가상 마우스 패드
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad`는 가상 마우스의 터치 평면입니다. 표면을 드래그하면 호스트가 이미 가진 포인터가 움직이고, 세 개의 마우스 버튼은 포인터 옆에 붙거나 호스트의 도크에 놓입니다. 스스로 포인터 상태를 만들지 않습니다. 호스트가 이미 구동 중인 하나의 `useVirtualPointer` 인스턴스를 넘기면, 패드는 제스처를 그 상태의 전이로 바꿉니다.

- 원격 화면이 손가락 자체가 아니라 손가락으로 움직이는 포인터로 구동될 때(직접 터치가 아닌 가상 마우스 모델) 사용합니다.
- 제스처 표면과 버튼 좌석일 뿐이며, 세션도 전송도 프레임도 없습니다.
- 이 컴포넌트는 **Vue 전용**입니다. Rust crate에는 원격 입력 표면이 없습니다.

## 임포트

```tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
```

`HkVirtualMousePad`는 prop 네 개를 받고 이벤트를 내지 않습니다.

- `mode`(`"follow"` 또는 `"planar"`, 필수)가 상호작용 모델을 고릅니다.
- `pointer`(`UseVirtualPointer`, 필수)는 호스트의 유일한 포인터 상태 기계입니다.
- `viewport`(`RemoteViewport`, 필수)는 포인터가 사는 원격 픽셀 공간입니다.
- `buttonsTarget`(`HTMLElement`, 선택)은 planar의 세 버튼 좌석을 그릴 곳이며 보통 도크 바의 한 좌석입니다.

## 두 가지 모델

**follow**는 `HkVirtualCursor`를 구성하고 선택적 가운데 로브를 켭니다. 세 버튼이 포인터 바로 옆, 엄지가 이미 있는 곳에 붙습니다.

**planar**는 어디서나 이동 전용입니다. 표면 전체가 포인터를 드래그하고 버튼은 **스코프** `buttons` 슬롯으로 드러납니다. 호스트는 `press(mask, down, pointerId?)`, `held`(현재 마스크), `pressed`(이 패드가 누른 비트)를 받고, `press`는 패드 자신의 "비트마다 하나의 소유자" 경로를 지나며 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`만 받습니다(다른 비트는 무시). `buttonsTarget`에 도크 바에 둔 좌석 요소를 넘기면 좌석이 그곳으로 전송되고, 대상이 없으면 버튼은 인라인으로 렌더링됩니다. `follow`로 되돌리거나 대상이 비거나 대상 요소가 문서를 떠나면 패드가 쥔 비트를 놓으므로 사라진 좌석이 원격 버튼을 걸리게 하지 않습니다. 출처 `pointerId`를 넘기면 패드의 창 수준 pointerup/cancel이 누른 뒤 호스트가 버튼을 지운 경우의 비트도 놓습니다. 생략하면 그 해제는 호스트 몫입니다.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

예제가 `position: relative`의 "치수가 없는 세션 표면"을 그리는 것은 패드가 절대 위치 오버레이이기 때문입니다. 포함 블록을 덮고, 모든 드래그는 그 상자에서 환산됩니다.

## 하나의 포인터 상태, 비트마다 하나의 소유자

패드는 세 가지 전이를 모두 호스트가 넘긴 포인터를 통해 일으킵니다. `state`를 읽고(포인터 위치와 눌린 비트), 드래그에서 `nudge`를, 버튼 로브에서 `press`를 호출합니다. 그래서 호스트의 sink는 모든 프레임을 봅니다. 두 번째 부분 상태 기계는 진실을 갈라놓기 때문에, 패드는 컴포지션을 직접 부르지 않고 `pointer`를 prop으로 받습니다.

패드는 다른 표면이 이미 누르고 있는 비트를 절대 넘겨받지 않습니다. 패드 자신의 `pressedHere`에 그 비트가 없는(즉 다른 표면이 가진) 동안에는 누름을 내지 않고, 해제는 이 패드가 실제로 누른 비트에만 냅니다. 호스트 쪽 `RemoteButtonActions` 계약은 와이어 프레임을 보내기 전에 모든 소유자를 합집합합니다. 비트마다 소유자는 하나입니다.


`buttons` 슬롯은 **스코프**입니다. `press`는 패드 자신의 "비트마다 하나의 소유자" 경로를 지나 같은 포인터 상태를 갱신합니다. 세 번째 인자로 출처 `pointerId`를 넘기면 패드의 window 수준 pointerup/cancel이 누른 뒤 호스트가 버튼을 지운 경우의 비트도 놓습니다. 생략하면 그 해제는 호스트 몫입니다. mode/대상 변화와 언마운트에서는 패드가 자기 비트를 놓습니다. `press`는 `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`만 받고 다른 비트는 무시합니다. 슬롯 페이로드 타입은 내보낸 `HkVirtualMousePadButtonsSlot`입니다.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |

<!-- api:end -->

## 접근성

- 패드 루트는 이름 붙은 `group`("Virtual mouse pad")입니다.
- 드래그는 포인터 전용이며 그것은 정직합니다. 키보드 사용자는 터치 평면이 아니라 호스트 자신의 초점 가능한 컨트롤로 원격 포인터를 움직입니다.
- 세 좌석 버튼은 지역화된 접근 가능한 이름을 가진 진짜 버튼이고, 눌린 버튼은 `data-held`를 노출하므로 눌림 상태가 색에만 의존하지 않습니다.
- `planar`에서 버튼은 호스트 도크의 좌석이므로 초점 순서는 패드가 아니라 도크를 따릅니다.

## 관련 컴포넌트

- [VirtualCursor](./virtual-cursor.md) — follow 모드가 구성하는 렌더링 포인터.
- [RemoteInputDock](./remote-input-dock.md) — planar 버튼 좌석을 담는 도크 바.
- [VirtualKeyboard](./virtual-keyboard.md) — 같은 원격 제어 표면의 키 쪽.
