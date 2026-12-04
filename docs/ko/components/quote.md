---
title: Quote 인용
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote 인용

`HkQuote`는 Markdown 인용문 스타일 정보 블록입니다: 인라인 시작 가장자리에 톤 색의 세로 강조 바, 그 옆에 인용 문단으로 놓인 메시지, 그리고 문단 아래의 선택적 동작 행입니다. 보여줄 것이 아니라 할 말이 있는 표면을 위한 기본 문법이며, 의도적으로 카드 프레임이 없습니다 — 아이콘도, 배경도, 라운드도, 그림자도 없습니다. 그 바가 곳 시각입니다.

- 메시지가 아닌 일반 문단은 그대로 써야 합니다. 인용은 타이포그래피 변형이 아니라 톤을 가진 진술입니다.
- 문단 속의 키캡은 [HkKbd](./kbd.md)이고 인라인 방향 표시는 [Arrow](./arrow.md) 형식의 글리프입니다 — 둘 다 인용이 아닙니다.
- 인용은 빈 상태 카드가 아닙니다: 입화도 채움도 없습니다. 메시지가 본문을 채워야 할 때는 `fit="fill"`을 전달하여 프레임을 늘리지 말고 블록이 호스트 안에서 중앙에 놓이게 하십시오.

## 임포트

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote`는 자체 상태를 가지지 않습니다: `title`은 선두 줄, `description`은 뒤따라오는 문단, 기본 슬롯은 더 많은 본문 콘텐츠를 덧하고 `action` 슬롯는 조용한 버튼 행입니다. 기본적으로 `role="note"`의 영역이고, 선언하지 않은 prop — `role`, `class`, `aria-*` — 은 루트 엘리먼트로 흐러들어갑니다.

## 제목과 설명

`title`은 인용된 진술 자체입니다 — 굵게, 기본 잉크, 문단마다 한 줄입니다. `description`는 그 의미나 다음에 갈 곳을 말하는, 조용하고 작은 뒤따라오는 설명입니다. 각각은 비어 있지 않을 때만 렌더링됩니다 따라서 한 줄 인용은 `title`만 있고 설명이 없으며, 두 텍스트 모두 빈 행을 남기지 않습니다.

기본 슬롯은 둘 다 아래의 같은 본문 열에 놓이며, 두 prop으로 표현할 수 없는 링크, 짧은 목록, 확대된 숫자에 대한 것입니다.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## 톤

`tone`은 바의 색만 고릅니다: `primary`(기본값), `neutral`, `danger`, `warning`, `success` 각각이 하나의 기본 색 토큰에 매핑되고, 텍스트는 모든 톤에서 표준 기본/보조 슬롯을 유지합니다. 따라서 톤은 메시지의 무게에 대한 주장이지, 재설계가 아닙니다.

오류 메시지에서 컴포넌트 자체의 기본 역할인 `note`는 능동적인 영역이지 알림이 아닙니다. `role`은 선언된 prop이 아니므로, 메시지가 나타날 때 읽힐 필요가 있는 호출 지점은 `role="alert"`를 속성으로 전달하며, Vue의 흐름 상속이 렌더링됩니다 기본값보다 우선합니다. TSX에서는 그 속성에 타입이 없어 `vue-tsc`가 `<HkQuote role="alert" …>`를 TS2322로 거부하므로, 알림이 필요한 Vue 호스트는 `h(HkQuote, { …, role: "alert" })`나 래퍼 템플릿으로 컴포넌트를 렌더링됩니다.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## 맞춤과 동작

`fit`은 바깥 박스가 무엇을 하는지를 결정하지, 블록이 어떻게 보이는지는 결정하지 않습니다: `fill`(기본값)은 박스가 호스트의 전체 너비와 높이를 가지고 그 안에서 인용 블록을 중앙 정렬하는 "빈 패널 본문" 경우이고, `page`는 블록을 자기 줄에 두고 넓은 화면에서 편안한 측정 길이로 제한하며 수평 중앙에 두는, 콘텐츠 열 속 독립 노트용입니다.

`action` 슬롯는 문단 아래에 줄바꿈되는 조용한 버튼 행을 렌더링하고, 본문의 형제이므로 본문 내부의 좁은 간격 대신 마크 자체의 간격을 유지합니다.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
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
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## 접근성

- 루트는 `role="note"` 영역이므로 인용은 본문 텍스트가 아니라 사축으로 도달할 수 있습니다. `note`는 라이브 영역이 아니므로 반드시 끄어야 하는 메시지는 호출 지점에서 `role="alert"`를 전달해야 합니다(Tones 참조 — 그 속성에는 TSX 타입이 없습니다).
- 강조 바는 장식이고 모든 톤이 표준 텍스트 잉크를 유지하므로 메시지를 전달하는 것이 색상 단하나인 경우는 없습니다 — 무게는 `title`에서 말하십시오.
- 바는 자기 방향(자기 작성 방향)(`border-inline-start`)을 따릅니다. 따라서 인용은 왼쪽에 고정되지 않고 주변 `dir`을 따릅니다.
- `fit`은 레이아웃만 바꿉니다: 포커스 가능한 엘리먼트가 추가되지 않고, `action` 슬롯이 없는 인용은 Tab 순서에 정지점이 없습니다.
- 동작 행은 호출자 자체의 마크업이므로 그 버튼들의 이름, 역할, 포커스 링은 버튼의 몸입니다. `HkQuote`는 그들의 간격만 잡습니다.

## 관련 컴포넌트

- [HkKbd](./kbd.md) — 인용된 메시지 속에서 이름 붙은 단축키를 위한 키캡 단자입니다.
- [Typography](./typography.md) — 인용이 그렇지 않았다면 담았을 문단을 설정하는 Rust 텍스트 단자입니다.
- [Comment](./comment.md) — 작성자와 타임스탬프를 가진 스레드 메시지용 댓글 블록입니다.
