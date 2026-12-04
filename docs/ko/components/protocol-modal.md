---
title: ProtocolModal 약관 모달
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal 약관 모달

`HkProtocolModal`은 약관 / EULA / 개인정보 모달입니다. 반드시 읽어야 하는 markdown 본문과, 하단의 거부(Decline) 및 수락(Accept) 동사가 있습니다. [Modal](./modal.md) 위의 얇은 조합이며(프레임, 배경, 닫기 경로는 모달의 것), 자체 계약은 본문이 문서인 표면에서 "수락"이 무엇을 뜻하는지에 관한 것입니다.

- 계속하기 전에 사용자가 무언가에 동의해야 할 때 쓰십시오. 처음 실행 시 라이선스, 데이터 처리 고지, 정책 변경 후 재동의 등입니다.
- 질문이 한 문장이고 읽을 필요가 없을 때는 [ConfirmDialog](./confirm-dialog.md)를 쓰십시오. 텍스트가 한 문단인 약관은 여기가 아니라 그쪽에 속합니다.
- 본문은 항상 markdown(`content`)이고 슬롯이 아닙니다. 두 구현이 다른 렌더러로 렌더링하며, 그 차이는 숨기지 않고 아래에 문서화합니다.

## 임포트

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `ProtocolModal(ProtocolModalProps { … })`입니다. `rsx!` 안에서 모든 prop을 생략할 수 있고, `open: false`(기본값)이면 아무것도 렌더링하지 않습니다.

## 제어된 열림, 그리고 하단의 동사 셋

`modelValue`(Rust: `open`)은 호출자의 상태입니다. 프레임을 닫는 것(✕, 배경 누름, Escape)은 `false`와 함께 `update:modelValue`를 발생시킬 뿐이며, 그것이 거부로 셈해질지는 호출자의 결정입니다. 약관의 요점이 정확히 그것이고, 닫는 것은 거절이 아닙니다.

수락과 거부는 별도의 발생(`accept` / `decline`, Rust `on_accept` / `on_decline`)이고, **컴포넌트는 어느 쪽 뒤에도 스스로 닫히지 않습니다.** 수락이 무엇을 뜻하는지는 호출자가 정합니다(동의를 기록한 뒤 닫기, 거부를 기록한 뒤 다른 결과로 닫기). 눈에 띄는 Rust 헬퍼들은 같은 규칙 위의 순수 함수입니다. `protocol_modal_actions(content, accept_label, decline_label)`는 세 동사를 Vue의 순서와 Vue의 활성 플래그로 반환하고, `protocol_modal_can_accept(content)`는 게이트입니다.

하단 순서는 복사(Copy), 거부(Decline), 수락(Accept)이고, 목소리는 secondary, secondary, primary입니다. 순서와 비활성 플래그는 미관이 아닙니다. Copy와 Accept가 모두 비어 있지 않은 `content`에 걸려 있으므로, 문서 로드에 실패한 모달은 수락할 수 없습니다. 그리고 게이트를 거는 값은 빈 문자열뿐이며, 공백은 콘텐츠입니다.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

두 카드 모두 열린 문서를 칠합니다. 48rem 프레임, ✕가 있는 제목 행, 렌더링된 markdown, 세 동사입니다. TSX 카드의 동사들은 발생시키고 닫지 않으며, Rust 카드의 동사들도 같은 방식으로 배선되지만 스냅숏은 핸들러를 실행하지 않습니다.

## 폭, 단일 스크롤바 규칙, 좁은 화면

`width`는 프리셋(`xs` … `xl`)이나 임의의 CSS `max-width` 값을 받고 기본값은 `48rem`입니다. 본문이 읽기 좋은 측정 폭의 산문이므로 폼 대화 상자보다 넓습니다. `[D]` Vue 형태는 prop을 `ModalWidth`(이름 있는 프리셋)로 타입 지정합니다. 다른 CSS 길이도 런타임에는 동작하지만, Rust 형태는 평범한 `String`을 받으며, 그 차이는 동작이 아니라 타입 검사 엄격도입니다.

창마다 스크롤바는 정확히 하나입니다. 본문이 콘텐츠와 함께 자라고 [Modal](./modal.md) 본문 스크롤러가 유일한 스크롤러입니다. 예전 `bodyHeight` prop(모달 자체 스크롤러 안에 중첩된 높이 상한 스크롤 영역, 즉 이 라이브러리가 없애려고 존재하는 이중 스크롤)은 죽은 API로 폐기되었습니다. 계열의 어느 사용자도 그것을 넘긴 적이 없습니다. `.s-protocol-modal` 래퍼는 껍데기 훅 클래스이지 칠해지는 표면이 아닙니다. 보이는 모든 것은 모달 자체 시트에서 옵니다.

휴대폰에서 모달은 바닥 시트로 도킹하고 같은 단일 스크롤러가 그것을 따릅니다. 산문은 시트 폭에 맞춰 재배치되고, 하단 띠는 본문 아래에 고정된 채 남습니다.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

TSX 카드는 한 문단짜리 약관으로 실제의, 더 좁은 창을 엽니다. Rust 카드는 열린 상태에서 같은 36rem 프레임을 선언합니다. 한 문단이면 말할 만한 스크롤바가 없습니다. 단일 스크롤바 규칙은 문서가 길 때에야 보이며, 그것이 다음 절입니다.

