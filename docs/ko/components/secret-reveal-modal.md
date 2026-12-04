---
title: SecretRevealModal 비밀 값 표시 모달
icon: eye-off
component:
  layer: layer2
  group: dialogs
  order: 100
  vue: HkSecretRevealModal
  rust: SecretRevealModal
---

# SecretRevealModal 비밀 값 표시 모달

`HkSecretRevealModal`은 한 번만 표시하는 비밀 패널입니다. API 키, 토큰, 생성된 비밀번호가 정확히 한 번 표시되며, "shown only once" 고지와 복사 동사를 갖습니다. 서비스가 그것을 결코 다시 보여 주지 않기 때문입니다. 값은 prop이고, 어디서 왔는지와 언제 버릴지(보통 닫을 때)는 호출자가 정합니다.

- 생성 흐름의 끝에서, 만든 자격 증명이 사라지기 전에 복사되어야 할 때 쓰십시오. 새 API 키, 서명 시크릿, 초대 링크 등입니다.
- 값이 사용자가 *입력하는* 입력 필드일 때는 [MessageBox](./message-box.md)를 쓰십시오. 이 패널은 사용자가 아직 소유하지 않은 값을 언제나 보여 줍니다.
- Rust 미러는 Vue 형태에 없는 눌러서 표시(hold-to-reveal) 게이트를 더합니다(두 번째 절 참고). 양쪽에서 도는 흐름에서 "값이 화면에 있다"고 약속하기 전에 그 차이를 읽으십시오.

## 임포트

```tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::SecretRevealModal; // the mirror lives in `theme::`, not the crate root
use hikari_components::prelude::*;               // SecretRevealModalProps, rsx!, VNode, EventHandler
```

Rust 쪽에서 중요한 임포트 사실이 둘 있습니다. 첫째, **미러는 `theme` 모듈**에 있고 설정·테마 대화 상자 옆에 있습니다. 크레이트 루트의 `pub use theme::*`는 명시적 `pub use theme::{…}` 목록(공급자, 팔레트, 훅을 이름 붙이고 대화 상자는 아님)에 가려지므로, 크레이트 루트 glob이 `SecretRevealModal`을 끌어오지 않으며 이름 있는 경로가 필요합니다. 둘째, `rsx!` 컴포넌트 블록은 맨 식별자를 받습니다. 블록 수준 `use hikari_components::theme::SecretRevealModal;`이 매크로 안에서 `SecretRevealModal { … }`를 해석되게 합니다. 세 가지 형태를 펜스 게이트로 시험했고, 아래 세 결과는 모두 실제입니다.

- `use hikari_components::theme::SecretRevealModal;`(블록 수준) + `SecretRevealModal { … }` — **컴파일됩니다.** 여기 펜스들이 쓰는 형태이고(`SecretRevealModalProps`는 prelude에서), 그렇습니다.
- `rsx! { theme::SecretRevealModal { … } }` — **실패합니다**: 컴파일 오류가 나고(`error: unexpected token`), 캐럿이 태그의 `::` 아래에 있습니다. 컴포넌트 블록은 맨 식별자를 받습니다.
- `theme::SecretRevealModal(theme::SecretRevealModalProps { … })`를 평범한 함수 호출로 쓰고 그 vnode를 `{node}`로 렌더링 — **컴파일됩니다.** 완전 수식 경로는 Rust에서 문제없고, 컴포넌트 블록 안에서만 안 됩니다. `use hikari_components::theme::*;`도 동작하며, 대가는 테마 모듈 이름 전체를 펜스로 끌어오는 것입니다.

`SecretRevealModalProps`는 prelude에 **있습니다**(다른 테마 prop과 함께 재내보내짐). 그래서 타입에는 두 번째 줄이면 충분하고, 첫 줄의 이름 있는 `use`는 컴포넌트 함수 자체에 관한 것일 뿐입니다.

## 패널: 고지, 값 상자, 복사 동사

프레임은 34rem [Modal](./modal.md)이고, 제목은 `"{label} — {title}"`로 조합됩니다. `title`의 기본값은 지역화된 "Secret"이고, `label`은 호출자가 비밀에 붙이는 이름("API Key", "Webhook signing secret")입니다. 명시적 `title`은 조합 전체를 이기며, 빈 문자열도 마찬가지입니다(Vue의 nullish `??`, 미러의 `Some("")`).

본문은 세 부분입니다. 고지 행(경고 글리프와 `notice`, 기본 "Shown only once")으로, 사용자가 너무 일찍 대화 상자를 닫지 않게 하는 한 문장입니다. 비밀을 담고 `data-revealed`를 상태 훅으로 갖는 `code.s-secret-modal-value` 상자입니다. 그리고 복사 동사가 있는 동작 행으로, 라이브러리 `Button`이 아니라 자체 시트 클래스를 가진 맨 `button`이고, Vue가 제한하는 것과 정확히 같이 비어 있지 않은 `value`에 걸립니다. 공백도 비밀로 칩니다.

