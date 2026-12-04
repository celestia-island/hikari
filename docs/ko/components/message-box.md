---
title: MessageBox 메시지 상자
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox 메시지 상자

`HkMessageBox`는 Windows 스타일 메시지 상자입니다. 26rem 크기의 작은 모달로, 알림을 보여 주거나 예/아니오 질문을 하거나 값을 **하나** 수집합니다. Vue 쪽에서는 컴포넌트가 아니라 명령 메서드 세 개를 가진 서비스 객체이며, 각 메서드는 자체 수명이 짧은 호스트를 마운트하고 사용자의 결정에 대한 promise를 반환합니다.

- 대화 상자를 띄울 자체 렌더 트리가 없는 코드에서 쓰십시오. 클릭 핸들러, 키보드 단축키 핸들러, 테이블 행 콜백 안의 삭제 확인 등입니다. 호출 지점이 promise를 기다렸다가 그 결과에 따라 행동합니다.
- 상자는 의도적으로 최소입니다. 입력 필드는 기껏해야 하나이고, 임의 콘텐츠용 슬롯도 없습니다. 필드 두 개나 체크박스나 리스트가 필요해지면, 폼을 담은 실제 [Modal](./modal.md)을 만들어 컴포넌트로 마운트하십시오.
- Rust 쪽은 모양이 반대입니다. `MessageBox`는 `open`일 때 같은 상자를 렌더링하고 `on_resolve`로 보고하는 평범한 `#[component]`이며, 서비스가 아니라 컴포넌트 미러입니다. 아래 마지막 절이 그 차이입니다.
- 페이지가 *실제로* 렌더링하는 결정에는 [ConfirmDialog](./confirm-dialog.md)가 같은 버튼 순서를 가진 선언적 쌍둥이입니다.

