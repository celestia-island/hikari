---
title: Avatar 아바타
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar 아바타

`HkAvatar`는 신원 칩입니다: 사진을 보여 주거나 이름의 첫 글자로 대체되는, 둥근 고정 크기 표면입니다. 이것이 라이브러리의 유일한 아바타 문법입니다 — 둥근 형태, 글자 칩, 이미지 실패 래치가 모두 여기에 있어서 모든 명단, 목록 행, 계정 화면이 같은 방식으로 사람을 표현합니다. 동작이 붙지 않은 채 사람이나 조직을 표현하는 곳이면 어디든 이것을 쓰세요.

- 아바타 자체가 메뉴를 여는 트리거일 때는 [HkAvatarButton](./avatar-button.md)을 쓰세요: 같은 아바타를 조합하면서 버튼 의미론을 더합니다.
- 아바타 모서리에 고정된 개수나 색 점은 [HkCornerBadge](./corner-badge.md)이며, 이 컴포넌트의 변형이 아닙니다.
- 한 행에 붙는 유형이나 상태 같은 짧은 메타데이터는 아바타가 아니라 [Badge](./badge.md)나 [Tag](./tag.md) 칩입니다.

## 임포트

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 평범한 함수 `Avatar(AvatarProps { … })`입니다. `rsx!` 안에서는 모든 프로퍼티를 생략할 수 있고, 생략한 프로퍼티는 기본값을 취하며, 컴포넌트의 자식은 전혀 렌더링되지 않습니다 — 아바타의 내용은 `src`와 `name`만으로 결정됩니다.

## 크기

세 단계 — `sm`, `md`(기본값), `lg` — 는 `hk-avatar-{size}`로 전달되며, 각각 32px, 40px, 48px 정사각형이고 글자 칩에 맞는 글자 크기가 함께 지정됩니다.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## 이미지와 글자 대체

`src`가 있으면 `alt`가 `name`인 `<img>`를 렌더링하고, 없거나 그 이미지 로딩에 실패하면 이름의 첫 글자를 대문자로 `span.hk-avatar-fallback` 칩에 렌더링합니다. 대체된 글자는 JavaScript가 문자를 세는 방식으로 `name`의 첫 문자이며, `name`이 없으면 지역화된 `?` 플레이스홀더로 넘어갑니다.

이미지 실패 래치는 URL 단위입니다: 404가 나면 깨진 그림을 src가 없는 분기가 그리는 것과 똑같은 글자 칩으로 바꾸고, `src`를 새 URL로 가리키면 이미지에 새로 시도할 기회가 주어집니다. 그래서 명단에 브라우저의 깨진 그림 글리프가 나타나지 않습니다. Rust 미러는 주어진 `src`를 그대로 렌더링합니다 — 로드 상태를 가지지 않으므로 스냅샷에 이미지가 표시됩니다.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**속성** — `Avatar`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## 접근성

- 이미지가 있으면 아바타는 장식에 가까운 중립적 요소입니다: `<img alt>`가 `name`이므로 사람의 이름은 한 번 알려지고 칩에 추가 레이블이 필요 없습니다.
- 이미지가 없으면 대체 칩은 평문입니다 — 접근 가능한 이름이 단일 이니셜이 됩니다. 한 행에서 두 사람을 구별하는 유일한 것이 그 이니셜이라면, 전체 이름을 그 행 자체의 텍스트에 넣어 이니셜만 알려지는 일이 없게 하세요.
- 아바타는 포커스를 받지 않고 상호작용 의미론도 없습니다. 트리거로 만드는 것은 [HkAvatarButton](./avatar-button.md)의 일이며, 키보드 이야기는 그 페이지에서 다룹니다.

## 관련 컴포넌트

- [HkAvatarButton](./avatar-button.md) — 같은 둥근 아바타를 메뉴 트리거로 씁니다.
- [HkCornerBadge](./corner-badge.md) — 아바타 모서리에 고정되는 점, 개수, 레이블입니다.
- [HkBadge](./badge.md) — 신원이 아니라 메타데이터를 위한 작은 톤 코드 레이블입니다.
