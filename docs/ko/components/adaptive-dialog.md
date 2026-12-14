---
title: 적응형 대화 상자
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog 적응형 대화 상자

`HkAdaptiveDialog`는 하나의 대화 상자 계약에 두 개의 껍데기를 씌운 것입니다. 768px을 넘으면 [HkModal](./modal.md)을 렌더링하고(가운데 정렬 프레임), 그보다 좁으면 [HkDrawer](./drawer.md)를 하단에 붙여 렌더링합니다(폰 시트). 호출 지점은 하나의 `modelValue`, 하나의 제목, 하나의 푸터, 하나의 본문을 넘기고 표면은 스스로 적응합니다. 오버레이, z 밴드, 본문 스크롤 잠금, 포커스 처리, Escape는 모두 마운트된 안쪽 컴포넌트에서 오며, 래퍼에서 다시 구현하는 일은 없습니다.

- 같은 폼이나 요약을 노트북과 휴대폰에서 모두 써야 하고, 휴대폰 쪽 답이 정말로 전체 페이지가 아닌 시트일 때 사용하십시오.
- 이 래퍼는 **껍데기 선택기와 네 개의 이음새**일 뿐 세 번째 대화 상자가 아닙니다: 모달의 width 프리셋 체인, 드래그 핸들, 자동 추적 본문, 윈도 스택은 모두 여전히 안쪽 컴포넌트의 몫입니다.
- 디자인이 측면 패널을 요구한다면 [Drawer](./drawer.md)를 직접 사용하십시오. 표면이 항상 가운데 정렬 프레임이라면 [HkModal](./modal.md)을 사용하십시오 — 휴대폰 레이아웃이 다를 때만 추가 브레이크포인트의 값을 치를 만합니다.

## 임포트

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

Rust 형태는 평범한 함수 `AdaptiveDialog(AdaptiveDialogProps { … })`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있으며 닫힌 대화 상자는 아무것도 렌더링하지 않습니다. Vue에 없는 prop은 `viewport_width` 하나이며, Vue의 실시간 브레이크포인트 읽기를 미러가 대신하는 값입니다(세 번째 절을 참고).

## 하나의 계약, 두 개의 껍데기

분기는 `useBreakpoint().isMobile`, 즉 `width < 768`입니다. 정확히 768px은 이미 데스크톱 모달입니다. 래퍼가 정규화하는 네 가지는 다음과 같습니다:

- **본문** — 기본 슬롯이 모달의 body나 서랍의 body로 들어갑니다;
- **헤더** — 모달에서는 제목 바 아래의 서브 헤더 밴드이고, 서랍에서는 껍데기가 `title + slot`을 스스로 조합합니다. HkDrawer의 header 슬롯이 제목 span을 *대체*하기 때문입니다;
- **푸터** — `footer` 슬롯이 두 껍데기 모두에서 `footerActions`보다 우선하며, 이는 HkModal이 단독으로 적용하는 것과 같은 우선순위입니다. HkDrawer에는 `footerActions` prop이 없으므로 래퍼가 서랍의 푸터 밴드 안에 동등한 소형 버튼 행을 렌더링합니다;
- **닫기** — `update:modelValue`와 `afterLeave`는 마운트된 껍데기에서 전달됩니다.

`mobileSize`는 서랍의 도킹 축 길이이며 기본값은 `70vh`입니다 — 이는 하단 패널에 대한 HkDrawer의 상한이기도 하므로, 더 높은 시트가 필요하면 자체 `max-height`를 가진 `panelClass`가 필요합니다. `panelClass`는 모바일 패널에만 적용되며, 데스크톱 모달에는 동등한 훅이 없습니다(attrs도 텔레포트된 패널에는 닿지 않습니다).

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

