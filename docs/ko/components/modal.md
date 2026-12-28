---
title: 모달
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal 모달

`HkModal`은 라이브러리의 창 프레임입니다. 어둡고 흐린 배경 위의 가운데 정렬 대화 상자로, 제목 표시줄, 스크롤되는 본문, 선택적 바닥 띠를 갖추고, 그 뒤에는 창 레이어 스택 전체가 있습니다. 포커스 트랩, Escape와 오버레이 닫기, 뒤로 가기 제스처가 소비하는 히스토리 항목, 다른 표면과의 z 밴딩, 콘텐츠에 따른 높이 변형까지 포함합니다. 토스트가 아닌 라이브러리의 모든 대화 상자는 이 프레임 위에 만들어집니다.

- 페이지가 다시 의미를 가지려면 작업이 먼저 끝나야 할 때마다 쓰십시오. 폼, 설정 창, 파괴적 선택 등입니다. 페이지를 계속 쓸 수 있는 상태로 읽을 수 있는 것은 여기가 아니라 팝오버에 속합니다.
- 휴대폰에서는 같은 프레임이 바닥 시트로 도킹하므로(768px 미만) 컴포넌트 하나가 두 폼 팩터를 덮습니다. [Drawer](./drawer.md)는 의도적인 측면 패널이고, [AdaptiveDialog](./adaptive-dialog.md)는 뷰포트 폭에 따라 이 프레임과 서랍 중에서 고르는 래퍼입니다.
- Rust `Modal`은 두 겹 계약(마스크와 프레임)이며, 텔레포트되지 않고 **제자리에** 렌더링되고, 스택이나 포커스나 모션 장치는 없습니다. 세 번째 절이 호스트에 남기는 것을 정확히 나열합니다.

## 임포트

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

