---
title: 가상 키보드
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard`는 원격 세션의 화면 키보드입니다. 세 가지 레이아웃이 하나의 키 계약을 공유하며 자체 전송을 갖지 않습니다. 호스트가 세션 표면 아래에 렌더링하고 `key` 이벤트를 기계까지 전달하는 경로로 넘깁니다. 컴포넌트는 연결도 세션도 수정자 키의 의미도 소유하지 않습니다.

- 운영자의 기기가 다른 방법으로 기계에 입력할 수 없을 때 사용합니다. 휴대폰, 태블릿, 키오스크.
- 이것은 키 **공급원**이지 키보드 에뮬레이터가 아닙니다. 모든 키가 DOM `KeyboardEvent.code`의 누름/뗌 쌍을 보고하고, 원격이 그것을 어떻게 처리할지는 호스트가 정합니다.
- 이 컴포넌트는 **Vue 전용**입니다. Rust crate에는 원격 입력 표면이 없습니다.

## 임포트

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard`는 prop 두 개와 이벤트 하나를 받습니다.

- `layout`(`"native"`, `"ergonomic"`, `"gaming"`, 기본 `"native"`)이 키보드 형태를 고릅니다.
- `disabled`(기본 `false`)는 모든 키를 음소거합니다.
- `key`는 DOM `code` 이름(`KeyW`, `ShiftLeft`, `Digit1`, `Numpad7` …)으로 `(code: string, down: boolean)`을 보고합니다.
- `native` 레이아웃은 숨은 입력란이 보고한 `KeyboardEvent.key`를 세 번째 인수로 덧붙입니다. OS 소프트 키보드의 Shift/Caps와 모든 비 US 배열은 `code`가 아니라 `key`에만 담깁니다. 인쇄 가능한 텍스트를 변환하는 호스트(X11 keysym 레인, 텍스트 필드)는 반드시 `key`를 우선하고 버튼 레이아웃에서는 `code`로 폴백해야 합니다(버튼 레이아웃은 두 인수만 냅니다).

## 세 가지 레이아웃

**native**는 한 줄입니다. 버튼이 숨은 `<input>`에 초점을 주고(모바일 브라우저가 OS 키보드를 띄우기 전에 반드시 필요한 것), Virtual Keyboard API가 있는 곳에서는 `navigator.virtualKeyboard.show()`를 호출합니다. 그 입력에 입력된 키는 다른 누름과 똑같이 `key`로 보고되므로 어떤 레이아웃이든 호스트는 하나의 흐름만 소비합니다.

**ergonomic**은 물리 104키 배열을 다섯 구역으로 나눕니다. 기능 키 행, 왼손 구역, 오른손 구역, 탐색 클러스터, 숫자 키패드. 각 구역은 따로 접을 수 있고, 탐색 클러스터와 숫자 키패드는 기본으로 접힙니다 — 세 개의 주요 그룹만으로도 휴대폰 팝오버를 채우기 때문입니다. Shift, ctrl, alt, meta는 토글 잠금 수정자이며 잠금이 눈에 보입니다(`aria-pressed`). 첫 탭은 `down`을 한 번만 내보내고 두 번째 탭이 `up`을 내보냅니다. 이 레이아웃은 104키 중 98키를 렌더링합니다. 여섯 키(ContextMenu, MetaRight, NumpadEnter, Pause, PrintScreen, ScrollLock)에는 전용 키가 없고, 탐색 구역과 숫자 키패드는 기본으로 접혀 있어 처음에는 72키가 렌더링됩니다.

**gaming**은 게임에 필요한 패드입니다. 왼손 아래 WASD, 엄지 아래 넓은 Space, 옆에 Shift와 Ctrl, 위에 숫자 1–6. 수정자는 잠금이 아니라 누르고 있는 동안 **유지**됩니다. 게임이 소비하는 것은 눌린 shift이고, 키를 놓으면 수정자도 놓습니다.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## 키 계약

