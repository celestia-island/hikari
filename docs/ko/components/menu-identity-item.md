---
title: 메뉴 정체성 항목
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem 메뉴 정체성 항목

`HkMenuIdentityItem`은 사용자 메뉴 맨 위의 정체성 행입니다. 이름 옆의 둥근 아바타와 선택 사항인 부제, 그리고 그 아래의 선택 사항인 배지 묶음으로 이루어집니다. 아바타는 URL을 주면 이미지, 주지 않으면 글자 칩이며, 로드에 실패한 URL은 브라우저의 깨진 이미지 글리프 대신 같은 칩으로 대체됩니다.

- 이것은 컨트롤이 아니라 *표시* 행입니다. 어느 쪽에서도 클릭 핸들러도, 포커스 대상도, 호버 상태도 없으므로, 옆의 계정 동작은 [MenuActionItem](./menu-action-item.md) 같은 별도의 행으로 만듭니다.
- 그 패딩은 메뉴 패널 자체의 행 패딩에 투명 테두리를 예약한 것이라서, 같은 리스트에서 위의 동작 행들과 내비게이션 행들에 정렬됩니다.
- 캡션 아래의 행 묶음은 [MenuSection](./menu-section.md)이고, 자체 상태를 가진 내비게이션 행은 [NavItem](./nav-item.md)입니다.

## 임포트

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `MenuIdentityItem(MenuIdentityItemProps { … })`이고, 구조체는 프렐류드에 있습니다. `rsx!` 안에서 모든 prop을 생략할 수 있고(다섯 필드 모두 기본값이 있음), 그래서 빈 블록은 빈 텍스트 열과 함께 "?" 칩을 렌더링합니다. Vue의 `#badges` 슬롯은 `badges` 필드이고 `Option<Element>`입니다. `badges: Some(rsx! { … })`로 쓰십시오.

미러는 Vue 렌더의 줄 단위 이식입니다. 둘은 같은 스타일시트에서 같은 클래스 이름을 만듭니다(`no_hash`로 크레이트에 벤더링되어 `.hk-menu-identity-item*`이 양쪽에서 문자 그대로입니다). 두 가지 동작 차이는 발견에 맡기지 않고 아래에 문서화합니다.

## 아바타, 글자 폴백 그리고 alt 텍스트

아바타 셀은 36px 폭이고 `aria-hidden="true"`입니다. 아바타는 장식이고, 옆의 이름이 정체성입니다. 셀을 채우는 것은 `avatarUrl`에 달려 있습니다.

- 참 같은 URL은 `object-fit: cover`로 `<img>`를 렌더링하며, alt 텍스트는 `avatarAlt`, `avatarAlt`가 비어 있으면 `name`입니다(Vue는 `avatarAlt || name`을 렌더링하고, Rust의 `menu_identity_img_alt`가 같은 함수입니다).
- 빈 URL 또는 브라우저가 로드하지 못한 URL은 글자 칩을 렌더링합니다. `name`의 첫 글자를 대문자로 바꾼 것이고, 이름이 없으면 `?`입니다. 로드 실패 래치는 `HkAvatar`와 `HkAvatarButton`과 공유되며(`useAvatarImage`) URL 단위라서, 새 `avatarUrl`은 행 수명 동안 깨진 채로 남지 않고 새로 시도됩니다.

`name`과 `subtitle`은 각각 비어 있지 않을 때만 렌더링되므로, 빈 문자열은 빈 줄이 아니라 "줄 없음"을 뜻합니다. 열보다 긴 이름은 말줄임되며, 두 줄 모두 `white-space: nowrap`에 `text-overflow: ellipsis`입니다.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

로드 실패 래치는 Vue 전용입니다. 렌더링 사이에 살아남는 상태이기 때문입니다. Rust 미러에는 인스턴스별 상태가 없어 `avatar_url`이 비어 있지 않을 때마다 `img` 분기를 렌더링하므로, Rust 형태의 낡은 URL은 호스트가 다른 URL을 넘길 때까지 브라우저의 깨진 이미지 글리프를 유지합니다.

## 배지와 빈 슬롯 띠

`#badges` 슬롯은 `div.hk-menu-identity-item__badges` 안에 렌더링됩니다. 부제 아래 2px에 있는 줄바꿈 플렉스 행입니다. 거기 넣은 칩은 자체 크기와 잉크를 유지하고, 행은 정렬과 줄바꿈만 합니다.

