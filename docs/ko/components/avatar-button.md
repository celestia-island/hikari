---
title: AvatarButton 아바타 버튼
icon: circle-user
component:
  layer: layer1
  group: buttons
  order: 100
  vue: HkAvatarButton
  rust: AvatarButton
---

# AvatarButton 아바타 버튼

`HkAvatarButton`은 아바타 트리거입니다: 모든 애플리케이션 화면 상단에 있는 둥근 계정 버튼입니다. 공유 아바타 문법 — 이미지, 이미지가 없거나 로딩에 실패했을 때의 자연스러운 글자 대체, 28px 둥근 형태 — 을 소유하므로 모든 화면이 같은 방식으로 렌더링합니다.

- 이것은 트리거이지 메뉴가 아닙니다: 누를 때 열리는 것은 호스트의 몫입니다. 이미 하나가 들어 있는 표준 콘솔 헤더는 admin header를 참고하세요.
- 동작 없이 어떤 콘텐츠의 주인이 누구인지만 보여 주려면 버튼이 아니라 아바타를 쓰세요.

## 임포트

```tsx
import { HkAvatarButton } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::AvatarButton;
```

Vue 형태에서는 컴포넌트가 명명 내보내기 `HkAvatarButton`이고, Rust 형태에서는 함수가 `hikari_components::theme::AvatarButton`이므로 펜스는 그에 대한 블록 범위 `use`로 시작합니다.

## 이미지, 글자, 빈 이름

`avatarUrl`은 사진이고, `username`은 사진이 없을 때 보여 줄 글자 — 첫 문자를 대문자로 — 이자 이미지의 대체 텍스트입니다. 둘 다 없으면 버튼은 `?`를 보여 줍니다. `label`은 트리거의 접근 가능한 이름이며, 사용자가 누구인지가 아니라 무엇을 여는지를 말해야 합니다.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={indigo} username="Hikari" label="Account menu" />
    <HkAvatarButton username="Hikari" label="Account menu" />
    <HkAvatarButton label="Sign in" />
  </div>
);
```

```hikari rust
use hikari_components::theme::AvatarButton;
let indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: indigo.to_string(),
            username: "Hikari".to_string(),
            label: Some("Account menu".to_string()),
        }
        AvatarButton { username: "Hikari".to_string(), label: Some("Account menu".to_string()) }
        AvatarButton { label: Some("Sign in".to_string()) }
    }
}
```

## 여는 것

`popup`은 `aria-haspopup` 값 — 드롭다운이면 `"menu"`, 드로어면 `"dialog"` — 이고, `expanded`는 그 메뉴가 열려 있는지를 알리는 `aria-expanded`입니다. 드로어 모드 트리거는 알릴 펼침 상태가 없으므로 펼침 상태도 가지지 않습니다.

```hikari tsx
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";

export default () => (
  <div style={row}>
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Account menu" popup="menu" expanded={false} />
    <HkAvatarButton avatarUrl={teal} username="Nadiya" label="Profile drawer" popup="dialog" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{AvatarButton, AvatarButtonPopup};
let teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(true),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Account menu".to_string()),
            popup: Some(AvatarButtonPopup::Menu),
            expanded: Some(false),
        }
        AvatarButton {
            avatar_url: teal.to_string(),
            username: "Nadiya".to_string(),
            label: Some("Profile drawer".to_string()),
            popup: Some(AvatarButtonPopup::Dialog),
        }
    }
}
```

## 상호작용

`click`은 네이티브 `MouseEvent`를 담습니다. 예제는 계정 전환기입니다: 누를 때마다 다음 사용자로 넘어가고, 새로운 `avatarUrl`은 새 로드 시도를 받습니다. 작은 메뉴가 함께 열리고 `expanded`가 이를 따라갑니다.

```hikari tsx
import { ref } from "vue";
import { HkAvatarButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const indigo = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%236366f1'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const teal = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Crect%20width='64'%20height='64'%20rx='32'%20fill='%230d9488'/%3E%3Ccircle%20cx='32'%20cy='25'%20r='11'%20fill='%23ffffff'/%3E%3Cpath%20d='M12%2058a20%2015%200%200%201%2040%200z'%20fill='%23ffffff'/%3E%3C/svg%3E";
const users = [
  { name: "Hikari", avatar: indigo },
  { name: "Nadiya", avatar: teal },
  { name: "Guest", avatar: "" },
];
const box: CSSProperties = { position: "relative", width: "fit-content" };
const menu: CSSProperties = {
  position: "absolute",
  top: "36px",
  left: 0,
  minWidth: "160px",
  padding: "4px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#ffffff",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12)",
};

export default () => {
  const index = ref(0);
  const open = ref(false);
  const user = () => users[index.value] ?? users[0];
  return (
    <div style={box}>
      <HkAvatarButton
        avatarUrl={user().avatar}
        username={user().name}
        label="Account menu"
        popup="menu"
        expanded={open.value}
        onClick={() => {
          index.value = (index.value + 1) % users.length;
          open.value = !open.value;
        }}
      />
      {open.value ? <div style={menu}>Signed in as {user().name}</div> : null}
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `username` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `popup` | <code>String as PropType&lt;"menu" &#124; "dialog" &#124; undefined&gt;</code> | `undefined` | — |
| `expanded` | `Boolean` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**속성** — `AvatarButton`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue `avatarUrl`, default ""). |
| `username` | `String` | `""` | Signed-in name: the fallback letter, and the image's `alt`. |
| `label` | `Option<String>` | `None` | Accessible label for the trigger — what it OPENS, not who it is. |
| `popup` | `Option<AvatarButtonPopup>` | `None` | `aria-haspopup` value (Vue `popup`). |
| `expanded` | `Option<bool>` | `None` | `aria-expanded`; omit for drawer-mode triggers (no open state). |
| `failed` | `bool` | `false` | CONTROLLED failed-load latch (Vue: the internal `avatarFailed` ref). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The trigger image failed to load (the host sets `failed`). |
| `on_click` | `Option<EventHandler<MouseEvent>>` | `None` | Trigger pressed (Vue: the `click` emit, the event verbatim). |

<!-- api:end -->

## 노트

- Rust 미러는 상태를 보관하지 않습니다: 이미지 로드 실패는 `on_error`로 보고되고 호스트가 `failed` 프로퍼티를 설정할 때만 기억됩니다. 새 `avatar_url`에서 이를 초기화하는 것도 호스트의 일입니다.
- Vue 형태에서는 추가 속성이 버튼 엘리먼트로 흘러 내려가지만, Rust 형태에는 타입 지정된 프로퍼티만 있습니다.
- 이 버튼에는 의도적으로 호버 베일이 없습니다: 여는 것이 아바타 편집기가 아니라 메뉴이기 때문입니다.

## 접근성

- 항상 `label`을 넘기세요: 이것은 버튼의 접근 가능한 이름(`aria-label`)이며, 사용자 이름이 아니라 목적지를 지칭해야 합니다 — “계정 메뉴”처럼요.
- 실제로 열리는 것에 맞춰 `popup`과 `expanded`를 설정하세요. 보조 기술이 알리는 것이 바로 이들입니다.
- 이미지의 대체 텍스트는 사용자 이름이고, 글자 대체는 레이블 외에는 보조 기술에 제공할 텍스트가 없습니다.

## 관련 컴포넌트

- [HkAuthSsoButton](./auth-sso-button.md) — 로그인한 사용자가 아니라 로그인을 위한 신원 타일입니다.
- [HkHoverRevealAction](./hover-reveal-action.md) — 행의 동작을 필요할 때까지 숨겨 둡니다.