바닥은 `update:modelValue(false)`를 발생시키는 secondary "Close" 동사 하나입니다. 복사는 패널을 **닫지 않습니다.** 잘못 붙여 넣은 값에는 두 번째 복사가 여전히 필요합니다.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";

export default () => (
  <HkSecretRevealModal
    modelValue
    label="API Key"
    value="sk-live-5f2c9a7e41b8"
    notice="Copy it now — it will not be shown again."
    copyLabel="Copy key"
    onUpdate:modelValue={() => {}}
    onCopied={() => {}}
  />
);
```

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "API Key".to_string(),
        value: "sk-live-5f2c9a7e41b8".to_string(),
        notice: Some("Copy it now — it will not be shown again.".to_string()),
        copy_label: Some("Copy key".to_string()),
        revealed: true,
    }
}
```

두 카드 모두 패널을 칠합니다. TSX 카드는 비밀을 그대로 보여 주는데, Vue가 그것을 그대로 렌더링하기 때문입니다. Rust 카드는 같은 상태를 칠하려고 `revealed: true`를 명시적으로 넘기며, 스냅숏은 누름을 결코 실행하지 않습니다. 그 필드 하나를 빼면 Rust 카드는 값을 마스킹합니다. 다음 절이 그 이유를 설명합니다.

## Rust 게이트: 눌러서 표시, 그리고 고정 마스크

**[D]** Rust 형태는 Vue에 없는 제어된 표시 뒤로 값을 가둡니다. `revealed`(기본 `false`)가 `code` 상자의 내용을 정합니다. true이면 비밀, false이면 비밀도 그 길이도 지니지 않는 **고정된 여덟 개 점 마스크**입니다. 마스킹된 동안 상자는 `aria-label` "Hold to show"와 호스트 스타일링용 `data-revealed="false"`도 지닙니다.

제스처는 마우스 계열입니다. `mousedown`(주 버튼만, 그리고 텍스트 선택을 막도록 `preventDefault`를 호출)이 `on_reveal_request`로 `true`를 게시하고, `mouseup`과 `mouseleave`가 `false`를 게시합니다. 이 스택에는 문서 수준 포인터 업이 없으므로, `buttons == 0`을 보고하는 `mousemove`가 폴백 역할을 합니다. 요소가 듣지 못한 곳에서 일어난 놓기입니다. 누른 이동(어느 버튼이든 눌림)은 무동작입니다. 빈 비밀은 아무것도 게시하지 않으므로, 빈 상자에 누름을 유지해도 거기 없는 것을 보여 줄 수 없습니다.

