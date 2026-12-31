---
title: 원격 입력 독
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock 원격 입력 독

`HkRemoteInputDock`은 원격 제어 다이얼입니다: 원격 세션 표면 위의 모서리에 고정된 플로팅 버튼으로, 펼치면 원격 입력 컨트롤 카드가 됩니다 — 포인터 모드 스위치(직접 터치 또는 가상 마우스), 왼쪽 / 가운데 / 오른쪽 길게 누르기 버튼 패드, 휠 위와 휠 아래 탭, 그리고 호스트 자체의 뷰 컨트롤을 위한 슬롯입니다.

이것은 엄지 하나로 패드 버튼을 누르는 동안 다른 엄지로 캔버스를 조작하는 한 가지 상호작용에 대한 휴대폰·데스크톱 공통의 해답입니다. 독은 포인터 상태도 트랜스포트도 소유하지 않습니다 — 버튼 비트와 휠 노치를 호스트가 공급하는 `actions` 객체로 보고하고, 그 의미는 호스트가 결정합니다.

- 독 아래의 표면이 세션이 구동하는 원격 화면일 때마다 사용하십시오: 원격 데스크톱, 노드 콘솔, 포인터가 있는 미디어 패널 등입니다.
- 독은 제어 표면이지 세션 자체가 아닙니다: 여기의 어떤 것도 연결을 열거나 프레임을 렌더링하지 않습니다.
- 이 컴포넌트는 **Vue 전용**입니다 — Rust 크레이트에는 원격 입력 표면이 없습니다.
- 같은 컴포넌트가 두 번째 형태인 독 바도 입니다. `items`를 넘기면 떠 있는 다이얼이 아래쪽 아이콘 좌석의 행이 되고, 각 좌석은 이름 있는 슬롯을 내용으로 하는 앵커된 팝오버를 엽니다. `collapsed`를 넘기면 어느 형태든 호스트 아래쪽 가장자리의 얇은 손잡이로 접힙니다 — 원격 세션을 넘겨받은 상태입니다.