Rust 형태는 평범한 함수 `Modal(ModalProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있고, 닫힌 기본값은 아무것도 렌더링하지 않습니다. 크레이트 glob 밖에 있는 유일한 prop 타입은 `HkPad`입니다. prelude가 아니라 `hikari_components::utils`에 있으므로, `padding: Some(HkPad::Lg)`를 설정하는 호스트는 세 번째 임포트 줄이 필요합니다.

## 제어된 열림, 그리고 닫힘이란 것

`modelValue`가 유일한 상태입니다. 컴포넌트는 스스로 닫히지 않습니다. ✕(`closable`이 false이면 숨김), 오버레이 누름, Escape 키는 모두 `false`와 함께 `update:modelValue`를 발생시키고, 호출자가 prop을 되돌려 쓸 때까지 대화 상자는 화면에 남습니다. 어느 표면이 요청했든 채널은 `update:modelValue` 하나입니다. 별도의 `close` 이벤트는 없습니다.

프레임 안쪽 누름은 오버레이에 결코 도달하지 않으므로(프레임이 전파를 멈춤) 폼 필드를 클릭하는 것은 닫기가 아닙니다. Escape는 루트에서 읽고, 이미 그 키를 소비한 중첩 컨트롤(`event.defaultPrevented`)이 있으면 그쪽이 가져갑니다. 대화 상자 안의 피커가 그 아래의 창이 닫히지 않은 채 Escape를 소유할 수 있습니다.

`surfaceTitle`은 대화 상자의 접근 가능한 이름(`aria-label`)이며 `title`보다 우선합니다. 헤더가 없는 창(라이트박스, 차트)은 이것을 넘겨야 표면이 이름을 가집니다. `title`은 보이는 `h2`도 채웁니다. `[D]` 두 이름의 효과는 동일하지 않습니다. Vue에서 `surfaceTitle`은 모달 스택 브레드크럼이 나열하는 팝업 관리자 레이어에도 레이블을 붙이지만, Rust 형태에는 스택이 없어 거기서는 `aria-label`에만 닿습니다.

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

두 카드 모두 열린 프레임을 정적으로 보여 줍니다. 스냅숏은 닫힘 경로를 결코 실행하지 않으므로 ✕는 거기서 칠해지기만 합니다. TSX 카드에서는 스냅숏이 렌더링되는 동안 누름에 응답하는 것이 없습니다. `onUpdate:modelValue`를 `ref`에 연결하면(아래 상호작용 예제 참고) ✕, 마스크, Escape가 모두 닫습니다.

## 폭, 패딩, 바닥 띠

`width`는 이름 있는 프리셋(`xs` 20rem, `sm` 32rem(기본값), `md` 40rem, `lg` 56rem, `xl` 72rem)이나 임의의 CSS `max-width` 값(`"560px"`, `"50%"`)을 받습니다. 두 형태 모두 프리셋을 먼저 해석한 다음 결과를 `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`로 제한하므로 프레임이 화면 가장자리까지 닿지 않습니다. ≤767px 시트 규칙이 그 제한을 전체 폭으로 덮어쓰는 것이 의도된 휴대폰 레이아웃입니다. 프리셋도 길이도 아닌 값(엉뚱한 `"wide"`)은 그대로 전달됩니다. 브라우저가 버리고 프레임은 뷰포트를 가로지릅니다. Vue는 개발 빌드에서 이를 한 번 경고하고, Rust 형태는 조용히 있습니다.

`padding`은 **본문**만 다시 조정합니다. 공유 `--hk-pad` 토큰(`none` / `xs` / `sm` / `md` / `lg`)을 쓰며, 시트의 1.5rem 본문 패딩보다 우선합니다. Rust 쪽에서 prop은 `Some(HkPad::Sm)`이고 타입은 따로 임포트합니다(위 참고). 아래 예제는 펜스를 prelude 안에 유지하려고 그것을 뺐습니다. 제목 표시줄과 바닥은 자체 테마 토큰을 유지하므로, 호스트가 본문을 조여 헤더를 실수로 무너뜨릴 수 없습니다.

`bodyFill`은 본문 높이의 의미를 바꿉니다. 끄면(기본값) 본문은 콘텐츠에 맞춰 크기를 정하고 `max-height: 70vh`를 넘으면 스크롤합니다. 켜면 본문의 높이는 **콘텐츠가 나누는 예산**이 됩니다. 스크롤 컨테이너와 안쪽이 flex 열이 되므로, `flex: 1 1 auto; min-height: <floor>`를 가진 자식은 본문이 가진 공간을 모두 차지했다가 창이 낮아지면 되돌려줍니다—— 본문은 모든 자식이 하한에 닿은 뒤에야 스크롤합니다. 이는 콘텐츠가 뷰포트 크기의 표면(이미지 뷰어, 에디터)이면서 그 표면이 아직 줄어들 수 있는 동안에는 스크롤하면 안 되는 창을 위한 것입니다. 다른 모든 창은 콘텐츠 크기의 본문을 유지합니다. `windowed`는 이것과 함께 동작합니다—— 행 래퍼는 자기 높이를 유지하고 본문이 스크롤합니다. 채우는 본문은 flex 열이며, 거기서는 마진이 절대 겹쳐지지 않습니다. 단순 스택 리듬(`> * + *` 마진 규칙)은 그대로 적용되고, 형제 사이 마진을 스스로 정하는 소비자는 그것이 이 리듬에 더해지는 것을 보게 됩니다(보통 채우는 본문은 하나의 표면입니다).

바닥은 우선순위 순으로 네 가지 중 하나입니다. `footer` 슬롯이 있으면 그대로 렌더링하고, 없으면 `footerActions`가 주어진 순서대로 작은 버튼으로 렌더링하며, `footerLead` 슬롯은 같은 행의 인라인 시작에 놓이고 동작들은 인라인 끝에 고정됩니다. 어느 것도 없으면 바닥 띠가 아예 없습니다(테두리만 있는 빈 띠가 아님). 바닥 동작의 `variant`은 `secondary`가 기본값이며 `primary` / `danger` / `ghost` / `outline`을 받고, 자체 `loading`과 `disabled`를 가집니다.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## 헤더: 줄어드는 제목, 그 메타데이터, 액션

제목은 결코 무엇인가를 헤더 밖으로 밀어내지 않습니다. 제목은 `min-width: 0`인 flex 항목이므로, 긴 이름은 줄어들어 말줄임표로 끝나고 액션과 ✕는 인라인 끝에 고정된 채로 있습니다. `headerMeta`는 제목을 한정하는 칩——파일의 종류와 크기——을 제목 바로 뒤에, 제목 무리의 인라인 끝 가장자리로 놓아 무리가 하나의 단위로 읽히게 합니다(`title [image/png] [4.7 MiB] …… [actions] [✕]`). `headerActions`(아이콘 버튼, 상태 필)는 닫기 버튼 바로 앞의 인라인 끝에 머물고, `headerLead`는 제목 앞에 앉습니다. 헤더는 `title`, `closable` 또는 `headerActions`을 제외한 헤더 슬롯 중 하나가 채울 때만 렌더링됩니다(`headerActions`는 이미 표시된 헤더를 꾸미는 것입니다).

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## 프레임이 지니는 런타임과 Rust 부분 집합

마크업 너머로 Vue 프레임은 창 레이어 장치를 돌립니다. 아코디언···, 정확히는 팝업 관리자 z 밴드(오버레이는 아래, 프레임은 위, 표면이 쌓이면 둘 다 번호가 다시 매겨짐), Tab에 대한 포커스 트랩(열릴 때 첫 포커스 가능 요소로 포커스, 닫힐 때 연 쪽으로 복원), 브라우저 뒤로 가기 제스처가 페이지를 떠나는 대신 창을 닫게 하는 `backGuard` 히스토리 항목, 이탈 전환 동안의 콘텐츠 유지, 프레임이 튀지 않고 콘텐츠에 맞춰 늘고 줄어드는 크기 변형, 그리고 이탈 애니메이션이 끝나면 `afterLeave`입니다. `backGuard`는 기본값이 true이고 `closable`과 함께일 때만 의미가 있습니다. Escape를 거부하는 창은 뒤로 가기 제스처도 삼키기를 거부합니다.

Vue 전용 콘텐츠 옵션이 두 개 있습니다. `draggable`은 헤더를 데스크톱 프레임을 움직이는 잡기 손잡이로 바꿉니다(휴대폰 시트는 절대 끌리지 않음). `windowed` + `overscanScreens`는 스크롤 본문 안에서 뷰포트 근처의 자식만 렌더링하고, `autoFollow`는 스트리밍 본문을 바닥에 고정하며, 따라가는 동안 지역화된 "Auto" 태그를, 사용자가 멀리 스크롤하면 바닥으로 돌아가는 FAB를 보여 줍니다.

**[D]** Rust `Modal`은 프레임 계약(같은 `.hk-modal-*` 클래스, `HkModal.scss`에서 컴파일한 같은 시트)을 미러링하지만 그 런타임은 하나도 없습니다. `<Teleport>` 없이 `position: fixed`로 제자리에 렌더링하므로, 호스트는 transform이나 `contain`이 걸린 조상 안에 두면 안 됩니다. z 밴드가 없으므로 DOM 순서와 호스트의 스태킹 컨텍스트가 무엇이 위에 칠해질지 정합니다. Escape는 Vue와 똑같이 `.hk-modal-root`에 바인딩되지만, 포커스 트랩이 없어 대화 상자 안의 무언가가 포커스를 쥐고 있을 때만 키를 받습니다. 그래서 Rust 호스트는 프레임에 포커스를 주거나(`tabindex="-1"`) Escape를 직접 배선해야 합니다. `afterLeave`(이탈 드라이버가 없음)도, 뒤로 가기 가드도, 드래그도, 윈도잉도, 자동 따라가기도 없습니다.

Rust 쪽의 `footerActions`는 선택적 `on_click`을 가진 데이터입니다. 핸들러는 미러된 `Button`에 배선되지만, 스냅숏은 그것을 실행하지 않습니다. `on_close`는 ✕, 오버레이 누름, Escape가 공유합니다.

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

그 누름은 시그널을 `false`로 설정합니다. 다시 연 프레임은 호스트가 `true`를 되돌려 쓸 때까지 빈 vnode를 렌더링하며, Vue prop과 같은 호출자 소유 계약입니다. 정적 스냅숏에서는 아무것도 실행되지 않으므로 카드는 "Reopen" 버튼 둘레에 열린 프레임을 칠합니다.

## 상호작용

상호작용 예제는 `modelValue`를 `ref`에 담아 둡니다. ✕, 마스크, Escape가 모두 `false`를 발생시키고 호스트가 그것을 되돌려 쓰며 프레임은 이탈 후 언마운트합니다. 이 카드의 Rust 쪽은 위의 선언적 형태입니다. 스냅숏에는 실행할 핸들러가 없습니다.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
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
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**속성** — `Modal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## 접근성