호스트가 계획해야 할 결과가 둘입니다. 터치 누름은 표시를 스스로 구동하지 않습니다. `touch*` 바인딩이 없고, 호스트 플랫폼이 탭에 합성하는 마우스 호환 이벤트만 있습니다. 그리고 상태는 prop이므로 호스트가 `revealed: true`를 쓸 때까지 아무것도 표시하지 않습니다. 이 페이지의 펜스들이 플래그를 명시적으로 넘기는 이유이기도 하며, 스냅숏에는 누를 포인터가 없습니다.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Webhook signing secret".to_string(),
        value: "whsec_2f9c1b7d4a".to_string(),
    }
}
```

기본 상태입니다. 상자는 비밀의 실제 길이와 무관하게 `••••••••`를 보여 주고, 복사 동사는 살아 있으며(값이 비어 있지 않음), 접근 가능한 이름이 값이 의도적으로 숨겨져 있음을 알려 줍니다. 아직 `on_reveal_request`를 배선하지 않은 Rust 호스트의 정직한 기본값입니다. 패널은 스크린숏에 비밀을 흘리는 대신 "여기 비밀이 있고 눌러서 보라"로 퇴화합니다.

## 복사, 그리고 그것을 누가 수행하는가

Vue의 복사 동사는 클립보드 서비스를 실행하고 지역화된 토스트로 확인합니다. `copied`는 쓰기가 성공했을 때만 발생하므로, 거부된 클립보드 권한은 거짓 성공이 아니라 조용합니다. 게이트는 양쪽이 같습니다. 빈 `value`가 버튼을 비활성화하고 핸들러가 그것을 다시 확인하므로, 비활성 버튼이 엉뚱한 합성 클릭으로 발생할 수 없습니다.

`[D]` wasip2에는 클립보드가 없고 이 릴리스에는 토스트 호스트가 없으므로, Rust 미러는 누름을 `on_copied`로 보고하고 **호스트**가 쓰기(및 그 확인)를 수행합니다. 버튼은 여전히 콘텐츠에 걸려 있어 패널이 동작할 수 없는 복사를 결코 제안하지 않지만, `on_copied`에서 아무것도 하지 않는 Rust 호스트는 눈에 띄게 아무것도 하지 않는 버튼을 배포합니다.

```hikari rust
use hikari_components::theme::SecretRevealModal;
rsx! {
    SecretRevealModal {
        open: true,
        label: "Recovery code".to_string(),
        value: String::new(),
        revealed: true,
        notice: Some("Generate a key first.".to_string()),
        copy_label: Some("Copy code".to_string()),
    }
}
```

빈 상태입니다. `value`가 `""`이므로 복사 동사가 네이티브 `disabled` 속성과 함께 렌더링되고 Close만 실행 가능합니다. 패널이 열린 뒤 생성 호출이 실패했을 때 페이지가 도달하는 상태이며, 비활성 플래그가 시각적 스타일이 아니라 실제 속성인 이유입니다.

## 상호작용

상호작용 예제는 열림 플래그와 복사 확인을 모두 호스트에 두며, Rust 호스트가 `revealed`에 쓰는 형태와 같습니다. 이 카드의 Rust 쪽은 위의 선언적 형태입니다. 스냅숏은 핸들러도 누름도 실행하지 않습니다.

```hikari tsx
import { HkSecretRevealModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const copied = ref("Not copied yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Create a key</button>
    <span>{copied.value}</span>
    <HkSecretRevealModal
      modelValue={open.value}
      label="Deploy key"
      value="dk_71c0a4e9b3"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onCopied={() => { copied.value = "Copied to the clipboard."; }}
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
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |
| `copyLabel` | `String` | `undefined` | — |
| `notice` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `copied` | — |

### Rust

**속성** — `SecretRevealModal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `label` | `String` | `""` | Secret label (e.g. "API Key"). |
| `value` | `String` | `""` | The secret value to reveal. |
| `copy_label` | `Option<String>` | `None` | Copy button label override. |
| `notice` | `Option<String>` | `None` | "Shown once" notice override. |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`). |
| `revealed` | `bool` | `false` | Controlled reveal state (the wave-brief hold channel — see the header deltas). |
| `on_reveal_request` | `Option<EventHandler<bool>>` | `None` | Fired with the requested reveal state: `true` on press (hold wants the secret), `false` on release / leave / buttonless move. |
| `on_copied` | `Option<EventHandler<()>>` | `None` | The copy verb — the host performs the clipboard write + toast. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 접근성

- 프레임은 [Modal](./modal.md) 대화 상자입니다. `role="dialog"`, `aria-modal="true"`, 조합된 제목 `"<label> — <title>"`로 이름이 붙습니다. 구체적인 `label`을 넘기십시오. "API key"가 대화 상자 이름으로서 "Secret"보다 잘 읽힙니다.
- 고지는 읽기 순서의 첫 번째입니다. 중요한 지시이기 때문입니다. 스크린 리더 사용자는 값에 닿기 전에 "shown only once"를 들어야 합니다.
- 값 상자는 평문을 담은 `code` 요소이므로, 요청에 따라 글자 단위로 읽히고 선택할 수 있습니다. 비밀의 크기를 흘릴 길이 기반 마스크는 양쪽 어디에도 없습니다.
- 복사 동사는 콘텐츠에 걸린 실제 버튼입니다. 비활성일 때는 사용할 수 없음으로 알려지고 Tab에서 건너뜁니다. 사용자가 그곳에 도달할 수 있다면 그 상태를 눈에 보이는 설명과 짝지으십시오(고지 행이 맞는 자리입니다).
- Rust 쪽에서 마스킹된 동안 값 상자는 `aria-label` "Hold to show"와 `data-revealed="false"`를 지닙니다. 표시 채널은 `code` 상자에 바인딩된 포인터 누름(`mousedown` / `mouseup` / `mouseleave` / `mousemove`)이고, 키보드 동작이 아닙니다. 완전히 키보드로 조작되어야 하는 Rust 표면은 패널에 `revealed`를 쓰는 자체의 명시적 표시 컨트롤을 짝지어야 합니다.
- 복사 확인은 Vue에서는 시각적(토스트)이고 Rust에서는 호스트의 책임입니다. 어떤 확인을 렌더링하든 스크린 리더가 닿을 수 있는 곳에 텍스트로 렌더링하십시오. 버튼의 색 변화만으로는 토스트가 목격 사용자에게 주는 확인을 그 사용자에게서 빼앗습니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 패널이 타고 가는 프레임과 닫기 계약입니다.
- [MessageBox](./message-box.md) — 사용자가 제공하는 값에 대한 명령형 프롬프트입니다.
- [CopyBadge](./copy-badge.md) — 값이 페이지에 있을 수 있을 때의 인라인 복사 어포던스입니다.
- [ConfirmDialog](./confirm-dialog.md) — 비밀을 회전하거나 폐기하기 전의 확인입니다.
