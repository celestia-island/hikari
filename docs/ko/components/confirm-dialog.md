---
title: 확인 대화 상자
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog 확인 대화 상자

`HkConfirmDialog`는 짧은 확인입니다: 메시지, 주요 동사, 닫기 동사를 반쯤 빈 모달이 아니라 컴팩트한 24rem 프레임에 담습니다. [HkModal](./modal.md) 위의 얇은 조합으로 — 프레임, 흐린 배경, 포커스 트랩, Escape와 오버레이 경로는 모두 모달의 것이며 — 자체 계약은 *결정*이 무엇을 뜻하는가에 관한 것입니다: 크롬이 어느 경로를 타는지, 그리고 호출 지점이 두 emit 중 무엇을 받는지입니다.

- 답이 이분법적이고 문장이 짧을 때 사용하십시오: "Delete these 3 rules?" — 동사 하나와 닫기 하나입니다.
- 표면에 폼, 여러 필드, 또는 행동 전에 읽어야 하는 본문이 있을 때는 [Modal](./modal.md)을 쓰십시오. 체크박스나 직접 입력 확인이 필요한 더 긴 결정에도 모달이 맞는 호스트입니다.
- 컴포넌트를 렌더링하지 않는 호출 지점에서 명령형으로 띄우는 확인에는, 같은 버튼 쌍을 호스트하는 명령 스타일의 형제인 [MessageBox](./message-box.md)를 사용하십시오.