모든 키는 진짜 `<button>`입니다. 초점을 받고, 키 이름으로 읽히며, 키보드 사용자도 활성화할 수 있습니다. 순간 키(문자, 숫자, Space, 화살표)는 `pointerdown`에서 누르고 `pointerup`, `pointerleave`, `pointercancel`에서 놓습니다. 키 밖으로 끌면 놓이므로 눌린 채로 남지 않습니다. 누르고 있는 동안 같은 키를 다시 눌러도 아무것도 보고하지 않습니다. 누름/뗌은 짝을 이룹니다.

잠금 수정자는 예외입니다. 유지 경로가 전혀 없습니다. 한 번 탭하면 `down`을 한 번 내보내고 눈에 보이게 잠그며, 두 번째 탭이 `up`을 냅니다. `aria-pressed`가 잠금 상태를 실어 보조 기술이 토글로 읽습니다.

`disabled`는 키보드를 음소거합니다. 모든 키가 거부되고 `key` 이벤트가 나가지 않으며, 클러스터 머리글은 여전히 접힙니다(접기는 아무것도 내보내지 않습니다). `disabled`를 켜거나, `layout`을 바꾸거나, 컴포넌트를 마운트 해제하면 눌렸거나 잠긴 것을 모두 놓습니다 — 초점 이동을 넘어 추적되는 native 입력의 키까지 포함합니다. 제거된 키보드가 원격의 수정자를 눌린 채로 남겨서는 안 되기 때문입니다.


호스트는 이 이벤트를 변환합니다. RDP 계열 호스트는 `code`를 스캔 코드로 직접 대응하고 글리프는 무시합니다. 콘솔 레인(X11 keysym) 호스트는 native 레이아웃이 덧붙인 글리프(이미 Shift 적용·배열대로正确的 문자)를 우선하고, 글리프가 없는 버튼 레이아웃(버튼은 물리 위치)에서만 인쇄 가능한 `code`를 직접 대응합니다. 글리프가 정확히 인쇄 가능한 한 문자일 때만 텍스트로 취급하세요. native 입력은 `Dead`, `Unidentified`, `Process`, `Enter` 같은 다중 문자 값도 보고하며 호스트는 이를 변환해서는 안 됩니다. native 레이아웃은 OS 키보드가 보고하는 모든 것을 전달하며(고정 연구 밖의 code 포함) 호스트는 모르는 code를 무시합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## 접근성

- 키보드 전체는 이름 붙은 `group`("Virtual keyboard")입니다. 각 클러스터는 그 안의 이름 붙은 `group`이고, 각 머리글은 `aria-expanded`를 가진 `<button>`입니다.
- 키는 접근 가능한 이름을 가진 버튼입니다. 한 글자 키는 레전드를, 이름 있는 키는 지역화된 이름(`Escape`, `Page Up`, `Num Lock` …)을 씁니다.
- 잠금 수정자는 `aria-pressed`를 노출하고, 눌린 키는 노출하지 않습니다. 누름은 토글이 아니기 때문입니다.
- native 레이아웃의 숨은 입력은 OS 키보드를 부르는 유일한 대상입니다. 시각적으로 숨겨지고 Tab 순서에서도 빠집니다(`tabindex="-1"`, 호출 버튼으로는 프로그래밍 방식으로 초점 가능). 화면 낭독기와 키보드 사용자에게는 이름 붙은 호출 버튼이 전달되고 숨은 입력이 아닙니다.
- 솔직한 한계: ergonomic과 gaming 형태에는 데드 키도, 조합 시퀀스도, 국제 레이아웃도 없습니다. 키보드는 순수 DOM code를 보내고 무엇이 찍히는지는 원격의 레이아웃이 정합니다.

## 관련 컴포넌트

- [RemoteInputDock](./remote-input-dock.md) — 보통 이 키보드를 팝오버에 담는 도크 바.
- [VirtualMousePad](./virtual-mouse-pad.md) — 같은 원격 제어 표면의 포인터 쪽.
