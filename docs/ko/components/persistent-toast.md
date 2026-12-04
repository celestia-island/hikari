---
title: PersistentToast 상시 토스트
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast 상시 토스트

`HkPersistentToast`는 크롬 바용 상시 상태 칩입니다. tone 아이콘(또는 스피너)과, 줄바꿈하지 않고 잘리는 레이블, 그 옆의 선택적 ✕, 그리고 `detail` 슬롯이 있을 때 칩 아래에서 호버나 포커스로 열리고 클릭으로 고정할 수 있는 풍부한 카드를 갖습니다. 절대 자동으로 사라지지 않습니다. 호스트가 조건이 유지되는 동안(진행 중인 로드, 상류 장애) 마운트하고 조건이 해소되면 언마운트합니다.

- 상태가 페이지 콘텐츠가 아니라 **바**에 속하고(제목 표시줄 로딩 칩, 상태 띠 장애 표시기) 상세가 툴팁보다 더 많은 것을 받을 만할 때 쓰십시오.
- 스스로 사라져야 하는 일시적 메시지는 [Toast](./toast.md)이고, 흐름이 기다리는 질문은 [BlockingToast](./blocking-toast.md)이며, "+N" 오버플로가 있는 이 칩들의 행은 [PersistentToastGroup](./persistent-toast-group.md)입니다.
- `detail` 슬롯이 없으면 칩은 평범한 `span`입니다. 아이콘이 붙은 상태 텍스트이고, 호버할 것도 포커스할 것도 없습니다.

## 임포트

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

Vue 컴포넌트는 사용 중단된 `HPersistentToast`와 `HkPersistentToast` 두 이름으로 내보내집니다. `Hk` 철자로 임포트하십시오. Rust 형태는 `PersistentToast(PersistentToastProps { … })`입니다.

펜스 밖에서는 칩을 직접 호출합니다. `PersistentToast(PersistentToastProps { … })`입니다. `rsx!` 블록 안에서는 `detail`을 넘기지 않을 때만 `PersistentToast { … }`가 컴파일됩니다. 포인터가 칩에 닿으면 카드가 열리고, 그 경로가 `use_portal()`을 호출하며, 이것은 칩 위의 `PortalProvider`를 `expect()`합니다. 따라서 공급자가 없는 펜스는 런타임에 `called `Option::unwrap()` on a `None` value`로 실패합니다(패닉 지점은 `use_context::<PortalContext>().expect("PortalContext not found")`입니다).

## Tone, 레이블, ✕

Vue는 다섯 개의 tone을 선언하고 Rust는 네 개를 선언합니다. `loading`은 시트의 CSS 스피너를, `warning` / `error`는 경고 삼각형을, `info`는 정보 글리프를 렌더링합니다. 레이블은 잘리고 결코 줄바꿈하지 않습니다. 칩은 크롬이고 긴 텍스트가 제목 표시줄을 재배치해서는 안 됩니다. `iconOnly`는 레이블 `span`을 통째로 빼고 레이블을 칩의 접근 가능한 이름으로 옮기며, 좁은 바를 위한 것입니다. `dismissible`은 ✕를 칩의 **형제** 버튼으로 렌더링하며 결코 자식으로 두지 않고(버튼 안의 버튼은 죽은 마크업입니다), `dismiss`를 발생시킵니다.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

두 카드 모두 같은 네 칩을 보여 줍니다. 스피너, 정보 글리프 둘, 경고 삼각형 하나, 그리고 닫을 수 있는 둘의 ✕입니다. TSX 카드에서 ✕를 눌러도 칩에는 아무 일도 일어나지 않습니다. 닫기는 **호스트의** 결정(`dismiss`는 사용자가 요청했음을 알려 줌)이고, 문서 페이지에는 호스트가 없기 때문입니다.

## 상세 카드: 호버, 고정, Escape

`detail` 슬롯이 있으면 칩은 **버튼**이 됩니다. `openDelay`(150ms) 동안 호버하거나 포커스하면 칩 아래 끝 정렬로 고정된 카드가 열립니다. 포인터를 카드 위로 옮기면 닫기 타이머가 취소되고, 카드에서 나오면 `closeGrace`(250ms) 뒤에 다시 정해집니다. 클릭은 카드를 **고정**합니다. 고정된 카드는 호버 아웃을 무시하고 자체 Escape, 칩 클릭, 바깥 클릭으로만 닫힙니다. 래퍼는 `role="status"` + `aria-live="polite"`를 지니므로 레이블 변경이 포커스를 빼앗지 않고 알려집니다. 제목 표시줄 로딩 칩이 의존하는 성질입니다.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

두 카드 모두 **닫힌** 면(✕가 붙은 칩)을 보여 줍니다. 카드의 열린 상태는 마크업이 아니라 상호작용이기 때문입니다. TSX 칩을 호버하거나 클릭하면 카드가 보이고, 그 카드는 `detail` 슬롯에서 렌더링됩니다. Rust 카드는 `detail`을 같은 문서에 유지합니다. 스냅숏은 그것을 열 수 없습니다.

