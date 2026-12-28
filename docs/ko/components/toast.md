---
title: 토스트
icon: bell
component:
  layer: layer2
  group: popovers
  order: 180
  vue: HkToast
  rust: Toast
  rust_parts: [ToastItemView]
---

# Toast 토스트

`HkToast`는 일시적인 모서리 스택을 렌더링합니다. 고정된 오른쪽 위 열에 **타입**마다 카드 하나씩(전환을 마친 가장 최근 메시지), 타입별 글리프, 선택적인 "N msgs" 카운터, 선택적인 인라인 동작 버튼, 선택적인 복사 버튼, 닫기 ✕입니다. 저장소 `useToast()` / `use_toast()`의 렌더러이며, 무엇이 쌓일지는 저장소가 정하고 카드는 그것을 그릴 뿐입니다.

- 페이지가 무언가를 말하면서 계속 일해야 할 때 쓰십시오("Saved", "Upload failed"). 카드를 손으로 마운트하지 말고 저장소로 밀어 넣으십시오(`toast.success("…")`). 타입별 슬롯, 지속 시간, 메시지 상한, 타이머는 저장소가 소유합니다.
- 진행을 계속하기 전에 **답변을 받아야 하는** 프롬프트는 [BlockingToast](./blocking-toast.md)입니다. 결코 자동으로 사라지지 않습니다.
- 외곽 바에서 조건(진행 중인 로딩, 상류 장애) 옆에 사는 상태 칩은 [PersistentToast](./persistent-toast.md)이고, 넘치는 것을 가진 그런 칩의 행은 [PersistentToastGroup](./persistent-toast-group.md)입니다.

## 임포트

```tsx
import { HToast, useToast } from "@celestia-island/hikari";
import type { ToastAction, ToastItem, ToastMessage, ToastType } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Toast, ToastItemView, use_toast, ToastStore, ToastType,
                                   // ToastSlot, ToastMessage, ToastAction, ToastOptions,
                                   // toast_count_label, toast_auto_dismiss_ms
use hikari_components::prelude::*; // ToastProps, ToastItemViewProps, rsx!, VNode, Callback, Signal
```

Vue 컴포넌트는 **`HToast`**로 내보내집니다. `HkToast`(와 `HkToastItem`)는 루트 배럴에 없으므로 `import { HkToast } from "@celestia-island/hikari"`는 해석되지 않습니다. `HToast`를 쓰십시오. 그 prop은 `teleport`이고 기본값은 `true`입니다. Rust 형태는 `Toast(ToastProps { … })`입니다.

## 타입마다 슬롯 하나, 그리고 메시지가 그 슬롯에 들어가는 방식

푸시는 **타입**별로 모입니다. `error`, `success`, `warning`, `info`, `loading` 각각 최대 슬롯 하나이고 첫 푸시 순서입니다. 같은 타입을 다시 푸시하면 그 슬롯의 메시지 리스트에 덧붙으며, `MAX_TOASTS_PER_SLOT`(5)까지입니다. 그를 넘으면 **가장 오래된 메시지가 버려집니다**. 똑같은 텍스트를 연달아 두 번 푸시하면 **중복**이며, 덧붙이지 않고 이전 항목을 대체하고 그 id를 재사용하며 해제 시계를 다시 시작합니다. 카드는 `count > 1`을 "N msgs" 카운터로 보여 주면서 본문은 여전히 한 번에 메시지 하나(가장 최근 것, 그 전환 창이 닫힌 뒤)를 보여 줍니다(아래를 보십시오).

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.success("Config saved");
  toast.show("Export queued", { type: "info" });
  toast.error("Upload failed");
});

