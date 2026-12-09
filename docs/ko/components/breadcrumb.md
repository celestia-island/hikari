---
title: 브레드크럼
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb 브레드크럼

`HkBreadcrumb`는 페이지 상단의 이동 경로입니다: 레이블 목록으로, 마지막을 제외한 모든 항목이 계층 위로 올라가는 링크이고 마지막 항목이 독자가 있는 페이지의 이름을 댑니다. 순서 있는 목록을 감싼 `<nav>`를 렌더링하므로 경로는 랜드마크이고, 깊이는 레이아웃에만이 아니라 마크업에도 담깁니다.

- 경로는 계층에서의 위치를 설명합니다 — 워크스페이스, 그다음 그룹, 그다음 레코드입니다. 열린 오버레이의 스택에는 창 체인을 나열하는 스트립인 [ModalBreadcrumb](./modal-breadcrumb.md)을 쓰십시오. 이 컴포넌트가 아닙니다.
- 이미 여러 동등한 패널이 있는 페이지 안에서 그것들 사이를 전환하는 것은 경로가 아니라 탭 스트립입니다: 브레드크럼 항목은 조상을 가리키고, 탭은 형제를 가리킵니다.
- 이 페이지는 Vue 전용입니다. Rust 크레이트는 `HkBreadcrumb`의 미러를 제공하지 않으며, 자체 `Breadcrumb`는 Rust 크레이트 고유 컴포넌트(미러 이전의 원본)로 [Breadcrumb (Rust)](./breadcrumb-rust.md)에 문서화되어 있고 이 컴포넌트의 번역이 아닙니다.

## 임포트

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## 항목

`items`는 필수입니다: `{ label, to? }`의 배열입니다. `to`가 없는 항목은 `<a>` 대신 `<span>`으로 렌더링되므로, 경로는 자기 페이지가 없는 중간 단계를 링크인 척하지 않고 이름 댈 수 있습니다 — 그리고 스타일시트는 실제로 링크인 브레드크럼(`&[href]`)에만 포인터 커서, 호버 채움, 눌림 피드백을 주므로 죽은 span이 끊긴 링크처럼 읽히는 일이 없습니다.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## 크기

`size`는 세 단계 — `sm`, `md`(기본값), `lg` — 중 하나를 고르며, 셋이 함께 글꼴 크기, 브레드크럼 사이 간격, 브레드크럼의 패딩, 화살표의 크기를 정합니다. 크기는 규모만 바꿉니다. 구조와 항목 순서는 셋 모두 동일하며, 별도의 `md` 규칙은 없습니다. `md`가 *바로* 기본 리듬이기 때문입니다.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## 현재 브레드크럼과 구분자

마지막 항목이 현재 항목입니다: 스타일시트가 그것을 기본 텍스트 색으로 끌어올리고 중간 굵기와 부드러운 광채를 주며, `to`를 지녀도 상호작용 불가로 만듭니다(포인터 이벤트 없음). 따라서 경로는 마지막 항목을 다른 항목들과 똑같이 적을 수 있고, 그것은 링크가 아니라 페이지로 읽힙니다.

`separator`는 문자열 prop으로 선언되지만 컴포넌트는 그것을 결코 읽지 않습니다: 브레드크럼 사이의 화살표는 고정된 lucide 마크업으로, 항목 쌍마다 그려지고 `[dir="rtl"]` 아래에서는 좌우 반전됩니다. 문자열을 넘겨도 아무것도 바뀌지 않으므로, 다른 구분자는 이 컴포넌트를 통해서는 그냥 제공되지 않습니다 — 구분자가 달라야 한다면 경로를 감싸거나 직접 목록을 렌더링하십시오.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

위의 두 경로는 같은 화살표를 렌더링합니다: `separator` 값은 사용되지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## 접근성

- 루트는 `<nav>`로, 랜드마크이며 라이브러리의 번역 표(`hikari::breadcrumb.label`, 영어 "Breadcrumb")에서 이름을 받습니다. 이름은 인스턴스별로 설정할 수 없으므로, 경로가 여러 개인 문서는 같은 이름의 랜드마크를 여러 개 갖게 됩니다.
- 항목들은 순서 있는 목록이므로 깊이가 화살표로 암시되는 것이 아니라 보조 기술에 제공됩니다.
- 현재 브레드크럼은 링크가 아니라 `<span>`이며 `aria-current`를 지니지 않습니다. 평범한 레이블로 읽히므로, 이 브레드크럼이 독자가 있는 페이지의 이름을 댄다는 것을 스크린 리더 사용자에게 알려 주는 것이 없습니다. 이 구분이 중요할 때는 주변 헤딩에서도 페이지를 이름 대십시오.
- 포커스 가능한 것은 브레드크럼 링크뿐이고, 스타일시트는 `:focus-visible`에 라이브러리의 이중 포커스 링을 그립니다. 화살표는 장식 글리프이며 포커스 정지를 추가하지 않습니다.
- 목록은 줄바꿈되므로(`flex-wrap`), 긴 경로도 좁은 칼럼에서 넘치지 않고 읽을 수 있습니다. 줄바꿈된 경로는 위에서 아래로 같은 순서로 읽힙니다.

## 관련 컴포넌트

- [NavItem](./nav-item.md) — 단일 목적지 행으로, 경로가 보통 그 위에 놓이는 세로 내비게이션입니다.
- [NavSidebar](./nav-sidebar.md) — 그런 행들로 만든 내비게이션 밴드 전체입니다.
- [ModalBreadcrumb](./modal-breadcrumb.md) — 열린 창의 스택을 나열하는 가운데 정렬 스트립입니다.
- [Sidebar](./sidebar.md) — 경로가 하나의 경로가 아니라 깊이를 보여 줘야 할 때, 긴 계층을 위한 스크롤 가능 패널입니다.
