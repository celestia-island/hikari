---
title: 가상 커서
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor 가상 커서

`HkVirtualCursor`는 원격 마우스의 렌더링 쪽입니다. 원격 화면의 디스플레이 박스 위에 놓여 포인터 글리프를 포인터의 **원격** 좌표에 그리는 포인터 오버레이이고, 더불어 마우스 버튼이 없는 휴대폰이 클릭할 수 있게 하는 두 개의 실제 터치 대상(좌·우 버튼 로브)을 제공합니다.

- 호스트가 포인터 상태를 소유하고(`useVirtualPointer` 루프, 또는 원격 제어 페이지가 조립하는 도크 전체) 그것을 원격 표면 위에 칠해야 할 때 사용하십시오. 컴포넌트 자체는 프레젠테이션과 로브이며 전송 계층과 결코 대화하지 않습니다.
- 좌표가 뷰포트 대비 백분율이므로, 아래 캔버스의 레터박스나 채움 변형이 픽셀과 함께 글리프도 데려갑니다. 위치는 원격 픽셀로 도착하고 매핑은 컴포넌트의 몫입니다.
- 화살표 패드, 휠 노치, 키보드 토글이 있는 원격 제어 바 전체는 도크인 `HkRemoteInputDock`입니다. 이 페이지는 커서 표면만 다룹니다.

## 임포트

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT`(`0b001`), `MASK_MIDDLE`(`0b010`), `MASK_RIGHT`(`0b100`)는 원격 전선에서 쓰는 것과 같은 버튼 마스크입니다. `buttons`는 살아 있는 마스크를 받고 `press`는 내려가거나 올라가는 단일 비트를 보고합니다.

## 위치와 백분율 매핑

`x`와 `y`는 필수이고 CSS 픽셀이 아니라 **원격 픽셀**입니다. 글리프는 오버레이 박스의 `left` / `top` 백분율로 배치됩니다.

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

폭이나 높이가 0인 `viewport`는 0으로 나누는 대신 둘 다 `0%`로 붕괴시키므로, 페이지의 박스가 아니라 실제 원격 화면 크기(`{ width, height }`)를 넘기십시오. 오버레이 자체는 마운트된 곳 위에 `position: absolute; inset: 0`이고 `pointer-events: none`이므로 포인터 아래 표면은 자체 제스처를 계속 받습니다.

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

글리프는 핫스폿의 아래 오른쪽으로 늘어집니다. 시트는 18×27 화살표를 그리고 박스를 각 방향으로 1픽셀씩 밀어 놓으므로, 원격 화면의 정확한 중심에 있는 포인터는 중심보다 약간 아래 오른쪽에 칠해집니다. 이것은 잘못 배치된 것이 아니라 포인터의 실제 모양입니다. 화살표는 테마 잉크가 아니라 의도적으로 어두운 외곽선을 두른 고정 밝은 잉크인데, 원격 표면이 모든 앱 테마에서 어둡기 때문입니다. 원격 캔버스가 페이지 팔레트를 따르지 않는 터미널과 같은 원칙입니다.

## 두 로브와 눌림 상태

두 로브는 화살표 꼬리 아래의 실제 버튼 요소(`type="button"`)이며 포커스 가능하고 누를 수 있으며 취소할 수 있습니다. 로브는 **`buttons`에 자기 비트가 설정되어 있을 때마다** 눌린 상태(`data-held`)로 렌더링되며, 이 표면이 눌렀든 다른 표면이 눌렀든 마찬가지입니다.

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

따라서 커서가 *어떻게 보이는지*에 대한 단일 진실은 호스트의 마스크입니다. 셸의 눌림 스타일은 로브를 브랜드 강조색으로 다시 칠하며, 사용자는 이것으로 드래그가 진행 중임을 알게 됩니다.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

샘플에서 두 로브가 모두 켜져 보이는 것은 두 비트가 마스크에 있기 때문입니다. 범위를 벗어난 `buttons` 값(오래된 마스크, 이 표면이 결코 설정하지 않는 비트가 있는 전선 값)은 아무것도 추가로 켜지 않습니다. 위의 두 비트만 읽히고 가운데 비트는 여기서 결코 조회되지 않습니다.

## 누름 소유권, 이벤트, 정리

컴포넌트는 props 외에 상태를 정확히 하나 소유합니다. `pressedHere`, 즉 **이 표면**이 내려놓은 비트의 집합입니다. 규칙은 로브가 자기가 누른 버튼만 놓는다는 것이므로, 다른 표면(도크의 패드, 호스트 쪽 홀드)이 잡고 있는 드래그는 여기서 `pointerleave`가 일어나도 유지됩니다.

- `lobeDown(mask)` — 비트를 이미 다른 곳이 잡고 있으면(`(buttons & mask) !== 0 && (pressedHere & mask) === 0`}) 아무 일도 하지 않고, 그렇지 않으면 비트를 차지하고 `press(mask, true)`를 발생시킵니다. 로브는 다른 보유자가 가진 비트를 결코 넘겨받지 않습니다. 그 해제가 다른 보유자가 남아 있는지 알 수 없고, 이른 해제는 진행 중인 드래그를 놓쳐 버리기 때문입니다.
- `lobeUp(mask)` — 이 표면이 비트를 소유하지 않으면 아무 일도 하지 않고, 소유하면 비트를 지우고 `press(mask, false)`를 발생시킵니다.

로브의 `pointerup`, `pointerleave`, `pointercancel`은 모두 로브를 놓고, 각 로브의 `pointerdown`은 `preventDefault()`를 호출하므로 브라우저 자체의 드래그나 선택이 누름을 삼킬 수 없습니다. 언마운트 시(`onBeforeUnmount`)에는 두 비트가 같은 `lobeUp`을 통해 해제되므로, 모드 전환이나 끊긴 세션이 원격 버튼을 눌린 채로 남길 수 없습니다.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```

