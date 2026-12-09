---
title: 페이지 헤더
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader 페이지 헤더

`HkPageHeader`는 관리자 및 백엔드 페이지를 위한 공유 인페이지 셸 헤더입니다: 선택적 아이콘, 부제, 리드, 타이틀 엑스트라와 함께 왼쪽에 큰 `h1` 제목을 두고, 오른쪽 정렬 도구 행을 `actions` 슬롯에 둡니다. **페이지가 자기 동작을 소유합니다** — 상단 앱 바는 정체성과 내비게이션만 담고, 이 띠가 페이지 자체의 도구를 담습니다.

- 모든 관리자 하위 페이지 상단에 두어 콘솔 전반에서 구성이 같게 유지되도록 하십시오: 제목 하나, 선택적 부제 하나, 도구 클러스터 하나입니다.
- `dense` 변형은 콘텐츠 위에 이미 크롬이 많은 페이지를 위한 압축 형태입니다.
- 헤더를 이미 조합한 명단 페이지는 [AdminTablePage](./admin-table-page.md)이고, 대화 상자의 제목 표시줄은 대화 상자 자체의 것입니다.

## 임포트

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `PageHeader(PageHeaderProps { … })`입니다. `title`은 Vue에서 필수 prop이고 Rust에서는 평범한 `String`(기본값 `""`)입니다. props 매크로가 모든 필드를 전수형으로 만들기 때문이며, `rsx!` 안에서는 다른 모든 prop을 생략할 수 있습니다.

## 제목, 아이콘, 부제, `dense` 변형

제목은 실제 `h1.hk-page-header-title`이며 제목 텍스트를 `span.hk-page-header-title-text`에 담고, 그 주위에 선택적 장식 두 개를 둡니다: `icon`(Vue에서는 컴포넌트, Rust에서는 미리 만든 노드)은 글리프가 안에 들어가는 1.75rem 순수 박스인 `span.hk-page-header-icon`(색조 판은 의도적으로 없음 — 글리프의 기본 색이 곧 전체 강조)에 들어가고, `lead` 슬롯은 아이콘 **앞**에 오면서(보통 뒤로 가기 어포던스) 제목 의미가 살아남도록 제목 안에 머뭅니다.

`subtitle`은 제목 아래의 `p`이며 비어 있지 않을 때만 렌더링됩니다. `dense`는 `hk-page-header-dense`를 덧붙여 — 제목이 작아지고 간격이 좁아집니다 — 유일한 변형입니다.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### 유일한 DOM 차이

**[D]** Rust 제목 span은 `title="{title}"`을 가지므로, 시트가 잘라 내는 제목(`text-overflow: ellipsis; white-space: nowrap`)이 호버에서 닿을 수 있게 유지됩니다. Vue는 같은 말줄임을 **툴팁 없이** 제공합니다. 그 툴팁이 이 컴포넌트의 유일한 DOM 차이이며 의도적입니다 — 미러의 헤더는 이를 `[D]`로 기록합니다.

## 동작 행, 리드, 타이틀 엑스트라

`actions`는 오른쪽 정렬 도구 클러스터입니다: 버튼, 오버플로 트리거, 페이지 자체의 개수 표시입니다. 슬롯에 콘텐츠가 있을 때만 렌더링되므로 `v-if`로 빠진 클러스터는 빈 띠를 남기지 않습니다. Vue에서는 검사가 `slots.actions`입니다(제공되었지만 비어 있는 슬롯에도 래퍼가 나타납니다). Rust에서는 빈 노드 — `Element` 기본값, 빈 프래그먼트, 공백 텍스트 — 가 **없음**으로 간주됩니다. vnode는 “슬롯이 제공되었지만 비어 있음”과 “슬롯 없음”을 구별할 수 없기 때문입니다.

`titleExtra`는 `h1` 안의 제목 텍스트 뒤에 놓입니다: 인라인 칩, 상태 배지, 모노 id입니다. `lead`는 위에서 설명한 선두 컨트롤입니다. 둘 다 Rust 쪽에서 `actions`와 같은 이유로 `Option<Element>`입니다.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## 아이콘 노드와 폴스루 클래스

`icon`은 타입이 실제로 다른 유일한 prop입니다: Vue는 `Component`를 받아 `h()`를 호출하는 반면, Rust는 이미 만들어진 `Element`를 받아 같은 `span.hk-page-header-icon` 박스에 넣습니다. 그 박스 — 의도적으로 무채의 1.75rem 타일 — 는 글리프가 아니라 시트에 속하므로, 글리프 크기가 적절하기만 하면 두 형태가 같게 보입니다.

두 아이콘 시스템도 다릅니다: Vue 페이지는 lucide 컴포넌트를 쓰고 Rust 페이지는 `Icon { icon: MdiIcon::… }`를 씁니다. 존재하지 않는 이름을 미러링하기보다 양쪽에서 같은 의미의 글리프를 고르십시오(이 페이지의 페어들은 직접 작성한 SVG / lucide 대응물을 사용합니다).

Rust 쪽의 `class`는 기본 클래스와 dense 수정자 **뒤**에 덧붙여집니다 — Vue는 폴스루 클래스를 스스로 병합합니다. 시트를 포크하지 않고 헤더 하나의 간격만 다르게 하는 탈출구입니다.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";
import { Users } from "lucide-vue-next";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      icon={Users}
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::AccountGroup, size: 16 } }),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**속성** — `PageHeader`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node rendered inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding BEFORE the icon inside the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## 접근성

- 제목이 실제 `h1`이므로 이 헤더를 마운트하는 모든 페이지는 최상위 제목을 정확히 하나 갖습니다 — 이것이 컴포넌트의 주요 접근성 기여이며, Vue에서 `title`이 필수인 이유입니다.
- `lead`와 `titleExtra`는 `h1` **안에** 있으므로, `lead`에 둔 뒤로 가기 버튼은 제목의 텍스트 콘텐츠 일부가 됩니다. 그 컨트롤에 `aria-label`을 주고(예제가 그러듯이) 보이는 텍스트는 제목 흐름에서 빼십시오.
- 아이콘 타일은 장식입니다: 글리프는 `aria-hidden` 없이 그대로 렌더링되므로, 이름 없는 `svg`를 렌더링하는 아이콘 컴포넌트는 아무것도 더하지 않고, 텍스트를 렌더링하는 컴포넌트는 제목 안에서 안내됩니다.
- `actions` 래퍼는 슬롯에 콘텐츠가 있을 때만 렌더링되므로, 빈 도구 행이 레이블 없는 영역이나 엉뚱한 Tab 정지점을 만드는 일은 없습니다.
- `subtitle`은 두 번째 제목이 아니라 `p`입니다 — 제목 아래에 `h2`가 필요한 페이지는 그것을 본문에 씁니다.

## 관련 컴포넌트

- [AdminTablePage](./admin-table-page.md) — 이 헤더와 개수 표시, 세 가지 본문 상태를 한 단위로 조합하는 명단 페이지입니다.
