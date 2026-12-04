---
title: AuthSsoButton SSO 로그인 버튼
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton SSO 로그인 버튼

`HkAuthSsoButton`은 전체 채널이 하나의 리다이렉트인 로그인 화면을 위한 단일 제공자 로그인 버튼입니다: 제공자의 표식이 들어간 큰 정사각 타일이 있고, 그 바로 아래에 제공자 이름이 그대로 보입니다. 클릭 대상은 타일이며, 레이블은 타일 바깥에 있어서 대상은 깔끔한 정사각형으로 남고 이름은 평상시에도 읽을 수 있습니다.

- 자체 백엔드로 제출하는 로그인 폼은 [HkAuthSubmitButton](./auth-submit-button.md)을 씁니다.
- 여러 제공자를 제시할 때는 제공자마다 버튼을 하나씩 나란히 렌더링하세요 — 이들은 서로 독립적이며 하나의 그룹이 아닙니다.

## 임포트

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

이 컴포넌트는 Vue 라이브러리에만 제공되며 Rust 미러는 없습니다.

## 브랜드 표식

`label`은 필수입니다: 캡션이자 버튼의 접근 가능한 이름입니다. `icon`은 렌더링 가능한 임의의 노드 — 브랜드 SVG, `<img>`, 아이콘 컴포넌트 — 입니다. Vue JSX에서는 SVG 속성을 케밥 표기로 적습니다(`strokeWidth`가 아니라 `stroke-width`). 이 버튼은 백엔드와 통신하지 않고 OAuth URL도 만들지 않습니다: 리다이렉트는 소비자가 소유하고, `click`을 처리합니다.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## 대체 표시와 상태

`icon`이 없으면 타일은 레이블의 첫 글자를 보여 줍니다. `loading`은 외부에서 진행 중인 상태 — 리다이렉트가 시작되어 페이지가 탐색이 완료되기를 기다리는 상태 — 이고, `disabled`는 추가 방어이며, 둘 중 어느 것이든 타일을 비활성화합니다.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## 상호작용

`click`은 누르거나 Enter / Space를 눌렀을 때 발생합니다. 예제는 타일을 진행 중 상태로 바꾸고, 실제 호스트는 같은 핸들러에서 리다이렉트를 시작합니다.

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | — |

<!-- api:end -->

## 접근성

- 타일은 `<button type="button">`이며 접근 가능한 이름은 `label`입니다. 아이콘은 장식이므로 `aria-hidden`을 가져야 합니다.
- 타일 아래의 캡션은 버튼의 일부가 아닌 별도의 텍스트 노드이므로 이름이 두 번 알려지지 않습니다.
- `loading` 또는 `disabled`인 동안에는 네이티브 `disabled` 속성이 설정됩니다.

## 관련 컴포넌트

- [HkAuthSubmitButton](./auth-submit-button.md) — 자격 증명 폼의 제출 컨트롤입니다.