## 임포트

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock`은 여덟 개의 prop과 세 개의 v-model을 받습니다.

- `mode`(`"direct"` 또는 `"virtual"`, 기본값 `"direct"`)는 `v-model:mode`입니다 — 컴포넌트는 `update:mode`를 발생시키며 스스로 값을 바꾸지 않습니다.
- `actions`(`RemoteButtonActions | null`, 기본값 `null`)는 호스트의 트랜스포트 클로저입니다. 이 값이 없으면 패드는 **비활성화** 상태로 렌더링됩니다.
- `hidden`(기본값 `false`)은 다이얼 전체를 숨깁니다. 예를 들어 활성 세션이 없을 때입니다.
- `items`(`HkRemoteDockItem[]`, 기본 `[]`)는 독 바의 좌석 목록입니다. 빈 목록은 다이얼 형태를 유지하므로 기존 소비자는 영향을 받지 않습니다.
- `collapsed`(기본 `false`)는 `v-model:collapsed`입니다. 손잡이에서 펼치면 `false`를, Escape나 바깥 pointerdown은 `true`를 냅니다.
- `sheetOnMobile`(기본 `false`)은 각 좌석의 `HkPopover`로 전달됩니다. 모바일 너비(768px 미만)에서는 열린 좌석 패널이 앵커된 팝오버 대신 바텀 시트(클릭 가능한 스크림, `aria-modal` 패널, 닫기 버튼이 있는 제목 행)로 도킹됩니다. 데스크톱 너비와 v1 다이얼 카드는 변경되지 않습니다.
- `open`(기본 `undefined`)은 `v-model:open`입니다 — 호스트가 소유하는 열린 좌석 키입니다. 생략하면 도크는 내부의 단일 열린 좌석 상태를 유지하고, 전달하면(`null` 포함) 도크가 prop을 따르며 사용자 동작은 상태를 바꾸지 않고 `update:open`을 발생시킵니다. 그래서 호스트는 연결 시 키보드 같은 좌석을 자동으로 열 수 있습니다.
- `popPadding`(기본 `undefined`)은 공유 컨테이너 패딩 단계를 모든 좌석의 `HkPopover`(`padding`)로 전달합니다. 설정하지 않으면 팝오버 자체 여백을 그대로 유지하고, 어떤 `HkPad` 단계(`"none"`, `"xs"`, `"sm"`, `"md"`, `"lg"`)든 주면 호스트 CSS 덮어쓰기 없이 패널 본문에 그 표준 내용 프레임을 줍니다.

기본 슬롯은 호스트 자체의 뷰 컨트롤(맞춤/채움, 가로 방향 잠금)이며, 카드 안 패드 아래의 행으로 렌더링됩니다. 독 바 형태에서는 가로 막대의 선두 자리로 렌더링됩니다.

## 트랜스포트 계약

`RemoteButtonActions`에는 정확히 두 개의 메서드가 있고, 둘 다 의도적으로 순진합니다:

- `setButtons(padHeldMask)`는 모든 전환에서 **패드 자체가 누르고 있는 비트** — 지금 패드가 누르고 있는 것의 절대 마스크 — 를 받습니다. 전역 눌림 집합이 *아닙니다*. 호스트는 와이어 프레임을 보내기 전에 이것을 다른 모든 보유자(가상 포인터 자신의 눌림 상태, 다른 표면의 누름)와 합집합해야 합니다. 그대로 전달하면 함께 사는 보유자의 비트를 놓아 버립니다.
- `wheel(units)`는 호스트의 현재 포인터 위치에서 세로 노치를 받습니다. 양수는 위로, 즉 운영자 반대 방향으로 스크롤합니다.

마스크 관례는 노드 콘솔 캔버스가 이미 쓰는 UI 마스크입니다: 비트 0이 왼쪽, 비트 1이 **가운데**, 비트 2가 오른쪽이며, `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`로 내보냅니다. 의도적으로 VNC 마스크(비트 1이 오른쪽)가 *아닙니다*. VNC 형태의 트랜스포트를 타는 호스트는 자기 경계에서 다시 매핑합니다.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

예제가 어둡고 의도적으로 치수 없는 “세션 표면”을 칠하는 이유는, 독이 포함 블록을 기준으로 `absolute`로 자리 잡기 때문입니다: `position: relative`인 상자가 기준이며, 그것이 없으면 가장 가까운 위치 지정 조상으로 날아갑니다.

## 누름 의미: 패드, 휠, 닫기

패드의 세 버튼은 포인터 전용입니다: `pointerdown`이 누르고, `pointerup`, `pointerleave`, `pointercancel`이 모두 놓습니다. 모든 전환이 패드의 현재 눌림 마스크를 `setButtons`로 보내므로 버튼 밖으로 드래그하면 놓아집니다 — 포인터가 엘리먼트를 떠났다고 원격에서 버튼이 걸린 채로 남는 일은 없습니다.

패드를 누르고 있으면 카드가 열린 채 유지됩니다: 패드 비트가 하나라도 눌려 있는 동안 바깥 `pointerdown` 닫기는 **물러납니다**. 이것이 대표적인 휴대폰 흐름 — 엄지 하나는 누르고, 다른 하나는 캔버스 조작 — 이며, 닫기가 단순한 바깥 `click` 핸들러가 아닌 이유입니다.

모든 해체 경로가 강제로 놓습니다: Escape, 열린 상태에서 `hidden`이 true로 바뀜, 언마운트 모두 눌림 비트를 0으로 만들고 `setButtons(0)`을 보냅니다. 따라서 제거된 버튼이 원격을 걸린 상태로 남길 수 없습니다. 제스처 도중 `actions` 객체가 사라져도(세션 유실) 놓습니다. 그렇지 않으면 비활성화된 패드가 누름을 끝내는 `pointerup`을 삼키기 때문입니다.

휠 버튼은 평범한 클릭입니다: `↑`는 `wheel(1)`을, `↓`는 `wheel(-1)`을 보냅니다.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

세션을 끊으면 `actions`가 null이 되고, 패드는 비활성화되며, 눌려 있던 것은 로그에 마지막 `buttons 0`을 남기고 놓아집니다. 활성 세션 실패 경로를 눈에 보이게 한 것입니다.

## 모드, 숨은 다이얼, 호스트 슬롯

모드 스위치는 실제 `radiogroup`입니다: `role="radio"`, `aria-checked`, 이동하는 tabindex(활성 항목만 Tab 정지점), 화살표 키 처리를 가진 두 버튼이며, Left와 Right가 두 모드를 토글하고 `update:mode`를 호출합니다. 컴포넌트는 선택을 절대 저장하지 않으므로 호스트의 `v-model`이 진실입니다.

`hidden`이면 아무것도 렌더링하지 않으며(컴포넌트가 `null`을 반환합니다), 카드가 열린 상태에서 true로 바뀌면 먼저 카드를 닫습니다 — 눌린 비트를 모두 놓고 문서 리스너를 물러나게 하므로, 보이지 않는 독이 앱 전체의 Escape를 계속 삼키는 일은 없습니다.

`Escape`와 바깥 `pointerdown` 리스너는 `document`의 **캡처** 단계에 있으므로, 독이 조상 모달보다 먼저 닫힐 수 있습니다. Escape는 독이 열려 있고 숨겨지지 않은 동안 `preventDefault`와 `stopPropagation`을 호출합니다.

기본 슬롯은 카드 자체의 행 안, 패드 아래에 렌더링됩니다 — 맞춤/채움, 가로 방향 잠금, 그 밖에 소유 표면이 추가하는 뷰 컨트롤을 두는 자리입니다.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## 독 바(`items`)와 접힌 손잡이(`collapsed`)

독 바의 좌석은 호스트의 어휘입니다. 독은 독인 방법을 알지만 좌석이 무엇을 하는지는 모릅니다.

- `key` — 좌석의 안정적인 식별자.
- `icon` — 컴포넌트(lucide-vue-next가 전체 세트 제공).
- `label` — 좌석의 접근 가능한 이름과 팝오버 제목(호스트가 번역).
- `disabled` — 선택. 좌석이 팝오버를 열 수 없습니다.
- `popover` — 독이 그 좌석의 팝오버 안에 렌더하는 **슬롯 이름**.
- `active` — 선택. 지속 선택 하이라이트(열린 좌석도 활성으로 셉니다).
- `badge` — 선택. `HkCornerBadge`로 렌더하는 모서리 개수 배지 `{ count, max?, label? }`이며, 호스트가 `label`을 주지 않으면 장식입니다.

독은 좌석마다 `HkPopover` 하나를 버튼 위에 앵커해(`placement="top"`) 렌더하고, 한 번에 하나만 엽니다. 컴포넌트 자체는 패널을 갖지 않습니다. 모드 선택기, 클립보드 기록, 파일 탐색기 — 모든 패널은 호스트 콘텐츠이며, 이런 팝오버 안 모드 선택기의 표준은 `HkTabs variant="segmented"`(세그먼트 라디오 그룹)이고 새 컨트롤을 만들지 않습니다.
각 좌석은 표준 `HkTooltip`으로 감싼 `HkIconButton`이며 그 텍스트는 좌석의 `label`입니다. v1 다이얼도 같은 툴팁을 접근 가능한 이름으로 가집니다. 열린 패널의 콘텐츠는 팝오버 안으로 제한되며(`max-height: min(60dvh, 32rem)`, `overflow-y: auto`, `overscroll-behavior: contain`), 추가 영역이 있는 가상 키보드나 긴 기록처럼 높은 패널은 화면을 덮는 대신 내부에서 스크롤합니다. `HkPopover` 자체 패널은 다른 사용자를 위해 그대로입니다.

`collapsed`는 어느 형태든 호스트 아래쪽 가장자리에 전체 너비의 약 6px 띠(레이블 “Show remote tools”)로 접습니다. 그 띠를 누르면(마우스, 펜, 터치 모두) 도크가 펼쳐지며 `update:collapsed(false)`를 냅니다. 호버는 띠를 밝힐 뿐입니다(원격 기계의 작업 표시줄이 같은 아래쪽 가장자리를 쓰기 때문에 호버로 열면 화면을 가립니다). Escape나 바깥 pointerdown은 잡은 상태를 접고 `update:collapsed(true)`를 냅니다. 접힌 도크는 무관한 상호작용으로 절대 펼쳐지지 않습니다. 손잡이가 그것을 여는 곳이고, 손잡이에 대한 키보드 초점이 문서화된 두 번째 입구이며 초점은 첫 컨트롤로 갑니다. Escape를 삼키는 것은 키가 도크나 열린 좌석 패널을 향할 때뿐입니다. 다른 곳의 키는 그대로 전달되므로 잡은 상태가 초점 있는 원격의 Esc를 훔치지 않습니다.

다음 예는 새 형태의 끝에서 끝까지의 사용법입니다. 두 좌석이 각각 슬롯 패널을 갖고, 접힌 손잡이는 독자가 직접 펼칠 수 있습니다.

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## 좌석 상태: active, badge, 제어된 open

`active`는 좌석을 지속 선택 상태로 표시하며, 기본 좌석 변형은 그 플래그나 열린 팝오버를 따릅니다 — 좌석은 패널이 열려 있는 동안 활성으로 세고, 호스트가 `active`를 설정하면 패널이 닫힌 뒤에도 하이라이트를 유지합니다. 활성 좌석은 `data-active="true"`와 `aria-current="true"`를 렌더합니다 — 좌석은 패널을 열므로 현재 목적지 의미론이 알맞습니다.

`badge`는 `HkCornerBadge` 기본 요소를 통해 표준 모서리 개수 표시를 렌더합니다 — `max`를 넘으면 "9+"로 자르고 0이면 숨깁니다. 호스트가 `label`을 제공해 개수에 이름을 붙이지 않는 한 표시는 장식(aria-hidden)으로 남습니다.

`open`은 `v-model:open`입니다 — 생략하면 도크가 내부의 단일 열린 좌석 상태를 유지하고, 바인딩하면 도크가 prop을 따르며 좌석 누름·Escape·바깥 닫기는 `update:open`을 발생시킵니다(닫기는 `null`). `popPadding`은 공유 컨테이너 패딩 단계(`none`, `xs`, `sm`, `md`, `lg`)를 모든 좌석 팝오버로 전달하고, 휴대폰 폭(<768px)에서는 바가 한 줄로 유지되며 32px 소형 좌석, 가로 스크롤, 숨긴 스크롤바를 갖춥니다.

## 접근성

- 다이얼은 `aria-expanded`와 접근 가능한 이름 “Remote input”을 가진 `<button>`입니다. 모드 버튼은 `aria-checked`만(`role="radio"` 계약) 가지므로, 고른 모드의 이름은 별도 상태 줄이 아니라 라디오 그룹(“Pointer mode”)을 통해 보조 기술에 전달됩니다.
- 모드 라디오 그룹은 Left / Right 화살표 동작을 광고하지만 Home / End를 구현하지 않고, 전환 외의 랩 키 처리도 없습니다. 두 키 모두 그저 현재 모드를 뒤집습니다.
- 패드 버튼은 **포인터 전용**입니다: `pointerdown` / `pointerup`에 반응하며 `click`이나 키보드 누름에는 반응하지 않습니다. 키보드 사용자가 포커스는 줄 수 있지만(실제 버튼입니다) 활성화는 아무것도 하지 않으며, 이는 실수가 아니라 누름 제스처의 정직한 한계입니다. 반면 휠 버튼은 평범한 `onClick` 핸들러이므로 키보드에서도 동작합니다.
- 패드와 모드 그룹은 카드 안의 레이블이 붙은 두 `group`이므로, 카드는 “Remote input controls”와 자체 이름을 가진 두 클러스터를 안내합니다.
- `actions`가 없으면 패드 버튼이 `disabled`가 되어 Tab 순서에서 빠지고 사용할 수 없다고 안내됩니다 — 독이 그저 무기력해 보이는 데 그치지 않습니다.
- 아이콘 전용 좌석과 다이얼은 모두 표준 `HkTooltip`(`HkIconButtonGroup` 패턴)으로 감싸져 있어, 좌석의 접근 가능한 `label`이 호버 힌트이기도 합니다. 좌석 자체의 `aria-label`은 접근 가능한 이름으로 남습니다.
- Escape는 카드를 닫고, 배경 리스너가 무장된 동안 `preventDefault` + `stopPropagation`을 호출합니다. 숨겨진 독은 아무것도 삼키지 않습니다. 포커스 경로는 브라우저 기본값입니다: 가두지도, 복원하지도 않습니다.
- 독은 z-index 3의 `position: absolute`로, 세션 표면 위이자 가상 커서 위에 있습니다 — 표면 위의 크롬이므로, 자기 영역 아래의 세션을 구동했을 포인터 이벤트를 대신 받습니다.

## 관련 컴포넌트

- [DockBar](./dock-bar.md) — 컨트롤이 원격 입력 패드가 아닐 때 세션 표면을 위한 범용 플로팅 도구 바입니다.
- [VirtualKeyboard](./virtual-keyboard.md) — 독 좌석이 보통 팝오버에서 여는 화면 키보드.
- [VirtualMousePad](./virtual-mouse-pad.md) — planar 버튼 좌석을 이 독 바에 두는 포인터 표면.
- [Fab](./fab.md) — 이 독의 다이얼이 따르는 플로팅 액션 버튼 문법입니다.
