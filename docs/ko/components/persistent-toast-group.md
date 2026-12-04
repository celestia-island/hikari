---
title: PersistentToastGroup 상시 토스트 그룹
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup 상시 토스트 그룹

`HkPersistentToastGroup`은 크롬 바용 [PersistentToast](./persistent-toast.md) 칩 행입니다. 호출자 순서대로 처음 `maxVisible`개의 자식을 렌더링하고 나머지를 수동적인 "+N" 카운터로 접습니다. 자체 상태도 타이머도 소유하지 않습니다. 각 칩이 상세 카드와 자체 수명을 유지합니다.

- 바에 상태 칩 하나나 둘을 둘 자리는 있지만 페이지가 동시에 더 많은 조건(로딩 중인 작업 셋, 여러 상류 장애)을 지닐 수 있을 때 쓰십시오.
- 오버플로 카운터는 **수동적 텍스트**입니다. 버튼이 아니고 아무것도 열지 않습니다. 숨은 칩에 도달할 수 있게 하려는 호스트는 그것들을 다른 곳(상태 팝오버, 상세 페이지)에 두어야 합니다. 이 그룹은 대신 해 주지 않습니다.
- 칩 하나에 오버플로가 없다면 평범한 [PersistentToast](./persistent-toast.md)입니다. 이 래퍼는 개수가 예산을 넘을 수 있을 때만 존재 가치가 있습니다.

## 임포트

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

Vue 컴포넌트는 `HkPersistentToastGroup`과 `HPersistentToastGroup`으로 내보내집니다. Rust 형태는 `PersistentToastGroup(PersistentToastGroupProps { … })`입니다.

그룹 안에서 `detail` 카드를 지닌 칩은 `PortalProvider` 밖에서 패닉합니다. 카드의 열림 경로가 `use_portal()`을 호출하고, 이것이 공급자의 컨텍스트를 `expect()`하기 때문입니다. 여기 펜스들은 카드 없는 칩을 보여 줍니다. 상호작용 칩에는 공급자 조상을 주십시오. 실제 호스트 내부에서는 루트에 `PortalProvider`를 한 번 마운트하므로, 실제 코드에서는 그 아래의 모든 칩이 컨텍스트를 물려받습니다. 그 공급자에는 여기 펜스에 쓸 props 구조체가 없습니다([PortalProvider](./portal-provider.md) 참고).

## 잘라내기와 카운터

`maxVisible`의 기본값은 `3`입니다. 나누기는 한 줄 산수입니다. `visible = children.slice(0, Math.max(0, props.maxVisible))`, `extra = children.length - visible.length`이고, 카운터는 `extra > 0`일 때만 렌더링합니다. 예산이 `0`이면 모든 칩이 숨겨지고 전부 계수됩니다. 숨은 자식은 단지 가려지는 것이 아니라 **언마운트**됩니다. 호버 카드와 타이머는 그들의 상태이고 vnode와 함께 죽으므로, 윈도에 다시 들어오는 칩은 새로 시작합니다.

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

칩 셋, 예산 둘입니다. 두 카드 모두 로딩 칩, 경고 칩, 그리고 **+1**을 보여 줍니다. 세 번째 칩은 문서에 없습니다. 그 카드는 결코 열릴 수 없으므로 호버할 것도 없습니다.

## 미러가 복사할 수 없는 것

> **소스에 선언된 Rust 델타.** Vue는 기본 슬롯의 vnode를 받습니다. Rust 컴포넌트에는 슬롯이 없으므로, 칩은 `items: Vec<Element>`로 도착합니다. 그 변화는 두 곳에서 보입니다. 그룹이 자식에 들어가 읽거나 다시 쓸 수 없고, 빈 항목도 오버플로에 **계수**되므로(Vue는 자르기 전에 주석 vnode를 걸러 냄) 실제 칩만 넘기십시오. "언마운트"의 다른 절반(숨은 칩 인스턴스 해체)도 사라집니다. 여기서는 자르기가 퇴출의 전부이기 때문입니다.

Rust 쪽은 그 산수도 `persistent_toast_group_split(total, max_visible) -> (usize, usize)`로, 기본 예산도 `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`로 내보내므로, 같은 숫자를 자체 레이아웃에 필요로 하는 호스트는 다시 도출하지 않고 물어볼 수 있습니다. Vue의 기본값은 prop 선언에서만 읽힙니다.

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

기본 예산 셋 안의 칩 둘: 카운터가 없고 아이콘과 레이블뿐입니다. Rust 카드는 Vue 카드가 렌더링하는 것과 같은 정지 화면입니다. 그룹은 `span.hk-persistent-toast-group` 말고는 자체 크롬을 더하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**속성** — `PersistentToastGroup`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 그룹 자체는 역할도 라이브 영역도 갖지 않습니다. 레이아웃 `span`입니다. 각 칩이 자체 `role="status"` + `aria-live="polite"`를 유지하므로, 보이는 칩의 레이블 변경은 여전히 한 번 알려집니다.
- "+N" 카운터는 평문이고 업데이트로 **알려지지 않습니다**. 칩이 오버플로로 사라져도 카운터가 조용히 바뀝니다. 개수가 중요하다면 바 자체 텍스트나 호스트가 소유한 라이브 영역에 넣으십시오.
- 칩을 숨기면 시각적으로 잘리는 것이 아니라 언마운트되므로, 접근성 트리와 탭 순서 모두에서 제거됩니다.
- 그룹은 탭 정지점을 더하지 않습니다. 안에서 포커스 가능한 것은 상호작용 칩 자체뿐입니다.

## 관련 컴포넌트

- [PersistentToast](./persistent-toast.md) — 이 행이 배치하는 칩입니다.
- [Toast](./toast.md) — 상태가 바에 속하지 않을 때의 일시적 모서리 스택입니다.
- [BlockingToast](./blocking-toast.md) — 답을 기다리는 프롬프트입니다.
