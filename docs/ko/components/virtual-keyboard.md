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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard`는 prop 다섯 개, 이벤트 두 개와 노출 메서드 하나를 받습니다:

- `layout`(`"native"`, `"virtual"`, `"gaming"`, 기본 `"native"`)이 키보드 형태를 고릅니다.
- `disabled`(기본 `false`)는 모든 키를 음소거합니다.
- `key`는 DOM `code` 이름(`KeyW`, `ShiftLeft`, `Digit1`, `Numpad7` …)으로 `(code: string, down: boolean)`을 보고합니다.
- `native` 레이아웃은 숨은 입력란이 보고한 `KeyboardEvent.key`를 세 번째 인수로 덧붙입니다. OS 소프트 키보드의 Shift/Caps와 모든 비 US 배열은 `code`가 아니라 `key`에만 담깁니다. 인쇄 가능한 텍스트를 변환하는 호스트(X11 keysym 레인, 텍스트 필드)는 반드시 `key`를 우선하고 버튼 레이아웃에서는 `code`로 폴백해야 합니다(버튼 레이아웃은 두 인수만 냅니다).
- `openSystemKeyboard()`(컴포넌트 ref에 노출)는 숨겨진 `<input>`을 포커스하고 Virtual Keyboard API가 있으면 `navigator.virtualKeyboard.show()`를 호출합니다. `disabled`일 때는 아무 일도 하지 않습니다. 컴포넌트는 자체 호출 버튼을 그리지 않습니다. 호스트가 자기 하단 바에 트리거 버튼(`HkIconButton`이 표준 컨트롤)을 그리고 `layout`이 `native`일 때 이 메서드를 호출합니다.

추가 prop 세 개와 이벤트 하나가 플랫폼과 코드 입력을 설정합니다. `platform`은 수정 키캡 이름을 고르고, `chordMode`는 수정 키를 래치할지 유지할지 고르며, `zones`는 열린 추가 영역을 제어하고(v-model:zones) `update:zones`는 영역 토글이 바뀔 때 다음 영역 목록을 보고합니다. 아래 절들이 정확한 동작을 설명합니다. 기존 prop과 이벤트의 의미는 그대로입니다.

## 세 가지 레이아웃

**native**는 시각적으로 숨겨진 `<input>` 하나뿐입니다 — 모바일 브라우저가 OS 키보드를 띄우기 전에 필요한 것입니다. 호스트 자신의 하단 버튼이 `openSystemKeyboard()`를 호출해 포커스합니다. 그 입력에 타이핑된 키는 다른 누름과 마찬가지로 `key`로 보고되므로 어떤 레이아웃이든 호스트는 하나의 스트림만 소비합니다.

**virtual**은 표준 ANSI 스타일 화면 키보드입니다. 다섯 개의 기본 행(숫자 행, QWERTY 행, 홈 행, Shift 행, 맨 아래 행)이 항상 보이며 물리 키보드 배열을 따릅니다. 추가 영역 — 기능 행(`Esc` + `F1`–`F12`), 탐색 클러스터(`Ins`/`Home`/`PgUp`, `Del`/`End`/`PgDn`과 화살표), 숫자 키패드 — 은 표준 툴팁이 있는 `HkIconButtonGroup` 아이콘 버튼 그룹으로 전환하며 기본은 **꺼짐**입니다. 기능 행은 기본 행 위에, 탐색 클러스터와 숫자 키패드는 기본 행 아래에 렌더링되며 팝오버가 넓으면 나란히, 좁으면 세로로 쌓입니다. 모든 행과 블록은 줄어들 수 있는 flex/grid 트랙이라 휴대폰 너비 팝오버에 맞고 가로 스크롤이 없습니다. 수정 키(`Shift`/`Ctrl`/`Alt`/`Meta`; `Caps Lock`은 여전히 일회성 탭)는 누름/래치 상태 기계를 따릅니다. `pointerdown`은 즉시 `down`을 내고 포인터를 캡처해(손가락이 키 밖으로 미끄러져도 누름 유지) `pointerup`/`pointercancel`로 끝납니다. 수정 키를 한 손가락으로 누른 채 다른 키를 탭하면 **코드**가 되어 다른 키의 `down`/`up`이 이미 낸 수정 키 `down` 뒤에 오고, 수정 키의 `up`은 자기 포인터가 풀릴 때 옵니다(래치 없음). 다른 키를 누르지 않은 짧은 탭은 수정 키를 **래치**하며(`aria-pressed="true"`, `data-latched`), 다음 비수정 키가 완료될 때 그 키 `up`을 먼저 낸 뒤 래치된 모든 수정 키를 역순으로 풉니다. 같은 래치된 수정 키를 다시 탭하면 풀립니다. `pointercancel`과 캡처 상실은 래치하지 않고 취소합니다.

**gaming**은 게임에 필요한 패드입니다. 왼손 아래 WASD, 엄지 아래 넓은 Space, 옆에 Shift와 Ctrl, 위에 숫자 1–6. 수정자는 잠금이 아니라 누르고 있는 동안 **유지**됩니다. 게임이 소비하는 것은 눌린 shift이고, 키를 놓으면 수정자도 놓습니다. gaming 레이아웃은 호환성을 위해서만 유지됩니다.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

모든 키는 실제 `<button>`입니다. 포커스 가능하고 키 자신의 접근 가능한 이름이 있으며 키보드 사용자도 활성화할 수 있습니다. 각 키는 물리 레전드(`Shift`, `Ctrl`, `Esc`, `Space` 등)를 표시하고 접근 가능한 이름은 현지화된 키 이름입니다. 순간 키(글자, 숫자, 공백, 화살표)는 `pointerdown`에 누르고 `pointerup`, `pointercancel`, 포인터 캡처 상실에 놓습니다. 누를 때 포인터를 캡처하므로 키 밖으로 미끄러져도 놓을 때까지 누름이 유지됩니다. 같은 키를 누른 채 다시 눌러도 아무것도 보고되지 않습니다 — down/up 쌍은 항상 맞습니다.

수정 키는 그 상태 기계가 활성일 때 `virtual`에서 설명한 누름/래치 기계를 따릅니다. 래치 기계(virtual 레이아웃의 기본 또는 `chordMode=true`)에서는 짧은 탭이 래치하고, 누르고 있으면 다음 키와 코드를 이루며, 다시 탭하면 래치가 풀리고, 다음으로 완료되는 비수정 키가 그 키의 `up` 뒤에 모든 래치를 풉니다. `chordMode=false`에서는 수정 키가 누름만 되고 래치되지 않습니다. `aria-pressed`가 래치 상태를 나타내므로 보조 기술은 래치된 수정 키를 토글로 읽습니다. 누르고 있는 수정 키는 토글이 아니므로 이를 노출하지 않습니다.

`disabled`는 키보드를 음소거합니다. 모든 키가 거부되고 컴포넌트에서 `key` 이벤트가 나가지 않으며, 영역 토글은 계속 동작합니다——토글은 `key`를 내지 않지만 다음 목록을 담은 `update:zones`를 냅니다(제어·비제어 어느 모드든, `disabled` 중에도). `disabled`를 켜거나 `layout`을 바꾸거나 컴포넌트를 언마운트하면 누르거나 래치된 모든 것—포커스 이동으로 추적되는 native 입력의 키 포함—을 풉니다. 제거된 키보드가 원격 수정 키를 눌린 채 남겨서는 안 되기 때문입니다. 레이아웃 전환은 추가 영역도 닫습니다. 비제어 목록은 조용히 빈 목록으로 초기화되고, 제어된 호스트는 빈 목록을 담은 `update:zones`를 받습니다.


호스트는 이 이벤트를 변환합니다. RDP 계열 호스트는 `code`를 스캔 코드로 직접 대응하고 글리프는 무시합니다. 콘솔 레인(X11 keysym) 호스트는 native 레이아웃이 덧붙인 글리프(이미 Shift 적용·배열대로正确的 문자)를 우선하고, 글리프가 없는 버튼 레이아웃(버튼은 물리 위치)에서만 인쇄 가능한 `code`를 직접 대응합니다. 글리프가 정확히 인쇄 가능한 한 문자일 때만 텍스트로 취급하세요. native 입력은 `Dead`, `Unidentified`, `Process`, `Enter` 같은 다중 문자 값도 보고하며 호스트는 이를 변환해서는 안 됩니다. native 레이아웃은 OS 키보드가 보고하는 모든 것을 전달하며(고정 연구 밖의 code 포함) 호스트는 모르는 code를 무시합니다.

## 플랫폼 수정 키

`platform`은 수정 키의 키캡과 접근 가능한 이름만 바꿉니다. "windows"(기본)은 Ctrl / Alt / Win, "macos"는 Control / Option / Command, "linux"는 Ctrl / Alt / Super를 보여 줍니다. 내보내는 DOM `code` 값은 모든 플랫폼에서 동일합니다——ControlLeft, AltLeft, MetaLeft 등——따라서 호스트의 키 매핑은 선택한 플랫폼에 의존하지 않습니다.

## 코드 모드와 영역

`chordMode`는 수정 키 상태 기계를 고릅니다. 설정하지 않으면 레이아웃 기본(virtual은 래치, gaming은 유지)을 따르고, `true`는 어느 레이아웃에서든 수정 키 짧은 탭을 코드 입력을 위해 래치하며, `false`는 수정 키를 항상 유지로 만듭니다——누르면 down, 떼면 up, 래치 없이 `aria-pressed`도 내지 않습니다. 무언가를 누른 채 `chordMode`를 바꾸면 레이아웃 전환처럼 키보드가 쥔 모든 것을 풉니다.

`zones`는 추가 영역 목록을 제어된 `v-model:zones` 값으로 만듭니다. 호스트는 열린 영역 이름——`function`, `navigation`, `numpad`——을 넘기고 툴바가 바뀔 때 다음 목록을 담은 `update:zones`를 받습니다. `zones`가 설정되지 않으면 컴포넌트가 목록을 소유하고 모든 영역이 닫힌 상태에서 시작하므로 기존 호스트는 바꿀 것이 없습니다. `layout`를 바꾸면 추가 영역을 닫습니다. 비제어 목록은 `update:zones`를 내지 않고 빈 목록으로 초기화되고, 제어된 호스트는 빈 목록을 담은 `update:zones`를 받습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## 접근성

- 키보드 전체는 레이블이 있는 `group`("Virtual keyboard")입니다. 추가 영역은 레이블이 있는 `group`이고 영역 토글 그룹은 `HkIconButtonGroup`(multiple 모드) 아이콘 버튼으로, 표준 툴팁과 `aria-pressed`를 가집니다.
- 키는 접근 가능한 이름을 가진 버튼입니다. 한 글자 키는 레전드를, 이름 있는 키는 지역화된 이름(`Escape`, `Page Up`, `Num Lock` …)을 씁니다.
- 래치된 수정 키는 `aria-pressed`를 노출합니다. 누르고 있는 키나 수정 키는 누름이 토글이 아니므로 노출하지 않습니다.
- native 레이아웃의 숨겨진 입력은 OS 키보드를 띄우는 유일한 대상입니다. 시각적으로 숨겨지고 Tab 순서에서 빠져 있습니다(`tabindex="-1"`, `openSystemKeyboard()`로 프로그래밍 방식 포커스 가능). 호스트 자신의 하단 버튼이 보이는 컨트롤이고 컴포넌트는 그리지 않습니다.
- 솔직한 한계: virtual과 gaming 형태에는 데드 키도, 조합 시퀀스도, 국제 레이아웃도 없습니다. 키보드는 순수 DOM code를 보내고 무엇이 찍히는지는 원격의 레이아웃이 정합니다.

## 관련 컴포넌트

- [RemoteInputDock](./remote-input-dock.md) — 보통 이 키보드를 팝오버에 담는 도크 바.
- [VirtualMousePad](./virtual-mouse-pad.md) — 같은 원격 제어 표면의 포인터 쪽.