## Markdown, 복사 동사, 두 렌더러

**렌더러가 다릅니다.** Vue는 `HMarkdownRenderer`(`marked` 파이프라인, 브라우저에서 DOMPurify로 정화)로 렌더링합니다. Rust 미러는 자체 `MarkdownRenderer`로 렌더링하며, 소스를 이스케이프하고 호스트의 원시 HTML을 결코 주입하지 않는 단일 결정적 렌더러입니다. 래퍼 클래스는 바이트가 동일하므로, 평범한 제목, 리스트, 강조, 인용에서는 두 카드가 같아 보입니다. 하지만 같은 엔진이 아니고, 원시 HTML에 의존하는 약관은 다르게 렌더링됩니다.

**복사 동사는 Rust 쪽에서 호스트의 것입니다.** Vue의 Copy는 토스트와 함께 클립보드 서비스를 실행합니다. wasip2에는 클립보드가 없고 이 릴리스에는 토스트 호스트가 없으므로, Rust 미러는 누름을 `on_copy`로 보고하고 호스트가 복사(및 확인)를 수행합니다. 버튼은 여전히 콘텐츠에 걸려 있어 복사할 것이 없는데 살아 있는 일은 없습니다.

**[D]** Rust 형태는 동사들을 모달의 `footer_actions` 리스트가 아니라 `footer` 슬롯을 통해 렌더링합니다. 미러의 `ModalAction`은 `on_click`을 지니긴 하지만 `EventHandler<()>`(유닛 페이로드)인데, 이 세 동사는 핸들러 안에서 콘텐츠 게이트와 동사 정체성이 필요합니다. 슬롯을 쓰면 각 버튼을 둘 다로 만들 수 있으므로, DOM은 같은 세 작은 버튼이 같은 순서로 놓인 같은 `.hk-modal-footer` 띠이고 모든 핸들러가 살아 있습니다.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

두 카드 모두 **빈** 약관을 보여 줍니다. 양쪽에서 `content` 가 `""` 이므로 Copy와 Accept가 네이티브 `disabled` 속성을 지니고 Decline만 살아 있습니다. 제목은 두 폴백입니다. TSX 카드는 `title` 을 생략해 지역화된 "Agreement"를 받고, Rust 카드는 그것을 명시적으로 넘깁니다. 문서 가져오기에 실패한 페이지가 도달하는 상태이며, 게이트가 중요한 이유도 그것입니다. 사용자는 빈 약관을 언제나 거부할 수 있고, 결코 수락할 수는 없습니다.

## 상호작용

상호작용 예제는 열림 플래그를 `ref`에 두고 Accept를 페이지가 소유하는 결정으로 다룹니다. 수락하면 동의를 기록하고 닫고, 거부하면 거절을 기록하고 닫습니다. 컴포넌트 자체는 동사 뒤에 `modelValue`를 결코 쓰지 않습니다. 이 카드의 Rust 쪽은 위의 선언적 형태입니다. 스냅숏에는 실행할 핸들러가 없습니다.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**속성** — `ProtocolModal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## 접근성

- 프레임은 [Modal](./modal.md) 대화 상자입니다. `role="dialog"`, `aria-modal="true"`, 제목에서 온 `aria-label`(없으면 지역화된 "Agreement")입니다. 명시적 빈 제목은 빈 채로 남습니다. Vue의 `??`은 nullish 검사입니다.
- 본문은 평범한 markdown 출력이므로 제목, 리스트, 강조가 네이티브 의미를 유지하고, 스크린 리더 사용자가 제목으로 문서를 훑을 수 있습니다. 약관에는 굵은 문단이 아니라 실제 제목(`##`)을 쓰십시오.
- 동사들은 하단 띠의 실제 버튼이며 읽기 순서를 따릅니다. 거부가 시각적으로 그리고 탭 순서에서 수락보다 앞서고, 주 동사가 마지막입니다.
- 비활성 Accept는 네이티브 `disabled` 버튼입니다. 사용할 수 없음으로 알려지고 포커스할 수 없습니다. 흔한 원인이 문서 로드 실패이므로, 둘레 페이지는 죽은 동사에 사용자를 추측하게 버려 두지 말고 문서가 실패했다고 말해야 합니다.
- ✕는 대답 없이 닫습니다. 의도된 것이고, 컴포넌트가 닫기를 거부로 취급하지 않는 이유입니다.
- Rust도 같은 속성을 따릅니다. 포커스 트랩, Escape 중복 제거, 포커스 복원은 모달 미러의 `role` / `tabindex`만으로 오며, Rust 호스트가 직접 포커스를 두고 복원합니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 페이지가 바탕으로 삼는 프레임, 스크롤러, 닫기 계약입니다.
- [ConfirmDialog](./confirm-dialog.md) — 읽어야 할 문서가 없을 때의 한 문장 결정입니다.
- [MessageBox](./message-box.md) — 호출 지점에서 제기하는 동의를 위한 명령형 쌍둥이입니다.
- [Drawer](./drawer.md) — 문서가 관문이 아니라 페이지의 동반물일 때의 측면 패널입니다.