TSX 미리보기는 읽기 뷰포트와 일치하는 껍데기를 실시간으로 골라 보여 줍니다. Rust 펜스는 `viewport_width`를 넘기지 않으므로 prop의 기본값 `1280.0`을 취하고, 위의 카드는 터미널 창의 실제 크기와 무관하게 **모달** 껍데기, 즉 `div.hk-modal-root`와 내부 `Modal`이 렌더링하는 푸터 액션 행을 그립니다. 이것이 바로 아래 절의 요점이며, 다음 예제는 시트를 명시적으로 요청합니다.

`footerActions`는 두 껍데기 모두에서 렌더링됩니다. Vue에서는 마운트된 푸터 밴드 안의 `HButton`들이고, Rust에서는 크레이트 자체의 `Button`들이며 누름은 아무 동작도 하지 않습니다(아래 "더 작은 차이들" 참고).

## Rust 쪽에서 브레이크포인트는 prop입니다

**[D]** Vue는 뷰포트를 실시간으로 읽습니다: 컴포넌트가 `useBreakpoint()`를 구독하고 창이 768px을 넘는 순간 다른 껍데기로 다시 렌더링합니다. Rust 형태는 대신 `viewport_width: f64`를 받아 순수 함수 `adaptive_dialog_mode`로 해석합니다 — `>= 768.0`은 모달이고, 그 아래(음수와 `NaN` 포함)는 모두 시트입니다. 리사이즈 리스너는 없습니다: 대화 상자가 열린 채로 창이 브레이크포인트를 넘어도 껍데기가 다시 바뀌지 **않습니다** — 호스트가 너비를 측정해 새 너비로 다시 렌더링하면 다음 페인트에서 다른 껍데기가 선택됩니다. 기본값은 `1280.0`이며, 의도적으로 데스크톱 너비입니다 — prop을 빠뜨린 호스트가 뜻밖의 시트 대신 프레임을 얻도록 하기 위해서입니다.

`adaptive_dialog_shell_class(mode)`는 각 분기가 그리는 밴드(`hk-modal-content` / `hk-drawer-panel`)를 반환하고 `AdaptiveDialogMode::token()`은 `"modal"` / `"sheet"` 표기를 반환합니다 — 둘 다 규칙을 다시 유도하지 않고 호스트가 자기 사본을 분기하는 데 쓸 수 있는 순수 헬퍼입니다.

`[D]` 시트 분기에서 Rust 행(액션 행)은 다섯 가지 Vue 액션 변형을 모두 `outline`까지 그대로 `ButtonVariant`에 대응시킵니다. 내부 `Modal` 미러는 자기 푸터 행에서 `outline`을 `secondary`로 접어 버리지만, 래퍼는 그러지 않으므로 같은 `ModalAction`이 어느 껍데기가 그렸는지에 따라 다르게 보일 수 있습니다.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

Rust 카드는 휴대폰 너비로 열린 대화 상자 옆에 두 가지 해석 결과를 출력하므로 시트를 그립니다 — `div.hk-drawer-panel.hk-drawer-bottom` — 반면 TSX 카드는 뷰포트가 해석한 껍데기를 그립니다.

## 알아 둘 만한 더 작은 차이들

`closable`, `footerActions`, 본문은 그대로 통과합니다. 통과하지 **않는** 것은 나열할 가치가 있습니다. prop을 조용히 버리는 래퍼는 전형적인 대화 상자 버그이기 때문입니다:

- `draggable`은 데스크톱 모달에 전달되고 휴대폰에서는 무시됩니다(HkDrawer에는 드래그가 없습니다). Rust 형태는 이를 전혀 미러하지 않습니다 — `Modal` 미러에는 드래그 핸들이 없습니다.
- Vue의 `width`는 모달에만 해당하는 관심사입니다: 서랍은 도킹 축에서 항상 `mobileSize`를 취하며, 측면 패널에는 `max-width: 85vw`, 하단 패널에는 `max-height: 70vh`가 적용됩니다.
- **`afterLeave`에는 래퍼 스스로 문서화한 Vue 주의 사항이 있습니다**: 떠나기 전환이 진행 중일 때 뷰포트가 브레이크포인트를 넘으면 내부 전환이 after-leave 훅을 발생시키지 않고 언마운트되므로, 그 한 번의 닫기는 `afterLeave`도 모달의 포커스 복원도 전달하지 않습니다. 리소스 측면에서는 깔끔합니다(팝업 핸들과 스크롤 잠금은 언마운트 시 해제됩니다). 그러나 `afterLeave`에서 포커스를 넘기는 호출 지점은 껍데기가 실제로 바뀌는 동안에는 그것에 의존해서는 안 됩니다. Rust 형태에는 `afterLeave`가 아예 없습니다 — 어느 껍데기 미러에도 떠나기 경계가 없습니다.
- `footerActions`는 Rust 쪽에서 데이터로 전달됩니다(`label` / `variant` / `loading` / `disabled`). 누름은 아무 동작도 하지 않습니다. 푸터가 실제로 동작해야 하는 Rust 대화 상자는 `footer` 슬롯을 넘기며, 이 슬롯은 Vue에서와 정확히 같이 두 껍데기 모두에서 `footer_actions`보다 우선합니다.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**속성** — `AdaptiveDialog`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## 접근성

- 접근성 계약은 마운트된 껍데기의 것입니다. 데스크톱 분기는 모달의 `role="dialog"` + `aria-modal="true"` + 제목에서 온 `aria-label`이고, 모바일 분기는 서랍의 패널로, `role="dialog"`에 `aria-modal`은 `overlay`를 따르고 `aria-label`은 제목에서 옵니다. 래퍼는 `overlay` prop을 절대 설정하지 않으므로 서랍은 항상 `overlay: true`로 생성되며, 따라서 휴대폰 대화 상자는 항상 모달로 알려집니다. `title`이 없는 대화 상자는 두 껍데기 모두에서 **이름 없는** 표면입니다 — 제목을 넘기십시오.
- Escape, ✕, 마스크, Tab 순환은 모두 안쪽 컴포넌트가 하는 일 그대로입니다: 모달은 Tab을 가두고 닫을 때 포커스를 복원하며, 서랍은 패널 안에서 Tab을 가둡니다. 래퍼는 자체 키 처리를 추가하지 않습니다.
- **[D]** 래퍼는 `panelClass`와 무관한 본문 패딩, `padding` 훅, `surfaceTitle`을 어느 껍데기에도 넘기지 않습니다: 유일한 이름 채널은 `title`이므로 모달의 `aria-label`/스택 레이블은 항상 보이는 제목과 같습니다.
- 상호작용 도중 껍데기가 바뀌면 서브트리 전체가 이동합니다. 래퍼가 포커스 처리를 껍데기에 위임하므로, 위에서 말한 떠나기 전용 주의 사항이 포커스가 빠질 수 있는 유일한 지점입니다. 뷰포트가 바뀔 수 있는 상황에서 `afterLeave`에 접근성 흐름(필드로의 포커스 인계, 알림)을 구축하지 마십시오.
- Rust 쪽에서는 어느 껍데기도 포커스 트랩을 제공하지 않으므로 호스트가 직접 포커스를 배치하고 복원해야 합니다 — 래퍼는 바로 그 공백을 그대로 물려받습니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 데스크톱 껍데기이며, 표면이 적응할 필요가 없을 때 사용하는 컴포넌트입니다.
- [Drawer](./drawer.md) — 모바일 껍데기이며, 패널을 의도적으로 측면에 붙일 때 사용하는 컴포넌트입니다.
- [ConfirmDialog](./confirm-dialog.md) — 모든 너비에서 컴팩트 프레임을 유지하는 짧은 확인입니다.
- [ProgressDialog](./progress-dialog.md) — 같은 프레임 위의 닫을 수 없는 진행 창입니다.
- [Popover](./popover.md) — 이미 스스로 휴대폰 시트로 전환하는 앵커드 레이어입니다.