> **소스에 선언된 Rust 델타.** 미러는 레이아웃을 읽는 대신 CSS로 카드를 배치합니다. 래퍼는 `position: relative`이고 카드는 `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`이므로, `getBoundingClientRect` 없이도 끝 정렬된 6px 간격이 유지되고, 8px 뷰포트 클램프와 리사이즈 리스너는 사라졌습니다. 카드는 오버레이 루트로 텔레포트하지 않고 칩의 래퍼 안에 남으며, 그래서 래퍼의 `span` 안에 `div`가 중첩됩니다. **문서 수준 리스너 이음새가 없으므로**, 고정된 카드는 바깥 클릭이 아니라 칩 클릭, 칩이 포커스된 상태의 Escape, 또는 칩의 포커스 아웃으로 닫힙니다. 카드는 Vue의 `hii-dropdown-content` 클래스를 유지하지만 그것이 이름하는 유리 표면(그 시트는 Vue 쪽)은 유지하지 않으므로, 이 시트의 지오메트리만으로 칠해집니다. 그리고 칩 글리프는 lucide svg가 하듯 `aria-hidden`을 지닐 수 없습니다.

> **Rust 격차.** `.to_string()`/열거형 필드만 설정하는 `rsx!` 행(위아래의 칩들)은 빌드됩니다. `detail:`도 넘기는 행은 컴파일되지만, 칩 위에 `PortalProvider`가 없으면 그 카드에 도달할 수 없습니다. `PersistentToastTone`에는 `Success` 변형이 없습니다. Vue의 `tone="success"`(체크 글리프와 `hk-persistent-toast--success` 시트 규칙)에는 Rust 쌍둥이가 없으므로, 성공 칩은 거기서 `Info`로 그려집니다. 상호작용 상태는 `instance_key`(없으면 `tone|label`)로 키가 잡힌 모듈 레지스트리에 있습니다. 렌더마다의 시그널은 바로 렌더를 일으킨 그 상태를 초기화할 것이기 때문입니다. 한 바의 두 칩이 tone **과** 레이블이 같으면 열림/고정 상태를 공유하고, 카드가 열린 채 레이블이 바뀐 칩은 그 열린 상태를 잃습니다. 그런 일이 있을 수 있으면 `instance_key`를 넘기십시오. `PersistentToast`에는 `icon_only` 대응물도 없습니다. `iconOnly`는 Vue 전용 prop입니다.

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

tone과 레이블이 같은 두 칩을 `instance_key`로 떼어 놓았습니다. 그것이 없으면 첫 번째에 호버하는 것만으로 카드 둘이 모두 열릴 것입니다. Vue에는 그런 이음새가 없습니다. 각 칩이 자체 컴포넌트 인스턴스를 소유하기 때문입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `dismiss` | — |

### Rust

**속성** — `PersistentToast`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## 접근성

- 래퍼는 라이브 영역입니다(`role="status"`, `aria-live="polite"`). 칩이 바에 있는 동안 바뀐 레이블은 포커스를 옮기지 않고 정중하게 한 번 알려집니다.
- 상호작용 칩은 카드의 id를 가리키는 `aria-expanded`, `aria-haspopup`, `aria-controls`를 가진 실제 `button`이므로, 컨트롤의 종류와 열림 상태와 소유한 팝업이 모두 명시됩니다. 상호작용하지 않는 칩은 `span`이며, 올바르게 포커스 가능하지 않습니다.
- `iconOnly` 모드에서 레이블은 `aria-label`로 옮겨 가므로, 칩은 글리프만 보여 주면서도 이름을 유지합니다.
- ✕는 i18n의 `Dismiss` 이름을 가진 형제 아이콘 버튼이며, 카드는 (`detailLabel`이 주어지면) 그것으로 이름이 붙은 `role="group"`입니다. 상호작용을 결코 가두지 않으므로 대화 상자가 아니라 그룹입니다.
- 카드는 호버로 **그리고** 포커스로 열리며 클릭으로 고정되므로, 키보드와 터치 사용자도 마우스 사용자와 같은 카드를 얻습니다.
- tone 글리프는 장식이고 의미는 레이블이 지닙니다. tone에만 의존하지 말고, 조건이 무엇인지 레이블로 말하십시오.

## 관련 컴포넌트

- [PersistentToastGroup](./persistent-toast-group.md) — "+N" 오버플로가 있는 이 칩들의 행입니다.
- [Toast](./toast.md) — 스스로 물러나는 메시지를 위한 일시적 스택입니다.
- [BlockingToast](./blocking-toast.md) — 답을 기다리는 프롬프트입니다.
- [IconButton](./icon-button.md) — 닫기가 타고 가는 고스트 ✕입니다.
