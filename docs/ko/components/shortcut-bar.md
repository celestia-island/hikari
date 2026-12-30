---
title: 단축키 바
icon: command
component:
  layer: layer3
  group: window-desktop
  order: 145
  vue: HkShortcutBar
---

# ShortcutBar

`HkShortcutBar`는 원격 세션의 화면 키보드 위에 놓이는 단축키 버튼 줄입니다. 가로로 스크롤되는 한 줄의 동작 버튼으로, 각 버튼은 레이블과 선택적인 `HkKbd` 조합 키를 표시합니다. 키보드 상태도 전송도 소유하지 않습니다. 버튼을 누르면 `action(item)`을 발생시키고, 그 항목을 키 시퀀스나 그것이 이름하는 동작으로 매핑하는 것은 호스트입니다.

- 원격 키보드 위에 놓는 호스트의 자주 쓰는 조합 키 줄("Space / Ctrl+f / 화살표" 행)에 사용합니다. 한 번 누르면 하나의 호스트 동작입니다.
- 버튼은 **동작** 버튼이지 필터나 토글 칩이 아닙니다. 선택 상태가 남는 항목은 없습니다. 줄에서 값을 고르거나 필터를 토글할 때는 [Tabs](./tabs.md)나 [PillToggleGroup](./pill-toggle-group.md)을 사용하세요.
- 이 컴포넌트는 **Vue 전용**입니다. Rust 미러가 없습니다.

## 임포트

```tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
```

`HkShortcutBar`는 `items`(필수), `ariaLabel`(필수), `disabled`(기본 `false`)를 받고 `action(item)`을 발생시킵니다.

## 실제 예제

줄은 눌린 항목을 보고하고 단축키의 의미는 호스트가 정합니다. 여기의 핸들러는 받은 레이블과 조합 키만 기록합니다.

```hikari tsx
import { HkShortcutBar, type HkShortcutBarItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkShortcutBarItem[] = [
  { key: "copy", label: "Copy", chord: "Ctrl+C" },
  { key: "paste", label: "Paste", chord: "Ctrl+V" },
  { key: "save", label: "Save", chord: "Ctrl+S" },
  { key: "undo", label: "Undo", chord: "Ctrl+Z", disabled: true },
];
const last = ref("No shortcut pressed.");

export default () => (
  <div>
    <HkShortcutBar
      ariaLabel="Common shortcuts"
      items={items}
      onAction={(item: HkShortcutBarItem) => {
        last.value = `${item.label} (${item.chord ?? "no chord"})`;
      }}
    />
    <p>{last.value}</p>
  </div>
);
```

비활성 항목이나 비활성 줄은 이벤트를 발생시키지 않습니다. 예제는 **Undo**만 비활성으로 유지하고 나머지 세 버튼은 살아 있습니다.

## 레이아웃과 동작

줄은 버튼을 줄바꿈 없는 한 줄 가로 스크롤 행으로 배치하며, 줄이 트랙보다 넓으면 가로로 스크롤합니다. 스크롤바는 숨겨지고 가로 오버스크롤은 내부에 갇힙니다. 각 버튼은 `flex: none`이므로 긴 줄은 레이블을 찌그러뜨리지 않고 스크롤합니다. 각 항목은 선택적 장식 아이콘, 레이블, 그리고 `chord`가 설정된 경우 `HkKbd` 키캡 열을 렌더링합니다.

줄의 `disabled`는 모든 버튼을 비활성화하고 항목의 `disabled`는 그 항목만 비활성화합니다. 두 상태 모두 네이티브 `disabled` 속성으로 전달되며 `action`을 발생시키지 않습니다. `icon` 필드는 컴포넌트나 Vue VNode를 받고 항상 `aria-hidden`으로 렌더링합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkShortcutBarItem[]>` | — | ✓ |
| `ariaLabel` | `String` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `action` | `HkShortcutBarItem` |

<!-- api:end -->

## 접근성

- 루트는 `role="group"`이며 필수 `ariaLabel`이 이름을 제공합니다. 그 문자열은 호스트가 현지화합니다.
- 각 항목은 네이티브 `<button type="button">`이고 레이블이 접근 가능한 이름입니다. 따라서 Tab 순서, 포커스, Enter/Space 활성화는 플랫폼에서 옵니다.
- 조합 키는 `HkKbd`로 렌더링되며 계약상 `aria-hidden`입니다. 낭독되어야 하는 단축키는 항목 레이블이나 호스트의 설명에 넣어야 합니다.
- 줄은 `aria-pressed`나 선택 상태를 노출하지 않습니다. 항목은 토글이 아니라 동작입니다. 비활성 항목은 네이티브 `disabled` 속성을 사용합니다.

## 관련 컴포넌트

- [VirtualKeyboard](./virtual-keyboard.md) — 이 줄이 보통 위에 놓이는 화면 키보드.
- [RemoteInputDock](./remote-input-dock.md) — 키보드 패널을 담는 도크 바.
- [ActionTileGrid](./action-tile-grid.md) — 단발 원격 명령을 위한 동작 타일 그리드.
