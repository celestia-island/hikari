---
title: 보조 인셋
icon: list-indent-increase
component:
  layer: layer1
  group: buttons
  order: 60
  vue: HkSupplementInset
---

# SupplementInset 보조 인셋

`HkSupplementInset`은 버튼 표면의 보조 슬롯입니다: 두 번째 컨트롤 — “…” 메뉴 버튼, 설정 글리프 — 으로, 표면이 정지 상태일 때는 공간을 차지하지 않다가, 사용자가 호버하거나 포커스할 때, 또는 호스트가 드러낼 때 주 컨트롤 옆으로 미끄러지듯 열립니다.

- 그것 자체는 버튼이 아닙니다. 호스트가 제공하는 두 형제 컨트롤을 배치할 뿐이며, 독립형 아이콘 버튼에는 [HkIconButton](./icon-button.md)을 사용하십시오.
- 행이 호버될 때까지 동작 묶음 전체를 숨기려면 [HkHoverRevealAction](./hover-reveal-action.md)을 사용하십시오. 이는 콘텐츠를 밀어내는 대신 확장부를 겹쳐 놓습니다.

## 임포트

```tsx
import { HkSupplementInset } from "@celestia-island/hikari";
```

이 컴포넌트는 Vue 라이브러리에만 있으며, Rust 미러가 없습니다.

## 구조

이 컴포넌트에는 두 개의 슬롯이 있습니다. `default`는 주 컨트롤이고 `supplement`는 추가 컨트롤입니다. 둘은 하나의 표면 안에서 형제 컨트롤로 배치됩니다 — 버튼은 버튼을 담을 수 없으므로 보조 컨트롤을 주 버튼 안에 중첩해서는 결코 안 됩니다. 보조 컨트롤이 열리는 너비는 그 내용으로부터 측정되므로, 호스트는 픽셀을 전혀 선언하지 않습니다.

## 호버와 포커스로 드러내기

`revealOnHover`는 기본적으로 켜져 있습니다: 포인터를 인셋 위로 옮기거나 그 안에 포커스하면 보조 컨트롤의 열이 열립니다 — 주 콘텐츠는 왼쪽으로 밀리고 보조 컨트롤이 페이드 인됩니다. 전환은 애니메이션 컨텍스트를 따르므로, reduced-motion 사용자는 즉각적인 상태를 얻습니다.

```hikari tsx
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => (
  <HkSupplementInset
    v-slots={{
      default: () => <HkButton variant="secondary">Filter</HkButton>,
      supplement: () => <HkIconButton icon="Settings" aria-label="Filter settings" />,
    }}
  />
);
```

## 클릭으로 토글

`revealed`는 제어형 소스입니다: 이미 활성인 옵션을 누를 때 호스트가 이를 뒤집으며, 이는 호버가 없는 터치 경로이기도 합니다. `closed`는 호스트의 눌러 끄기 상태입니다: 호버가 남아 있어도 보조 컨트롤을 닫힌 채로 유지하므로, 터치 화면에서 토글로 끄는 동작이 탭이 남기는 끈적한 호버에 되돌려지는 대신 관찰 가능한 결과로 나타납니다.

```hikari tsx
import { ref } from "vue";
import { HkButton, HkIconButton, HkSupplementInset } from "@celestia-island/hikari";

export default () => {
  const open = ref(false);
  return (
    <HkSupplementInset
      revealed={open.value}
      closed={!open.value}
      v-slots={{
        default: () => (
          <HkButton
            onClick={() => {
              open.value = !open.value;
            }}
          >
            {open.value ? "Hide details" : "Details"}
          </HkButton>
        ),
        supplement: () => <HkIconButton icon="Pencil" aria-label="Edit details" />,
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `revealed` | `Boolean` | `false` | — |
| `closed` | `Boolean` | `false` | — |
| `revealOnHover` | `Boolean` | `true` | — |
| `reserve` | `Boolean` | `false` | — |

<!-- api:end -->

## 접근성

- 정지 상태에서 보조 컨트롤은 `visibility: hidden`입니다: 접근성 트리 밖에 있고 Tab으로 도달할 수 없습니다. 드러내면 가시성이 즉시 뒤집히며 — 너비와 불투명도만 애니메이션됩니다.
- 키보드 사용자는 focus-within을 통해 보조 컨트롤에 도달합니다: 주 컨트롤에서 Tab을 누르면 포커스가 그 안으로 옮겨 가기 전에 열이 드러납니다.
- 아이콘만 있는 보조 컨트롤에는 자체 `aria-label`을 주십시오.

## 관련 컴포넌트

- [Button](./button.md) — 주 슬롯의 흔한 점유자입니다.
- [HkIconButton](./icon-button.md) — 보조 슬롯의 흔한 점유자입니다.
- [HkHoverRevealAction](./hover-reveal-action.md) — 행 동작을 위한 겹침형 대안입니다.
