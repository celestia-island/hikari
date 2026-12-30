---
title: 섹션 헤더
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader 섹션 헤더

`HkSectionHeader`는 섹션의 표준 헤더입니다: 작은 세미볼드 제목, 그 아래의 선택적인 한 줄 설명, 후행 동작 클러스터, 그리고 선택적으로 선행 아이콘과 제목 옆의 개수입니다. 이것이 존재하는 이유는 같은 구성이 사용자들 사이에서 크기와 간격이 조금씩 다른 형태로 수십 번 손으로 만들어졌기 때문입니다. 하나의 컴포넌트가 그 무리를 대체하며, 그래서 Vue 형태 하나만 제공하고 Rust 미러는 두지 않습니다.

- 본문까지 소유하는 헤더, 곧 자체 테두리와 푸터를 가진 패딩된 패널은 [HkSectionCard](./section-card.md)입니다. 이 컴포넌트는 캡션 행 그 자체이며, 호스트가 이미 외곽을 그리는 패널을 위한 것입니다.
- 자체 제목, 설명, 본문을 가진 콘텐츠 블록 전체는 Rust 쪽의 `Section`입니다.
- 제목 레벨은 `level`입니다. 캡션이 문서 개요에 전혀 들어가지 않아야 할 때는 `level="div"`를 넘기십시오.

## 임포트

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

Rust 대응물은 없습니다. `packages/components/src`에는 `SectionHeader`가 없으므로, Rust 호스트는 자체 `h3`와 flex 행으로 같은 행을 조립합니다.

## 변형

세 가지 변형이 있습니다. `default`(지배적인 관용구), `micro`(밀집한 패널을 위한 아주 작은 대문자 아이브로우), `mono`(원장과 상세 레일이 쓰는 모노 캡션 관용구)입니다. 각 변형은 루트에 붙는 클래스인 `hk-section-header-{variant}`이며 제목 줄만 다시 스타일링합니다. 행과 설명, 동작은 세 변형 모두에서 위치를 그대로 유지합니다.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```

## 설명, 개수, 동작

`description`은 제목 줄 아래의 별도 문단으로 렌더링되고, `description` 슬롯은 문자열 대신 노드로 같은 일을 합니다. 둘 다 주어지면 prop이 이깁니다. `count`는 제목 옆에 렌더링되는 후행 숫자("12 total" 관용구)로, `mono` 변형에서는 모노 서체를 취합니다. `actions` 슬롯은 제목 행의 끝으로 밀려가며 작은 버튼이나 토글을 두는 자리입니다. 슬롯이 사용될 때만 렌더링됩니다. `dense`는 컴팩트한 패널을 위해 제목 줄과 설명 사이의 간격을 좁힙니다.

`icon` prop은 컴포넌트를 받아 15px의 흐린 span에 렌더링되므로, 호스트가 별도의 행을 그리지 않고도 헤더에 작은 선행 표식을 둘 수 있습니다. 이 prop은 아이콘 이름이 아니라 컴포넌트입니다. 예제는 작은 렌더 함수를 넘기고, lucide 내보내기도 같은 방식으로 동작합니다.

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```

## 제목 레벨

`level`은 제목을 그리는 엘리먼트를 고릅니다. `h2`, `h3`(기본값), `div`입니다. 앞의 두 개는 캡션을 문서 개요에 유지하므로 페이지 자체의 제목 아래에 맞는 레벨을 고르십시오. `div`는 시각적 스타일을 유지하면서 캡션을 개요에서 빼며, 주변 영역이 이미 접근 가능한 이름을 지닐 때 옳은 선택입니다.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```

## 상호작용

헤더는 상태를 가지지 않으며, 자체 이벤트는 로컬 추가 동사 하나뿐입니다. `add`는 표준 플러스 버튼이 눌리면 `add`를 발생시킵니다. `actions` 슬롯의 동작은 여전히 호스트 자신의 컨트롤이며 호스트가 배선합니다. 아래 스테이지는 그 자리에 평범한 `HkButton`을 두고 호출 지점에서 누른 횟수를 세는데, 이것이 이 슬롯의 상호작용 계약 전부입니다.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
    </div>
  );
};
```

## 로컬 추가 동사

`add`는 표준화된 로컬 추가 동사를 렌더링합니다. actions 클러스터 앞머리의 24px ghost 플러스 아이콘 버튼이며, 눌리면 `add`를 발생시킵니다. 아이콘 전용 버튼은 자신이 무엇에 작용하는지 알려야 하므로, 접근 가능한 이름의 기본값은 섹션 `title`입니다(`addLabel`로 재정의 가능). `addDisabled`가 비활성을 담당합니다. 사용자 지정 `actions`은 그 뒤에 렌더링됩니다. 이것이 편집기 · 대화상자 · 마법사 · 카드 안 목록의 "하나 더 추가" 문법입니다. 목록 아래의 라벨 달린 추가 버튼은 은퇴한 형태입니다. 페이지 수준 생성은 여전히 페이지 액션 바의 소관이며 여기에 오지 않습니다.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**이벤트** — `add`: 표준 추가 동사가 눌렸습니다(`add`가 설정된 경우에만 렌더링).

## 접근성

- 제목은 기본적으로 실제 `h2` / `h3`이므로 스크린 리더 사용자가 건너뛰며 이동하는 대상입니다. 레벨을 페이지 자체의 개요와 일관되게 유지하고, `level="div"`는 그 영역이 이미 다른 무엇으로 이름 붙여졌을 때만 쓰십시오.
- `count`는 제목 엘리먼트 안의 `span`이라서 개수가 제목 이름의 일부로 읽힙니다("Members 12 total"). 제목을 덮어 버리지 않을 만큼 짧게 유지하십시오.
- `description`은 제목의 일부가 아니라 제목 옆의 `<p>`이므로, 긴 도움말 텍스트가 제목 이름을 길게 만들지 않습니다. `description` 슬롯도 같은 방식으로 동작합니다.
- 선행 아이콘은 텍스트도 역할도 없는 장식적 마크업이므로 결코 섹션이 무엇인지 알려 주는 유일한 단서가 될 수 없습니다. 의미는 제목이 전달합니다.
- 추가 동사는 아이콘 전용 버튼이며 접근 가능한 이름의 기본값이 섹션 제목이라, 자신이 작용하는 섹션을 발표합니다. 동사의 이름이 제목과 달라야 한다면 `addLabel`로 재정의하십시오.

## 관련 컴포넌트

- [SectionCard](./section-card.md) — 같은 캡션 구성을, 헤더와 푸터 외곽을 가진 패딩된 본문을 감싸도록 한 것입니다.
- [Card](./card.md) — 평범한 표면입니다. 캡션이 카드 자체 헤더에 속할 때는 `title`을 주십시오.
- `Section` — 제목이 붙은 블록 전체를 위한 Rust 대응물이며, `title`과 `description` prop을 가집니다.
