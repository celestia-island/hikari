---
title: 모서리 텍스트
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText 모서리 텍스트

`HkCornerText`은 헤더나 푸터 밴의 한 모서리를 위한 하나의 텍스트 레인입니다: 모서리에 맞추어 정렬되는 항목의 인라인 흐름으로, 항목 사이에서 줄바꿈되고 항목 내부에서는 바꿀지 않으며 기본적으로 크롬의 한가한 잉크로 읽힙니다. 이 컴포넌트가 존재하는 이유는, 밴의 텍스트 레인이 앱마다의 flex 래퍼로 흐러져 가 준수 문구 전체를 하나의 `nowrap` 행에 밀어넣거나, 고정 높이 밴 밖으로 두 번째 행을 잘라내던 문제 때문입니다.

- 크롬이 좁은 창에서도 살아남아야 하는 텍스트를 지닐 때마다 쓰십시오: 등록번호, 버전 문자열, 시스템 이름, 같은 레인을 타는 상태 칩.
- 하나의 인스턴스는 **한 모서리를 위한 하나의 레인**입니다. 두 인스턴스를 세로로 쌓으면 한 모서리에 두 행(위에 신원, 아래 등록)이 생기고, 각 행은 모서리의 정렬을 유지합니다.
- 레인은 콘텐츠 전용입니다: 자체 배경도, 테두리도, 패딩도 그리지 않으므로 배지도([Badge](./badge.md) 참조) 상태 필도 아닙니다.

이 컴포넌트는 **Vue 전용**입니다 — Rust 크레이트에는 `CornerText` 미러가 없습니다.

## 임포트

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

모든 prop은 선택 사항입니다: `align`은 `"start"`, `items`는 `[]`, `as`는 `"div"`, `muted`는 `true`이고 `ariaLabel`은 설정되지 않습니다. 같은 레인을 두 가지 방법으로 만들 수 있습니다 — 구조화된 `items` 목록, 또는 임의의 인라인 자식을 가진 기본 슬롯 — 그리고 둘이 결합되며 `items`가 먼저 옵니다.

## 정렬과 줄바꿈

`align`은 `"start" | "center" | "end"`이고 헤더/푸터의 여섯 모서리 모두를 다룹니다(양쪽 밴의 왼쪽, 중앙, 오른쪽). 해당 항목이 두 번째 행으로 넘쳐도 오른쪽 모서리의 레인이 오른쪽 가장자리에 붙을 도록 **flex 정렬과** 줄바꿀된 행의 텍스트 정렬을 동시에 지배합니다 — 이 컴포넌트가 고치기 위해 쓰여진 바로 그 증상입니다.

각 항목은 `white-space: nowrap` 원자입니다. 레인은 원자 **사이에서** 줄바꿀되고 원자 내부에서는 절대 바꿀지 않으므로 등록번호가 중간에서 끊어지는 일은 없습니다. 항목 수와 사용 가능한 너비가 레인이 몇 행을 차지하는지 결정합니다. 행 간격과 열 간격은 따로 이리며(`2px`와 `var(--space-8, 0.5rem)`), 레인은 `max-width: 100%`와 `min-width: 0`을 가지므로 밴을 더 넓게 밀어내지 않고 자기 모서리에 맞습니다.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

세 인스턴스는 의도적으로 좁은 `280px` 밴을 공유합니다: 컴포넌트의 요점이 바로 것으로, 첫 레인은 두 세 행으로 흐르면서도 각 행이 왼쪽 가장자리에서 시작하고 `end` 레인의 행은 오른쪽에 붙습니다.

## 항목, 링크, 빈 경우

항목은 `{ key, text, href? }`입니다. `href`가 있으면 `a.hk-corner-text-entry[data-link="true"]`로 렌더링되고 `rel="noopener noreferrer"`와 함께 새 탭에서 열립니다 — 라이브러리 다른 곳의 규정 등록이 따르는 같은 계약입니다. `href`가 없으면 평범한 `span`입니다.