래퍼는 슬롯이 *제공된* 한 존재하며, 아무것도 담지 않아도 그렇습니다. 제공되었지만 비어 있는 Vue 슬롯이 패딩이 있는 띠를 유지하는 것과 정확히 같습니다. Vue에서는 슬롯의 존재를 검사하므로(`slots.badges && …`), 빈 함수를 넘겨도 래퍼가 렌더링됩니다. Rust에서도 제공된 `badges: Some(…)`가 래퍼를 렌더링하며, `Some(empty_vnode())`도 마찬가지입니다. 래퍼를 아예 없애려면 슬롯을 생략하거나 `None`을 넘기십시오.

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Vue 예제의 칩은 [Tag](./tag.md) 칩입니다. Rust 크레이트에는 그 컴포넌트의 미러가 없으므로(그쪽 `Tag`는 Rust 크레이트 고유 컴포넌트, 미러 이전의 원본입니다), Rust 예제는 라이브러리의 배지가 이미 쓰는 클래스인 `span.hk-badge`로 칩 모양을 유지합니다.

## 폴백 글자, 바이트 단위

Vue는 `(name || "?").charAt(0).toUpperCase()`를 읽고, Rust의 `menu_identity_fallback_initial`은 이름의 첫 `char`를 읽어 대문자로 바꿉니다. ASCII와 BMP 문자에서는 둘이 일치하며, 두 엔진이 공유하는 확장 사례도 포함됩니다(`"ß".toUpperCase()`는 양쪽에서 `"SS"`입니다).

둘은 성상 밖(astral) 문자에서 어긋납니다. JavaScript의 `charAt(0)`은 UTF-16 코드 단위를 다루므로 이모지로 시작하는 이름은 서로게이트 쌍의 절반을 내고, `toUpperCase`는 이를 바꾸지 않습니다. Rust의 `char`는 유니코드 스칼라 하나이므로 미러는 이모지 자체를 보여 줍니다. 결합 문자나 변이 선택자로 시작하는 이름도 같은 식으로 동작합니다. Vue는 코드 단위 하나를, Rust는 스칼라 하나를 취합니다. 폴백 칩이 중요하다면 첫 글자를 평범한 글자로 유지하십시오.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**속성** — `MenuIdentityItem`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## 접근성

- 행 자체는 `role="presentation"`이고 어떤 핸들러도 바인딩하지 않으므로, 그 안의 어떤 것도 포커스 가능하지 않고 어떤 상태도 알려지지 않습니다. "계정 설정 열기"가 필요한 메뉴는 이 행을 클릭 가능하게 만드는 대신 옆에 실제 컨트롤을 둡니다.
- 아바타 셀은 `aria-hidden="true"`이므로 `<img>`의 `alt`는 결코 알려지지 않고, 스크린 리더가 읽는 것은 이름 줄입니다. `avatarAlt`는 이미지가 그 숨은 셀 바깥으로 도달하는 경우(복사한 URL, 컨텍스트 메뉴의 "이미지 열기")를 위해 여전히 설정할 만하며, 비어 있으면 `name`으로 대체됩니다.
- 글자 칩은 숨은 셀 안의 `span`이라서 역시 알려지지 않습니다. 폴백 아바타는 이름 뒤에 어수선한 글자로 읽히는 일이 없습니다.
- 이름과 부제는 열 안의 평범한 `span`이라서 레이아웃 외에 어떤 구분자도 없이 순서대로 읽힙니다("Ada Lovelace, Owner"). 부제는 두 번째 이름이 아니라 보충 설명 문구로 유지하십시오.
- 배지는 텍스트 열 안에서 렌더링되고 *숨겨지지 않으므로*, 그 텍스트(예제의 칩, 또는 직접 쓴 문자열)가 부제 뒤에 알려집니다. 짧은 칩 둘은 잘 읽히고, 긴 문자열은 그렇지 않습니다.

## 관련 컴포넌트

- [MenuActionItem](./menu-action-item.md) — 이 정체성 블록 아래의 상호작용 행들입니다.
- [MenuSection](./menu-section.md) — 그 행들을 정체성 블록 아래로 묶는 캡션이 붙은 묶음입니다.
- [NavItem](./nav-item.md) — 그 행이 정체성이 아니라 목적지일 때의 내비게이션 행입니다.
- [NavSidebar](./nav-sidebar.md) — 행들이 이 행의 선행 가장자리를 공유하는, 미리 만들어진 내비게이션 띠입니다.
