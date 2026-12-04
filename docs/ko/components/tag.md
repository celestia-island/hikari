---
title: Tag 태그
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag 태그

`HkTag`의 Vue 칩: 토큰, 필터, 선택을 위한 간결하고 톤으로 구분되는 레이블로, 선택 사항인 선행 글리프와 ×로 제거하는 선택 사항인 닫기 버튼이 있습니다. 닫기 버튼은 라이브러리의 표준 아이콘 버튼을 16px 단계로 쓴 것이므로, 칩과 나머지 크롬이 하나의 버튼 문법을 공유합니다. 사용자가 무엇인가에 붙은 개체를 보거나 해제할 수 있을 때 사용하십시오.

- Vue 전용입니다: 크레이트 루트에는 이 페이지의 미러가 없습니다. 같은 이름의 Rust 컴포넌트 `Tag`는 마크업이 다른 오래된 마이그레이션 표면이며 [Tag (legacy)](./tag-legacy.md)에 문서화되어 있고, 둘은 서로의 미러가 **아닙니다**.
- 해제할 수 없는 정적 상태는 [Badge](./badge.md)입니다.
- 여러 태그를 모아 배열 값으로 만드는 필드는 [HkTagInput](./tag-input.md)입니다. 이것은 이 칩 같은 칩들을 필드 안에서 조합합니다.

## 임포트

```tsx
import { HkTag } from "@celestia-island/hikari";
```

Vue 이름은 `HkTag`로도, 짧은 별칭 `HTag`로도 내보내집니다. 예제들은 `HkTag`를 씁니다. 엘리먼트는 `<span>`이므로, 태그가 동시에 버튼이나 링크가 되는 것은 prop이 아니라 호스트가 구성하는 조합입니다.

## 변형

여섯 가지 톤이 있습니다: `default`, `primary`, `success`, `warning`, `danger`, `info`. 각 톤은 테마 팔레트에서 칩의 틴트, 잉크, 테두리를 정합니다.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```

## 크기와 선행 글리프

`size`에는 `sm`과 `md`(기본값) 두 단계가 있습니다. `#icon` 슬롯은 텍스트 앞의 `span.hk-tag-icon` 안에 감소된 불투명도로 렌더링되며, 그 안에 넣은 글리프에 따라 크기가 정해집니다 — 칩 자체에는 icon prop이 없습니다.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```

## 닫기 가능

`closable`은 닫기 버튼을 덧붙이며, 이 버튼은 누르면 `close`를 발생시킬 뿐 스스로 다른 일은 하지 않습니다 — 칩은 페이지에서 스스로를 제거하지 않으므로, 호스트가 목록을 소유하고 항목을 빼야 합니다. `closeLabel`은 그 버튼의 `aria-label`이 됩니다. 설정하지 않으면 이 prop 이전의 마크업이 바이트 단위로 그대로 유지되는데, 그렇지 않으면 그 버튼이 이름이 없기 때문에 이것이 중요합니다.

아래 샘플은 제거가 보이도록 자체 목록을 유지합니다: ×를 누르면 태그가 빠지고, 샘플을 다시 로드하면 태그가 돌아옵니다.

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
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
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 접근성

- 칩은 role이 없는 `<span>`입니다: 포커스할 수 없고 Tab 순서에 아무것도 추가하지 않습니다. 도달 가능한 것은 닫기 버튼뿐이며, 그것은 아이콘 버튼이므로 나머지 크롬과 마찬가지로 포커스를 받습니다.
- 닫기 버튼에는 보이는 텍스트가 없으므로, 그 이름은 `closeLabel`에서 와야 합니다. 이것이 없으면 버튼은 이름 없는 버튼으로 안내되며, 스크린 리더 사용자는 “Remove release”와 “Remove widgets”를 구별할 수 없습니다.
- 닫기 버튼 외의 상호작용 콘텐츠를 태그 안에 넣지 마십시오: 상호작용하지 않는 칩 안의 중첩된 링크나 버튼은 듣는 이에게 엉뚱한 컨트롤로 읽힙니다.
- 텍스트가 레이블이며, 톤이 결코 메시지가 아니므로 의미는 단어로 유지하십시오.

## 관련 컴포넌트

- [Tag (legacy)](./tag-legacy.md) — 같은 이름의 Rust 마이그레이션 표면으로, 이 칩의 미러가 아닙니다.
- [Badge](./badge.md) — 닫기 버튼이 없는 정적 톤 레이블입니다.
- [HkTagInput](./tag-input.md) — 태그 목록을 배열 값으로 바꾸는 필드입니다.
- [HkCornerBadge](./corner-badge.md) — 다른 엘리먼트의 모서리에 고정된 표시입니다.
