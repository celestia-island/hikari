---
title: 동작 타일 그리드
icon: layout-grid
component:
  layer: layer3
  group: window-desktop
  order: 155
  vue: HkActionTileGrid
---

# ActionTileGrid

`HkActionTileGrid`는 동작 타일 그리드입니다. 아이콘 위에 레이블, 그 아래 선택적 설명을 두는 누를 수 있는 버튼으로, "화면 방향 전환", "모든 창 표시", "데스크톱 표시" 같은 단발 원격 동작에 사용합니다. 선택 상태는 없습니다. 누를 때마다 `action(item)`을 발생시키고 실제 작업은 호스트가 수행합니다.

- 원격 화면의 단발 명령 묶음을 고정 또는 가변 CSS 그리드로 배치할 때 사용합니다.
- 선택 그리드가 아닙니다. 선택 상태가 남는 타일도 체크 칸도 없습니다. 집합에서 값을 고르려면 `HkSelectionGrid`, 항목 추가나 드롭에는 [AddTile](./add-tile.md)을 사용하세요.
- 이 컴포넌트는 **Vue 전용**입니다. Rust 미러가 없습니다.

## 임포트

```tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
```

`HkActionTileGrid`는 `items`(필수), `label`(필수), `columns`(`2`, `3`, `4`, 기본 `2`), `minItemWidth`, `dense`(기본 `false`)를 받고 `action(item)`을 발생시킵니다.

## 실제 예제

각 타일은 눌렸을 때 자기 항목을 보고합니다. 그것이 방향 잠금인지 노드 동작인지는 호스트가 정합니다.

```hikari tsx
import { HkActionTileGrid, type HkActionTileItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: HkActionTileItem[] = [
  { key: "rotate", label: "Switch orientation", description: "Lock landscape" },
  { key: "windows", label: "Show all windows" },
  { key: "desktop", label: "Show desktop", tone: "danger" },
  { key: "lock", label: "Lock screen", disabled: true },
];
const log = ref<string[]>([]);

export default () => (
  <div>
    <HkActionTileGrid
      label="Remote actions"
      items={items}
      columns={2}
      onAction={(item: HkActionTileItem) => {
        log.value = [...log.value, item.label].slice(-4);
      }}
    />
    <p>{log.value.join(" · ") || "No action yet."}</p>
  </div>
);
```

비활성 **Lock screen** 타일은 보이지만 누를 수 없고, danger 색의 **Show desktop** 타일은 다른 타일처럼 이벤트를 발생시킵니다.

## 레이아웃과 동작

각 타일은 너비가 꽉 찬 `button.hk-action-tile`이며 아이콘이 레이블 위, 선택적 설명이 아래에 옵니다. `columns`는 `2`, `3`, `4`개의 동일 폭 트랙을 가진 고정 CSS 그리드를 설정합니다. `minItemWidth`를 설정하면 가변 트랙으로 바뀌고 각 트랙은 적어도 그 폭(컨테이너 폭이 상한)을 가지며 `columns`보다 우선합니다. `dense`는 패딩과 간격을 좁힙니다. 640px 미만에서는 고정 3열·4열 그리드가 2열로 접히고, 420px 미만에서는 모든 고정 그리드가 1열로 접힙니다.

항목의 `disabled`는 네이티브 버튼 속성으로 전달되고 `action`을 억제합니다. `tone: "danger"`는 기존 danger 토큰으로 타일을 칠하며 새 색을 추가하지 않습니다. `icon` 필드는 컴포넌트나 Vue VNode를 받고 `aria-hidden`으로 렌더링합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkActionTileItem[]>` | — | ✓ |
| `columns` | `Number as PropType<ActionTileGridColumns>` | `2` | — |
| `minItemWidth` | `Number` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `dense` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `action` | `HkActionTileItem` |

<!-- api:end -->

## 접근성

- 루트는 `role="group"`이며 필수 `label`이 이름을 제공합니다. 그 문자열은 호스트가 현지화합니다.
- 각 타일은 네이티브 `<button type="button">`이고 레이블이 접근 가능한 이름입니다. 포커스, Tab 순서, Enter/Space 활성화는 플랫폼에서 옵니다.
- 아이콘 래퍼는 `aria-hidden`이므로 보조 기술은 레이블을 한 번만 읽고 아이콘 이름을 중복해 읽지 않습니다.
- 그리드는 `aria-pressed`나 선택 상태를 노출하지 않습니다. 이것들은 토글이 아니라 동작입니다. 비활성 타일은 네이티브 `disabled` 속성을 쓰고 `action`을 발생시키지 않습니다.

## 관련 컴포넌트

- [ShortcutBar](./shortcut-bar.md) — 원격 키보드 위의 단축키 칩 줄.
- [AddTile](./add-tile.md) — 목록을 늘리기 위한 점선 추가/드롭 타일.
- [SectionCard](./section-card.md) — 동작 타일 행을 보통 감싸는 섹션 상자.