- 프레임은 `aria-modal="true"`를 가진 `role="dialog"`이고, `aria-label`은 `surfaceTitle`에서 먼저, 그다음 `title`에서 가져옵니다. 둘 다 없는 대화 상자는 **접근 가능한 이름이 없습니다**. 크롬만 있는 창이라도 둘 중 하나는 넘기십시오.
- Vue는 Tab을 프레임 안에 가두고, 열릴 때 포커스를 안으로 옮기며, 닫힐 때 이전에 포커스가 있던 곳으로 돌려줍니다. 그 복원은 finalize 경계, 즉 이탈 애니메이션 이후에 일어납니다. Rust 프레임은 `role` / `aria-modal` / `aria-label` 속성과 `tabindex="-1"`을 배포하지만 트랩도 포커스 관리도 없습니다. 호스트가 포커스를 두고 복원해야 합니다.
- Escape는 `closable`인 동안에만 닫습니다. Vue는 루트에서 키를 읽고, 처리하면 삼키며(그래서 페이지 수준 Escape 리스너가 두 번째 동작을 보지 못함) 이미 `preventDefault`를 호출한 중첩 컨트롤에는 양보합니다. Rust 프레임은 루트의 누름 처리를 미러링하지만 트랩이 없어 포커스가 대화 상자 안에 있을 때만 Escape를 봅니다.
- ✕는 i18n 키 `hikari::modal.close`("Close")로 이름이 붙은 실제 버튼입니다. Vue는 더 구체적인 표현("Dismiss message")을 위해 `closeLabel`도 받습니다. Rust 형태는 항상 지역화된 기본값을 씁니다.
- 오버레이는 포커스 가능한 요소가 아니라 평범한 `div`입니다. 포인터로만 닫을 수 있고, 같은 결과로 가는 키보드 경로는 Escape입니다. 오버레이 누름은 `closable`로 제한되므로 닫을 수 없는 창은 엉뚱한 탭으로 닫히지 않습니다.
- 열려 있는 동안 Vue는 히스토리 항목(`backGuard`)을 밀어 넣어 시스템 뒤로 가기 제스처가 맨 위 창을 닫게 합니다. 닫힐 때 해제되고, 닫을 수 없는 창에서는 건너뜁니다. 지킬 수 없는 제스처를 삼켜서는 안 되기 때문입니다.

## 관련 컴포넌트

- [AdaptiveDialog](./adaptive-dialog.md) — 같은 계약이지만 휴대폰에서는 이 프레임 대신 서랍을 렌더링합니다.
- [ConfirmDialog](./confirm-dialog.md) — 이 프레임 위에 만든 24rem 확인 대화 상자로, 닫기 경로가 취소에 연결되어 있습니다.
- [Drawer](./drawer.md) — 표면이 가운데가 아니라 측면에서 와야 할 때의 가장자리 도킹 창입니다.
- [ProgressDialog](./progress-dialog.md) — 싱글턴 서비스로 구동되는, 닫을 수 없는 진행 창입니다.
- [MessageBox](./message-box.md) — 컴포넌트를 렌더링하지 않는 호출 지점용 명령형 확인 API입니다.
- [Popover](./popover.md) — 페이지를 계속 쓸 수 있는 표면을 위한 앵커 레이어입니다.
