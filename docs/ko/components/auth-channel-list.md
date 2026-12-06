---
title: 인증 채널 목록
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList 인증 채널 목록

- 목적지가 추측되지 않고 이름 붙여지는 곳이면 어디든 쓰십시오. 행이 채널 이름을 밝혀 주는 반면, 이 목록을 대체한 작은 사각형 아이콘 타일은 그 이름을 호버 툴팁 뒤에 숨겼습니다.
- 컨트롤 계약은 auth 키트의 나머지와 같습니다. 목록은 결코 백엔드와 대화하지 않습니다. 호스트가 `methods`를 주입하고 `select(key)`를 처리하거나, 행에 `href`를 주고 행이 스스로 이동하게 합니다.
- 부모의 다른 본문은 자격 증명을 위한 [SignInCard](./sign-in-card.md)와 단계 상향을 위한 [MfaVerifyCard](./mfa-verify-card.md)입니다.

## 임포트

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList`는 Vue 전용입니다. `packages/components/src`에는 `AuthChannelList` 미러도 `pub fn AuthChannelList`도 없으므로, 이 페이지의 Rust 쪽은 이번 물결에서 대응물이 없습니다. 항목은 `{ key, label, icon?, disabled?, href? }`입니다.

## 행, 이름과 마크

항목마다 행 하나가 됩니다. 마크는 선택적이고 미리 만들어진 vnode(브랜드 SVG, `<img>`, 호스트가 렌더링하는 무엇이든)이며 `aria-hidden`이므로, 아이콘이 없으면 슬롯이 비고 레이블이 여전히 행을 떠받칩니다. 레이블은 보이는 이름이자 행의 접근 가능한 이름입니다.

`href`가 없는 행은 `<button type="button">`입니다. 누르면 `select(key)`를 발생시키고 호스트가 스스로 이동합니다. `href`가 있는 행은 실제 `<a>` 요소이므로 가운데 클릭, Ctrl 클릭, 크롤러가 동작합니다. `select(key)`가 먼저 — 브라우저가 링크를 따라가기 전에 동기적으로 — 발생하고, 기본 내비게이션은 **막히지 않습니다**.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

목록은 일부러 평범한 크롬입니다. 채널마다 테두리 행 하나이고, 토큰 기반이며 다크 모드를 인지하고, 사각 프레임도 호버 노출도 없습니다. 로그인 흐름 목적지 버튼의 형태로 작은 아이콘 타일을 대체한 이유는, 타일이 채널 이름을 툴팁 뒤에 숨기는 반면 행은 그것을 밝히기 때문입니다.

## 비활성화된 목적지

항목의 `disabled`는 행을 보이지 않게 하지 않고 행동에서 빼냅니다. 배포가 Feishu를 아직 연결 중이면서 존재한다는 것만 보여 주고 싶을 수 있습니다. 비활성화된 버튼 행은 네이티브 `disabled` 속성을 지닙니다. 비활성화된 *링크* 행은 그럴 수 없으므로(앵커에는 네이티브 비활성 상태가 없습니다) `href`를 완전히 잃고 `aria-disabled="true"`를 유지해 상태가 여전히 낭독됩니다. 두 경우 모두 누름 핸들러는 무효입니다.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## 행 하나 또는 여럿

목록은 두 형태에서 같은 컴포넌트이며, 그래서 [LoginFlow](./login-flow.md)에 두 번째 것이 필요하지 않습니다. 단일 제공자 `sso` 채널은 항목을 정확히 하나 넘기고 — 행이 목적지의 이름을 밝히고 `sso-click`이 호스트에게 OAuth URL을 만들러 가라고 보냅니다. 다중 제공자 채널은 각 제공자를 항목에 매핑하고 `provider-select`가 `(channel, provider)`를 지닙니다.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Vue 전용.** 이 컴포넌트에는 Rust 쌍둥이가 없으므로 이 페이지의 모든 예제는 TSX 전용입니다. 같은 목록이 필요한 Rust 호스트는 행을 직접 만들고 [SignInCard](./sign-in-card.md)와 [MfaVerifyCard](./mfa-verify-card.md)를 다시 링크해야 하며, 이것이 실제로 존재하는 두 auth 미러입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## 접근성

- 각 행의 접근 가능한 이름은 그 `label`이고 컨트롤 자체의 `aria-label`로 설정되므로, 보이는 텍스트와 낭독되는 이름이 어긋날 수 없습니다.
- 제공자 마크는 `aria-hidden` 스팬으로 감싸집니다. 브랜드 글리프는 이름에 아무것도 보태지 않고, 마크가 없는 행도 있는 행과 똑같이 읽힙니다.
- 행은 네이티브 컨트롤(`<button type="button">` 또는 `<a href>`)이므로 Tab 순서에 있고, Enter와 Space(버튼) 또는 Enter(링크)로 활성화되며, 브라우저 자체의 링크 제스처로 새 탭에서 열립니다.
- 비활성화된 행은 네이티브 `disabled`(버튼)이거나 `href`가 없고 `aria-disabled="true"`(링크)입니다. 두 형태 모두 누름은 무효이지만 행은 읽을 수 있는 상태로 남으므로, 상태가 낭독되고 행이 사라졌다는 뜻이 아닙니다.
- 목록은 컨트롤의 평범한 세로 열이지 `role="list"`가 아닙니다. 낭독할 리스트 의미론이 없고 여기서는 그것이 맞습니다. 행들은 순서가 아니라 대안들이며, 스크린 리더 사용자가 탭으로 지나가면 목적지를 하나씩 차례로 듣습니다.

## 관련 컴포넌트

- [LoginFlow](./login-flow.md) — 단일 제공자든 다중 제공자든 모든 `sso` 채널에 대해 이 목록을 렌더링하는 패널입니다.