## 임포트

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust 형태는 평범한 함수 `ConfirmDialog(ConfirmDialogProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있으며, 닫히면 아무것도 렌더링하지 않습니다. Vue 쪽의 열림 플래그 이름에 유의하십시오: 이 컴포넌트는 `modelValue`가 **아니라** `open` / `update:open`을 씁니다.

## 하나의 결정, 두 개의 버튼, 하나의 닫기 경로

버튼 쌍은 모달의 푸터 밴드에 있습니다: **주요 동작이 먼저**, 닫기가 두 번째입니다 — 가족의 나머지와 공유하는 메시지 박스 순서입니다. 행은 순수한 시각적 행이므로 재정렬 로직 없이 `dir="rtl"`에서 좌우 반전됩니다. 메시지는 위의 본문에 있으며 4rem 하한에 맞춰 세로 가운데 정렬되므로, 한 줄 확인이 비좁아 보이지 않습니다.

`confirmVariant`는 확인 잉크를 고릅니다: `danger`(기본값 — 확인은 보통 되돌릴 수 없는 것에 관한 것입니다) 또는 `primary`입니다. 닫기 버튼은 항상 `secondary`입니다. prop이 비어 있으면 두 레이블 모두 지역화된 `hikari::confirmDialog.confirm`("Confirm")과 `hikari::confirmDialog.cancel`("Cancel")로 대체되므로, 페이지가 번역되지 않은 빈 버튼을 내보내는 일은 없습니다.

`loading`은 결정을 잠급니다: ✕가 사라지고(모달은 `closable: false`로 렌더링됩니다), 닫기 버튼은 `disabled`가 되며, 확인 버튼은 바쁨 상태를 보여 줍니다. 확인 뒤의 동작을 기다리는 동안 호출 지점이 원하는 모양이며, 두 번 답할 수는 없습니다.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

두 카드 모두 제목 바와 푸터 쌍이 있는 같은 24rem 프레임을 그립니다. 스냅샷에서는 어느 버튼도 동작하지 않으므로, Vue 쪽에서는 세 개의 emit을, Rust 쪽에서는 두 개의 `on_*` 핸들러를 연결하십시오.

## 크롬이 하는 일 — 그리고 왜 그것이 결코 no-op이 아닌가

`open`은 두 형태 모두에서 **호출 지점 소유**이므로 닫기는 요청일 뿐입니다: 컴포넌트는 호출 지점에 닫으라고 알리고, 호출 지점이 플래그를 다시 쓰기 전까지 계속 렌더링합니다. 중요한 부분은 닫기가 *어느* 채널로 가는가입니다.

**[D]** Vue와 Rust는 창 크롬이 무엇을 뜻하는지에 대해 의견이 다르며, 제품에 필요한 것은 Vue의 동작입니다:

- **Vue** — `onModalUpdate`가 모달의 요청을 살핍니다. `true`는 `update:open`으로 중계되고, `false`는 `onCancel()`을 거쳐 `cancel` **과** `update:open(false)`를 발생시킵니다. 따라서 ✕, 오버레이 누름, Escape는 모두 **취소**입니다: 답을 기다리던 호출 지점이 정리되고 창이 내려옵니다. 이는 의도적입니다 — 이전 동작은 닫기를 `update:open`만으로 중계해, 대화 상자가 화면에 남고 호출 지점의 promise는 언마운트까지 대기 상태로 남았습니다(2026-09-11 사건).
- **Rust** — 크롬의 닫기는 **내부적으로 모달의 `on_close`로 라우팅되며, 미러는 이를 `on_cancel`과 같은 핸들러에 연결합니다**. 따라서 `on_cancel`은 발생하지만 `on_open_change`는 `false`를 받지 **못합니다**. `ConfirmDialogProps`는 자체 `on_close`를 노출하지 않으므로, `on_open_change`만 듣는 호스트는 `on_cancel`도 처리하기 전까지 ✕가 no-op처럼 보이는 것을 보게 됩니다.

`loading`은 양쪽 모두에서 정직하게 미러됩니다: 모달의 `closable: false`, 비활성화된 닫기 버튼, 바쁨 상태의 확인 버튼입니다. Vue에서는 그 상태에서 ✕가 사라지므로 크롬 경로가 완전히 닫힙니다.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

바쁨 프레임입니다: 제목 바에 ✕가 없고(모달이 닫을 수 없게 렌더링됩니다), 닫기 버튼은 흐려지고 확인 버튼은 회전합니다. 두 카드 모두 같은 상태이며 어느 쪽도 그것을 바꾸지 않습니다 — `loading`은 prop이고, 컴포넌트가 스스로 끝내는 것이 아닙니다.

## 보이는 것보다 좁습니다: 전달되지 않는 것

래퍼는 모달 표면의 고정된 부분집합을 렌더링하며, 그 부분집합이 계약 전부입니다: `title`, `closable`, 너비 프리셋 `24rem`, 그리고 메시지와 버튼 쌍입니다. HkModal의 나머지는 닿을 수 없으며 — 두 구현은 버튼 쌍이 *어디로* 가는지에 대해서도 의견이 갈립니다:

- **[D] 버튼 쌍이 렌더링되는 위치.** Vue는 확인 버튼 쌍을 HkModal의 `footer` 슬롯에 호스트합니다(2026-11-05의 이동으로, [MessageBox](./message-box.md)가 쓰는 같은 슬롯입니다). 그래서 버튼들은 테두리 있는 푸터 밴드에 놓입니다. Rust 미러는 메시지*와* `hk-confirm-dialog-actions` 행을 `Modal`의 본문 자식으로 넘기므로, 버튼 쌍은 **본문 안에**, 프레임의 하단 패딩 위에, 구분 스트립 없이 렌더링됩니다. 클래스는 동일하고(`hk-confirm-dialog`, `hk-confirm-dialog-message`, `hk-confirm-dialog-actions`, `hk-confirm-dialog-btn`) 공유 시트가 어느 경우든 행의 크기를 잡습니다. 다른 것은 그 밴드입니다.
- **버튼 렌더러.** Vue는 `HButton`(`size="md"`)을 쓰고, Rust 미러는 `ButtonSize::Md`의 크레이트 자체 `Button`을 씁니다. 둘 다 같은 클래스 계약(`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`)을 출력하므로 행은 똑같이 보입니다. 두 번째 기능이 아니라 같은 버튼으로 취급하십시오.
- 어느 형태도 `width`, `padding`, `surfaceTitle` 또는 모달의 런타임 prop을 노출하지 않습니다: 그 결정들은 닫혀 있습니다. 확인에 그것들 중 하나가 필요하다면 더는 확인이 아닙니다 — [HkModal](./modal.md)로 만드십시오.
- `title`은 선택 사항이며, 빠뜨리면 비용이 있습니다. 모달의 헤더 밴드는 제목, 헤더 슬롯 **또는** `closable`이 있을 때 렌더링되므로 여기서는 헤더가 항상 존재합니다 — 제목 없는 확인은 **빈 `h2`** 와 ✕를 담은 바를 렌더링하고, 접근 가능한 이름도 비어 있습니다. 스크린 리더가 만날 것이면 제목을 넘기십시오.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

기본 레이블 쌍이 있는 메시지 전용 확인입니다: "Confirm"과 "Cancel"은 양쪽 모두 i18n 번들에서 오므로, 같은 펜스가 어느 페이지에서도 지역화된 버튼을 렌더링합니다. 이 펜스의 렌더링된 Rust 마크업은 프레임의 `aria-label=""`, 헤더의 빈 `<h2 class="hk-modal-title"></h2>`, 그리고 본문 안의 버튼 쌍입니다 — 이 형태가 출시 전에 `title`이 필요한 이유가 바로 이것입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**속성** — `ConfirmDialog`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## 접근성

- 표면은 모달의 것입니다: `role="dialog"`, `aria-modal="true"`, 가로막힌 Tab 순환, 닫을 때 열어 준 요소로 복원되는 포커스입니다. 확인 프레임은 너비 `24rem`이고, 터치 너비에서는 두 버튼이 44px 최소 대상으로 커지고, 각 버튼이 자기 라벨에 맞춰 너비를 정합니다 — 긴 확인 라벨도 안쪽 여백을 유지합니다.
- 접근 가능한 **이름**은 `title`인 모달의 `aria-label`에서 옵니다. 제목 없는 확인은 이름 없는 대화 상자이고, 메시지 텍스트는 이름이 아니라 *콘텐츠* 입니다 — 항상 `title`을 넘기십시오.
- 주요 동사가 DOM에서 먼저 오며, 이는 메시지 박스 가족과 일치합니다. `confirmVariant="danger"`는 컴포넌트가 스스로 지니는 유일한 신호이고 — 그것도 색뿐입니다. 문구("OK"가 아니라 "Delete")는 호출 지점의 몫이며, 실제로 스크린 리더가 말하는 것도 그것입니다.
- 기본 레이블은 `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel`을 통해 지역화되므로, 레이블을 넘기지 않은 확인도 페이지 언어로 알려집니다. 사용자 지정 레이블은 그 대체를 조용히 대체하므로 직접 번역해야 합니다.
- **[D]** Rust 프레임은 `aria-label`을 무조건 쓰므로, 제목 없는 확인은 Vue처럼 속성을 생략하지 않고 `aria-label=""`를 렌더링합니다. 어느 쪽이든 대화 상자는 이름이 없으며, 차이는 속성이 존재하는지 여부뿐입니다.
- `loading` 동안 닫기 버튼은 `disabled`이고 ✕는 아예 렌더링되지 않으므로, 호출 지점이 플래그를 해제할 때까지 대화 상자는 실제로 막다른 길입니다. 기다리는 작업이 항상 상태를 정리하게 하십시오(실패 시에도 `loading: false`, 또는 대화 상자를 닫기). 그렇지 않으면 사용자는 더는 닫히지 않는 Escape 키만 남게 됩니다.
- **[D]** Rust 크롬은 키보드나 오버레이 닫기에서 `on_cancel`에 닿지만 `on_open_change(false)`를 결코 호출하지 않으므로, `on_open_change`를 단일 닫기 채널로 취급하는 호스트는 그것이 닫히는 것을 보지 못합니다. 닫기 처리는 `on_cancel`을 쓰십시오. 열림 플래그까지 뒤집혀야 하는 호스트는 이 컴포넌트로는 그것을 얻을 수 없습니다 — 플래그가 권위여야 한다면 `Modal`로 직접 대화 상자를 만드십시오.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 컴포넌트가 만들어지는 프레임이자, 더 긴 결정의 호스트입니다.
- [MessageBox](./message-box.md) — 같은 푸터 쌍을 호스트하는 명령형 형제입니다.
- [AdaptiveDialog](./adaptive-dialog.md) — 휴대폰에서 흐름이 다를 때 껍데기를 적응시키는 대화 상자입니다.
- [Drawer](./drawer.md) — 가운데를 가로막는 대신 가장자리에 붙는 표면입니다.
- [ProgressDialog](./progress-dialog.md) — 답이 "선택"이 아니라 "대기"일 때의, 닫을 수 없는 바쁨 창입니다.