샘플은 대화형입니다. 로브를 누르고 있으면 마스크가 호스트를 왕복하므로 누르고 있는 동안 로브가 켜져 있고, 페이지의 다른 곳에서 놓인 로브(누른 채 `pointerleave`)는 자체 `false`를 발생시킵니다. 왼쪽 비트를 놓아도 오른쪽 비트는 건드려지지 않습니다.
<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## 커서 크기

`size`는 커서 배율을 정합니다 — "sm", "md"(기본), "lg", 또는 md 형상의 배율로 쓰는 숫자(1 = md, 즉 1.5는 1.5배 크기). md 기준은 기존의 18×27 화살표와 30×24 로브이며, md 기본은 렌더되는 모든 픽셀을 변경하지 않습니다.

컴포넌트는 해석된 배율이 md와 다를 때만 `--hk-virtual-cursor-scale` 사용자 속성을 글리프에 하나 씁니다(스타일시트의 대체값은 1). 화살표와 로브는 크기, 범례 글씨, 로브 반지름을 여기에 곱하므로 포인터 전체가 함께 확대됩니다. 유한하지 않거나 0 이하인 숫자는 커서를 붕괴시키는 대신 md로 되돌아갑니다.

## 접근성

- 로브는 i18n 표(`hikari::remoteInput.btn.left` / `.right`, 대체값은 "left button" / "right button")에서 온 `aria-label`을 지닌 실제 버튼 요소이므로 Tab 키로 도달하고 이름으로 낭독됩니다. 이들이 표면에서 유일하게 포커스 가능한 부분이고, 글리프는 장식입니다.
- 오버레이 루트는 `role="presentation"`과 `aria-label={label}`을 지닙니다. presentation 역할은 접근성 트리에서 이름을 제거하므로 `label` prop은 어떤 것의 접근 가능한 이름도 되지 않습니다. 표면에 이름이 필요하면 커서 주변의 대상(원격 화면 영역)에 이름을 주십시오. `label`을 넘기는 것은 해가 없지만 오버레이에 이름을 붙이지는 않습니다.
- 화살표 svg는 `aria-hidden="true"`이고 로브에는 보이는 텍스트가 없으므로, 둘 다 잡음을 더하지 않습니다.
- 터치에는 호버가 없습니다. 손가락이 로브 밖으로 미끄러지면 `pointerleave`가 발생해 버튼이 해제되며, 이는 의도된 것입니다. 사용자가 볼 수 없는 눌린 원격 버튼이 드래그를 놓치는 것보다 나쁘기 때문입니다.
- 언마운트가 눌린 버튼을 해제하므로, 페이지를 떠나도 원격이 드래그 중간에 멈춰 있는 일은 없습니다.

## 관련 컴포넌트

- [ImagePreview](./image-preview.md) — 커서 아래에 있는 것이 원격 화면 전체가 아니라 그림 하나일 때 쓰는, 불러오기에 강건한 이미지 타일입니다.