export default () => (
  <div>
    <HToast />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
fn ignore_copy(_text: String) {}

rsx! {
    div {
        Toast { on_copy: Some(Callback::new(ignore_copy)) }
    }
}
```

TSX 카드는 마운트 시 슬롯 셋을 시드합니다. 초록색 success, 파란색 info, 빨간색 error로, 각각 자체 글리프와 시계를 가집니다. Rust 카드는 **정지 프레임**입니다. 아무것도 푸시하지 않으므로 스택은 빈 열입니다. 그쪽의 저장소 API는 `use_toast()`로, `success`, `error`, `show`, `push`, `loading`, `remove`, `slots`를 가진 복사 가능한 `ToastStore` 핸들입니다.

## 동작 버튼, 복사 버튼, 닫기 ✕

인라인 동작(`action.label` + `action.onClick`, 오늘은 삭제 후의 "Undo")은 **가장 최근 푸시가 소유합니다**. 푸시마다 그것을 설정하거나 지우므로, 평범한 메시지는 공유 슬롯에서 버튼을 없앱니다. 동작은 단발이며 카드가 **먼저** 해제되고 핸들러가 **두 번째로** 실행되므로, 예외를 던지는 핸들러가 해제된 토스트를 화면에 붙잡아 둘 수 없습니다. `copyable`은 단조 증가하는 업그레이드이고(명시적인 `true`는 슬롯 전체에 대해 켜며 결코 다시 꺼지지 않습니다) `error` / `warning`에만 `true`로 기본값이 잡히며, 복사 페이로드는 쌓인 모든 메시지를 빈 줄로 이은 것입니다. ✕는 언제나 슬롯을 제거합니다.

Rust 호스트는 클립보드 싱크를 직접 공급합니다. `Toast { on_copy }`는 그 이어 붙인 텍스트를 받는 `Callback<String>`인데, 크레이트가 클립보드 연산을 노출하지 않기 때문입니다. `ToastItemView` 안에서 같은 이음새는 `on_copy`입니다.

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 1,
                toast_type: ToastType::Error,
                messages: vec![
                    ToastMessage { id: 1, text: "Upload failed: 503 from storage".to_string() },
                    ToastMessage { id: 2, text: "Upload failed: 504 from storage".to_string() },
                ],
                duration: Some(30000),
                copyable: true,
                action: Some(ToastAction {
                    label: "Retry".to_string(),
                    on_click: None,
                }),
            },
            displayed: Some(ToastMessage {
                id: 2,
                text: "Upload failed: 504 from storage".to_string(),
            }),
        }
    }
}
```

```hikari tsx
import { onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

export default () => {
  const toast = useToast();
  onMounted(() => {
    toast.show("Upload failed: 503 from storage", {
      type: "error",
      copyable: true,
      action: { label: "Retry", onClick: () => {} },
    });
    toast.show("Upload failed: 504 from storage", { type: "error", copyable: true });
  });
  return <HToast />;
};
```

슬롯 하나, 메시지 둘, 가장 최근 것이 표시되고 카운터는 "2 msgs"를 읽습니다. 카드에는 인라인 동작, 복사 버튼, ✕가 있어서 한 행에 세 개의 컨트롤이 있습니다. Vue 카드는 살아 있습니다. ✕는 toast 저장소(문서 페이지가 공유하는 모듈 수준 단일체)에서 그 항목을 제거하고, 복사 버튼은 클립보드에 쓰며, Retry는 아무 일도 하지 않는 콜백을 실행합니다. Rust 카드는 정지 프레임이라 그 컨트롤은 동작하지 않습니다.

## 타이밍, 순환, Rust 차이

타입마다 기본 지속 시간이 있습니다. `error` / `warning`은 30초, `success` / `info`는 3초, `loading`은 결코 사라지지 않습니다(`0`). 호출별 `duration`이 이를 덮어쓰고 `0`은 "✕를 기다리라"는 뜻입니다. 시계는 슬롯에 대한 **푸시마다 다시 시작**됩니다. 여러 메시지가 쌓이면 본문이 가장 최근 것으로 아웃-인 전환됩니다(약 150ms 창). 스냅샷에서 보는 카드는 그 순환의 프레임 하나이며 결코 애니메이션 전체가 아닙니다.

> **소스에 선언된 Rust 차이.** 저장소는 모든 `Toast` 호스트가 공유하는 스레드 로컬이므로, 마운트된 두 호스트가 같은 스택을 렌더링합니다. 시트의 `hk-toast-enter/leave/move` 전환 클래스와 이탈 지오메트리 고정은 재현되지 않습니다(제거된 슬롯은 다음 렌더에서 사라져 있습니다). 컨테이너는 제자리에 렌더링되며(`position: fixed`가 일을 합니다) 오버레이 루트의 스태킹 울타리를 잃습니다. `error`는 `MdiIcon::Alert`, `success`는 `MdiIcon::Check`를 쓰는데, 그 이름들이 그리는 것은 lucide의 `circle-alert`와 `check`이고, Vue가 쓰는 `XCircle` / `CheckCircle` 쌍둥이가 아닙니다.

> **숫자 리터럴.** 예제는 지속 시간을 숫자 구분자 없이 씁니다(`Some(30000)`). 타입 기본값이 읽히는 방식( `error` / `warning` 30초, `success` / `info` 3초)과 맞추기 위해서입니다. 이는 스타일이지 한계가 아닙니다. `Some(30_000)`처럼 묶은 리터럴도 평범한 Rust이며 잘 빌드됩니다.

> **Rust 격차.** `Toast` / `ToastItemView`는 Rust에서 아이콘 prop을 받지 않습니다. `ToastItemViewProps`는 `slot`, `displayed`, `on_remove`, `on_copy`입니다. `rsx!` 블록 안에서 `icon: …`을 넘기면 `error[E0560]: struct 'hikari_components::ToastItemViewProps' has no field named 'icon'`으로 실패합니다. `Toast` 자체를 렌더링하는 것은 잘 빌드됩니다. 스레드 로컬 저장소의 컨테이너를 마운트하고 저장소가 이미 가진 것을 무엇이든 출력합니다(`Toast {}`는 빈 `div.hk-toast-container`를 렌더링합니다). 아직 아무것도 푸시하지 않은 호스트의 정직한 스냅샷입니다.

```hikari tsx
import { ref, onMounted } from "vue";
import { HToast, useToast } from "@celestia-island/hikari";

const toast = useToast();
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  toast.show("Preparing export", { type: "info", action: { label: "Undo", onClick: () => toast.show("Export cancelled") } });
});

export default () => (
  <div>
    <HToast teleport={false} />
    <p>{`Slots: ${toast.toasts.length}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        ToastItemView {
            slot: ToastSlot {
                id: 2,
                toast_type: ToastType::Warning,
                messages: vec![ToastMessage {
                    id: 3,
                    text: "Disk is 91% full".to_string(),
                }],
                duration: Some(30000),
                copyable: true,
                action: None,
            },
            displayed: Some(ToastMessage {
                id: 3,
                text: "Disk is 91% full".to_string(),
            }),
        }
    }
}
```

TSX 카드는 `teleport: false`로 스택을 마운트합니다. 자체 스태킹 컨텍스트를 소유한 호스트 셸을 위한 면이며, 텔레포트된 띠가 셸 자체의 배경에 덮여 그려지게 되는 경우입니다. Rust 카드는 단일 메시지 모양입니다. 경고 하나, 복사 버튼, 카운터 없음, 동작 없음입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `teleport` | `Boolean` | `true` | — |

### Rust

**속성** — `Toast`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink for the per-item copy button: receives the slot's messages joined by a blank line (Vue: the item's own `useClipboard()`). |
| `class` | `String` | `""` | — |


**속성** — `ToastItemView`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `slot` | `ToastSlot` | `Default::default()` | The aggregated slot (Vue: the item's `toast` prop). |
| `displayed` | `Option<ToastMessage>` | `None` | The message the rotation gate displays (Vue: `displayedMessage`); `None` renders empty text. |
| `on_remove` | `Option<Callback<u64>>` | `None` | Fired with the slot id when the ✕ or the inline action dismisses it (Vue: the `remove` emit). |
| `on_copy` | `Option<Callback<String>>` | `None` | Fired with the joined text when the copy button is clicked. |

<!-- api:end -->

## 접근성

- 각 카드는 자체 라이브 영역입니다. `error`는 `role="alert"` + `aria-live="assertive"`이고, 그 밖의 타입은 `role="status"` + `aria-live="polite"`입니다. 따라서 오류는 스크린 리더를 방해하고, 나머지는 그것이 읽고 있는 것 뒤에 줄을 섭니다.
- 카운터("2 msgs")는 라이브 영역 안의 일반 텍스트이므로, 그것이 옆에 있는 메시지와 함께 알려집니다. 별도의 업데이트로 알려지지 않습니다.
- 복사와 닫기 컨트롤은 실제 버튼이며, 접근 가능한 이름은 i18n 문자열 `hikari::toast.copy` / `hikari::toast.close`에서 옵니다(호버 힌트는 `title`). 인라인 동작의 보이는 레이블이 곧 그 이름입니다. Vue는 의도적으로 `title`을 더하지 않으므로 툴팁이 버튼을 반복하지 않습니다.
- 메시지 span은 `title`에 전체 텍스트를 나르며, 세 줄로 잘린 메시지를 위해 제공하는 유일한 호버 편의입니다.
- 스택은 랜드마크 역할이 없고 카드별 버튼 말고는 포커스를 받을 것이 없는 고정 열입니다. 토스트는 결코 포커스를 가져가지 않으므로, 키보드 사용자는 모서리로 Tab을 옮겨야 그 버튼에 닿습니다.

## 관련 컴포넌트

- [BlockingToast](./blocking-toast.md) — 답변을 기다리는 토스트 모양의 프롬프트입니다.
- [PersistentToast](./persistent-toast.md) — 조건이 유지되는 동안 머무는 외곽 바 칩입니다.
- [PersistentToastGroup](./persistent-toast-group.md) — 그런 칩의 행이며 "+N" 넘침을 가집니다.
- [IconButton](./icon-button.md) — 카드가 올라타는 복사 / 닫기 자리입니다.