`key`는 리스트 키이며 렌더링되지 않습니다. 두 항목은 키만 다르면 `text`를 공유해도 됩니다.

레인은 **그릴 것이 없으면 아무것도 칠하지 않습니다**. 검사는 슬롯의 존재가 아니라 렌더링된 노드를 대상으로 합니다: 항목가 없는 `items` 목록과 `[]`, `null`, `false`, `""` 또는 공백만 있는 문자열을 반환하는 슬롯은 엘리먼트를 전혀 만들지 않으므로 모서리에 flex 마진을 가진 보이지 않는 박스가 남지 않습니다. 숫자는 항상 콘텐츠로 셨되고(`0`도 실제 값), 어떤 엘리먼트나 컴포넌트도 보이는 것을 렌더링되지 않더라도 콘텐츠로 셨됩니다.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

가운데 셀은 의도적으로 비어 있습니다: 레인에 슬롯이 주어졌지만 슬롯이 아무것도 칠하지 않았으므로 박스가 없습니다. 맨 아래 셀은 같은 검사의 반대 쪽을 보여 줍니다.

## 잉크, 랜드마크, `nav` 태그

기본적으로 레인은 톤다운 상태입니다 — `data-muted="true"`와 `opacity: 0.6` — 따라서 크롬 텍스트가 페이지 텍스트보다 조용하게 유지됩니다. `muted={false}`는 속성을 제거하고 강조가 필요한 모서리에 전체 잉크를 되살립니다.

`as="nav"`는 레인을 `<div>` 대신 `<nav>`로 렌더링하는데, 이는 준수 링크 그룹을 위한 형태입니다. 접근 가능한 이름은 `ariaLabel`에서 오지만 **`as`가 `"nav"`일 때만** 입니다: `div`에서는 prop이 무시되고, 그것 없는 `nav`에서는 랜드마크에 이름이 없습니다. `as`는 `"div"`와 `"nav"` 외에는 아무것도 받지 않습니다.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## 접근성

- 레인의 항목은 인라인 텍스트와 앵커입니다. `nowrap` 원자 규칙 때문에 항목은 끊김 없는 하나의 문자열로 알려지며, 이는 등록번호가 원하는 바로 그 동작입니다.
- `ariaLabel`은 `as="nav"`일 때만 DOM에 도달합니다. `div` 레인은 이름도 역할도 없습니다 — 장식적인 크롬 텍스트에는 그것이 맞지만, 링크 레인은 레이블을 가진 `nav`여야 건너뛰거나 이동할 수 있다는 이유도 바로 그것입니다.
- 링크 항목은 평범한 앵커입니다: 순서대로 키보드로 도달하고, 시트가 `underline`로 `focus-visible` 스타일을 입히며, 알리지 않고 새 탭을 열립니다. 중요하다면 항목 텍스트에 "새 탭" 힌트를 넣으십시오.
- `muted`는 색상이 아니라 레인의 `opacity: 0.6`이라서, 밝은 배경에서는 실효 대비가 절반으로 줄어듭니다. 방문자가 반드시 읽어야 하는 것에 톤다운 기본값을 쓰기 전에 확인하십시오.
- 빈 레인 검사 때문에 그릴 것이 없으면 레인은 접근성 트리에서 완전히 사라지므로 모서리에 이름 없는 익명 박스가 읽는 순서에 남지 않습니다.
- 쌓인 레인은 읽는 순서상 별도 엘리먼트입니다(신원 먼저, 그 다음 등록). 순서는 DOM 순서이며 둘을 묶는 그룹 역할은 없습니다.

## 관련 컴포넌트

- [Badge](./badge.md) — 모서리 텍스트에 박스가 필요할 때 쓰는 개수나 상태 마크입니다.
- [CopyBadge](./copy-badge.md) — 단지 읽는 것이 아니라 사용자가 복사할 것으로 기대되는 값입니다.
- [AuthScreen](./auth-screen.md) — 푸터가 자체 준수 문구를 두는 페이지 셸입니다.