## 임포트

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox`는 컴포넌트가 아니라 객체 리터럴입니다. `HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)`뿐이고 그 밖에는 없습니다. Rust 형태는 평범한 함수 `MessageBox(MessageBoxProps { … })`이며, `rsx!` 안에서 `message` 외의 모든 prop을 생략할 수 있고, 열림 상태는 prop이 아니라 컴포넌트 자체 레지스트리에 있습니다.

## 세 명령, 세 가지 promise 타입

`alert`는 닫힐 때 `void`로 해결합니다. `confirm`은 확인 동사에서 `true`, 취소나 Escape나 배경 누름에서 `false`로 해결합니다. `prompt`는 확인 시 필드의 문자열, 어떤 방식으로든 닫히면 `null`로 해결합니다. 어느 경우든 닫힘 경로는 promise를 한 번만 확정합니다. 취소가 확인과 경합해도 두 번 해결될 수 없으며, 각 호출이 일회성 플래그 뒤에서 promise를 해결하기 때문입니다.

상자는 매크로태스크(`setTimeout(…, 0)`)에서 열리며, 호출자의 클릭 디스패치 안에서 동기적으로 열리지 않습니다. 디스패치 중간에 마운트된 상자는 같은 클릭이 새로 등록한 문서 수준 리스너에 도달해 곧바로 스스로 닫혀 버릴 것입니다. 호스트는 이탈 전환이 끝났을 때, 늦어도 360ms 뒤에 회수되며, 결코 응답되지 않는 상자를 위해 5분의 안전망이 있습니다. `afterLeave`를 놓치는 것(라우트 전환이 DOM을 지우는 경우)이 앱을 누수시켜서는 안 되기 때문입니다.

`tone`은 두 가지 일을 동시에 합니다. 아이콘 잉크와 확인 버튼의 목소리를 고릅니다(`danger` → danger, 그 밖에는 전부 primary). 취소 버튼은 `alert`에서 숨겨지며(정의상 알림에는 취소가 없음), `hideCancel`이 붙은 상자에서도 숨겨집니다.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

TSX 카드가 API 전체입니다. 버튼 세 개이고 각각이 명령 하나를 실행합니다. 하나를 누르면 상자가 페이지 위에 나타납니다. Rust 카드는 confirm 형태입니다. tone과 두 동사와 요청 식별자를 가진 컴포넌트이며, 스냅숏은 명령을 실행하지 않기 때문입니다. `alert`와 `prompt` 변형은 이 페이지 아래쪽에 각각 자체 Rust 카드를 가집니다.

두 동사의 순서에 주목하십시오. 확인 버튼이 먼저, 취소가 다음입니다. [ConfirmDialog](./confirm-dialog.md)와 공유하는 데스크톱 관례(확인 왼쪽 / 취소 오른쪽)입니다. 이 순서는 RTL에 따라 뒤집히는 것이 아닙니다. 행은 인라인 방향으로 배치됩니다.

## 프롬프트 필드, 그리고 그것을 검증하는 것

`prompt`는 기껏해야 필드 하나이며 `HkMessageBoxPrompt`로 서술합니다. 초기 `value`, `label`, `placeholder`, `"text" | "password" | "number"`인 `type`, 접두/접미용 `prefix` / `suffix` 렌더 함수(국가 코드 칩, 단위), 확인 시점의 `validate(value)` 훅입니다. Rust 쪽의 같은 모양은 `MessageBoxPromptSpec`(`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`)입니다. 접두·접미는 렌더 함수가 아니라 `Option<Element>` 슬롯이므로 호스트는 `Some(rsx! { … })`를 넘깁니다. `validate`는 오류 문자열을 반환해 확인을 **막습니다**. 문자열은 필드 아래에 표시되고 상자는 열린 채로 남습니다. 새로 키를 누르면 실패한 검증이 지워지므로 사용자가 낡은 메시지에 갇히는 일은 없습니다. Enter는 확인입니다(Vue는 `isComposing`을 검사하므로 IME 후보 목록은 제출되지 않습니다).

비어 있음은 기본적으로 검증 실패가 아닙니다. 규칙은 `validate`뿐이므로 검증기가 없는 상자는 빈 문자열을 받아들입니다. 값이 필수라면 `validate: (value) => (value.trim() ? undefined : "Enter a name")`처럼 쓰십시오.

**[D]** Rust 미러는 `HkInput` 미러가 나오기까지 크레이트의 `Input`을 렌더링하며, 레이블과 검증 행에는 `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error`를 쓰습니다. Vue 시트가 스타일링하지 않는 클래스이므로, 필드 뒤의 평범한 행으로 칠해지는 반면, Vue는 오류를 입력 필드 자체의 오류 슬롯 안에 넣습니다. Enter는 양쪽 모두에서 확인입니다. 검증기 자체는 `Rc<dyn Fn(String) -> Option<String>>`(`MessageBoxPromptSpec::validate`)이며, 아래의 카드는 그것을 `None`으로 둡니다. 스냅숏은 필드에 타이핑해 실패 사례를 보여 줄 수 없기 때문입니다.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

TSX 카드는 검증기를 실제로 실행합니다. "Create a key"를 누르고 한 글자를 입력한 뒤 Enter를 누르면, 다음 키 입력까지 오류가 확인을 막는 것을 볼 수 있습니다. Rust 카드는 `ci-runner`로 미리 채운 같은 프롬프트를 선언합니다. 스냅숏에는 키보드가 없으므로 필드와 동사들을 칠하고 그 밖에는 아무것도 하지 않습니다.

## Rust 미러: 서비스가 아니라 컴포넌트

양쪽을 비교하기 전에 확실히 해야 할 것은 이것 하나입니다. Vue의 `HkMessageBox`는 말 그대로 서비스입니다. `HkMessageBox.confirm({…})`이 앱, promise, 정리를 만들고, 호출자가 드는 것은 promise 하나뿐입니다. Rust에는 promise가 없으므로 `MessageBox`는 작은 모듈 레지스트리에 `open` 비슷한 생명 주기를 박아 넣은 컴포넌트입니다.

- 상자는 레지스트리 항목이 열려 있는 동안에만 렌더링합니다. 항목은 `instance_key`(기본 `"message-box"`. 한 페이지의 두 상자는 서로 다른 키를 넘겨야 함)로 키가 잡히고 `request_id`로 찍힙니다. **확정된 상자를 다시 보여 주려는 호스트는 새 `request_id`를 넘겨야 합니다.** 레지스트리가 확정 플래그를 유지하므로, 확정 뒤에 같은 요청은 아무것도 렌더링하지 않습니다. Vue는 `show()`마다 새 호스트를 마운트하므로 이것이 필요 없습니다.
- 결과는 `MessageBoxOutcome`으로 `on_resolve`에 도착합니다. `AlertDismissed`, `Confirmed`, `Cancelled`, `PromptValue(String)`, `PromptCancelled`입니다. promise 페이로드를 열거형으로 평탄화한 것이고, 일회성 게이트는 레지스트리에 있어 한 틱 안에서 확인과 닫힘이 경합해도 한 번만 확정됩니다.
- 복원 경로는 호출 지점의 `.then()`이 아니라 호스트가 소유하는 플래그입니다. 호스트가 "어느 상자가 열려 있는지"(요청 id의 `Signal<String>`, 또는 `Signal<Option<Request>>`)를 유지하고 `on_resolve`에서 `false`/`None`으로 되돌려 씁니다. 라이브러리의 다른 모든 대화 상자와 같은 호출자 소유 계약입니다.
- `hide_cancel`은 Vue의 `hideCancel`을 미러링하고, `kind`가 어떤 동사가 존재하는지 정합니다. `Alert`에는 취소가 없고, `Confirm`과 `Prompt`는 `hide_cancel`이 설정되지 않는 한 취소를 보여 줍니다.
- 프롬프트 필드의 오류 경로는 미러에서 살아 있고, 크레이트의 `Input` 위의 Enter-확인 경계도 살아 있습니다. 그 입력 필드에는 이 릴리스에 password 변형이 없으므로(Vue의 캔버스 점 표면이 아니라 평범한 `type="password"` 필드로 폴백), `"password"` 프롬프트는 가려지지만 점-매트릭스로 그려지지는 않습니다. 오류 경로 자체는 이렇습니다. `MessageBoxPromptSpec::validate`는 `Rc<dyn Fn(String) -> Option<String>>`이고 확인이 확정되기 전에 실행되며, 반환된 문자열은 레지스트리에 저장되어 필드 아래에 칠해지고, 키 입력이 그것을 지웁니다. Enter는 양쪽에서 확인이지만, Vue는 조합 중에 도착한 키(`isComposing`)도 건너뛰는 반면 이 스택의 `KeyboardEvent`는 그런 플래그를 싣지 않으므로(`Input` 자체의 Enter 가드에도 같은 주석이 붙음), IME 후보 목록을 확정하는 Enter가 상자도 제출할 것입니다.

`on_resolve`는 요청마다 정확히 한 번 발생합니다. Vue는 확정 시 promise를 해결하고 미러는 같은 지점에서 `request_id`마다 한 번 핸들러를 호출합니다. 같은 id에 대한 두 번째 확정은 무시됩니다.

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

알림 상자입니다. 동사 하나, 취소 없음, 성공 tone의 체크 글리프입니다. 화면에 그 밖의 것은 없습니다. 알림에는 결정할 것이 없으며, 그래서 취소 버튼이 CSS로 숨겨지는 대신 아예 존재하지 않습니다.

## 상호작용

`HkMessageBox`는 핸들러에서 호출되어 기다려집니다. 관리할 렌더 시점 상태는 없습니다. 아래 예제는 현실적인 호출 지점입니다. 먼저 묻고 그다음에야 작업을 수행하는 파괴적 동작이고, 두 번째 호출에서는 검증기가 불평하는 동안 다시 묻는 프롬프트입니다. 이 카드의 Rust 쪽은 위의 선언적 형태입니다. 스냅숏에는 실행할 핸들러가 없습니다.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**속성** — `MessageBox`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## 접근성

- 상자는 `aria-modal="true"`를 가진 `role="dialog"`이고, 제목(`title`, 없으면 종류별 지역화 폴백인 "Notice", "Please confirm", "Input")으로 이름이 붙습니다. Escape, 배경 누름, ✕는 모두 취소로 간주되며, 상자는 닫힌 뒤 반쯤 열린 채로 남지 않습니다.
- 메시지는 평문이며 절대 HTML로 해석되지 않고, 상자가 받는 유일한 본문 콘텐츠입니다. `tone="danger"`이면 텍스트 블록이 `role="alert"`를 가져, 스크린 리더가 긴급 메시지를 나타나는 즉시 알립니다.
- tone 글리프는 `aria-hidden`입니다. 긴급성은 문구와 확인 버튼의 목소리에 있고, 스크린 리더가 이름 붙일 수 없는 색에 있지 않습니다.
- 포커스는 프레임 안의 첫 컨트롤(확인 버튼)로 가고 닫힐 때 연 쪽으로 돌아갑니다. 그것이 [Modal](./modal.md)의 트랩입니다. Rust 쪽에는 트랩이 없고 호스트가 포커스를 두고 복원합니다.
- 프롬프트의 오류는 입력 필드 자체의 오류 슬롯을 통해 알려지고, 필드는 레이블을 유지합니다. 상자의 확인 버튼은 계속 포커스 가능하므로 키보드 사용자가 이동하지 않고 다시 시도할 수 있습니다.
- `confirmText` / `cancelText`는 호출자가 넘기는 문자열이므로, 정확히 서술해야 하는 명령("OK"가 아니라 "Delete 3 rules")도 그렇게 말할 수 있습니다. 명사가 아니라 동사로 유지하십시오.

## 관련 컴포넌트

- [ConfirmDialog](./confirm-dialog.md) — 대화 상자를 이미 렌더링하는 페이지를 위한, 같은 이진 결정의 컴포넌트 버전입니다.
- [Modal](./modal.md) — 상자 뒤의 프레임이자, 폼이 필드 하나를 넘어서면 옳은 호스트입니다.
- [ProgressDialog](./progress-dialog.md) — 하나의 답보다 오래 가는 작업을 위한 장시간 대응물입니다.
- [Toast](./toast.md) — 사용자가 확인할 필요가 없는 모든 것을 위한 비차단 알림입니다.
