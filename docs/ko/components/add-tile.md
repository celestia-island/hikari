---
title: AddTile 추가 타일
icon: square-dashed
component:
  layer: layer1
  group: buttons
  order: 50
  vue: HkAddTile
---

# AddTile 추가 타일

`HkAddTile`는 동작을 청하는 점선 타일입니다 — 목록이나 패널의 빈 상태, 목록 끝의 “하나 더 추가” 행, 파일을 놓는 드롭 존이 모두 여기에 해당합니다. 이 컴포넌트는 하나의 엘리먼트이며 세 가지 형태를 가집니다: 가운데 정렬 블록(기본값), 슬림한 `compact` 행, 그리고 파일 드래그까지 받아들이는 `droppable` 존입니다.

- 페이지의 주요 동작은 [Button](./button.md)이나 [HkFab](./fab.md)이며, 추가 타일은 이미 화면에 있는 내용을 늘리는 데 씁니다.
- 추가할 것이 여러 개인 메뉴에는 메뉴가 달린 버튼을 쓰고, 타일은 하나의 동작만 담습니다.

## 임포트

```tsx
import { HkAddTile } from "@celestia-island/hikari";
```

이 컴포넌트는 Vue 라이브러리에만 제공되며 Rust 미러는 없습니다.

## 빈 상태

기본 타일은 가운데 정렬 블록으로, 글리프가 캡션 위에 놓이고 타일 전체가 클릭 대상입니다. `disabled`는 타일을 완전히 끕니다.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" };

export default () => (
  <div style={row}>
    <HkAddTile>Add your first source</HkAddTile>
    <HkAddTile disabled>Unavailable in read-only mode</HkAddTile>
  </div>
);
```

## 목록 끝

`compact`는 타일을 목록의 마지막 항목처럼 읽히는 슬림한 좌측 정렬 행으로 바꿉니다. 목록 아래에 떠 있는 버튼처럼 보이지 않게 하려는 형태입니다.

```hikari tsx
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={list}>
    <div style={item}>Field: Title</div>
    <div style={item}>Field: Owner</div>
    <HkAddTile compact>Add another field</HkAddTile>
  </div>
);
```

## 상호작용

`click`은 타일 전체에서 발생합니다. 예제는 누를 때마다 행을 하나씩 추가합니다.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const item: CSSProperties = { padding: "8px 12px", border: "1px solid #e4e4e7", borderRadius: "6px" };
const list: CSSProperties = { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" };

export default () => {
  const fields = ref(["Title", "Owner"]);
  return (
    <div style={list}>
      {fields.value.map((field, index) => (
        <div key={index} style={item}>
          Field: {field}
        </div>
      ))}
      <HkAddTile
        compact
        onClick={() => {
          fields.value.push(`Field ${fields.value.length + 1}`);
        }}
      >
        Add another field
      </HkAddTile>
    </div>
  );
};
```

## 드롭 존

`droppable`은 파일 드래그를 받아들입니다: 파일이 타일 위에 있는 동안 타일에 드래그오버 효과가 입혀지고, 파일이 하나 이상 포함된 드롭은 `File[]`과 네이티브 이벤트와 함께 `drop-files`를 발생시킵니다. 파일이 아닌 것을 드롭하면 무시되므로 이벤트는 항상 파일을 하나 이상 담습니다. 파일의 의미는 호스트가 결정합니다. 핸들러 이름에 주의하세요: 이벤트가 `drop-files`로 선언되었으므로 TSX에서의 프로퍼티는 `onDrop-files`입니다.

```hikari tsx
import { ref } from "vue";
import { HkAddTile } from "@celestia-island/hikari";

export default () => {
  const names = ref<string[]>([]);
  return (
    <div>
      <HkAddTile
        droppable
        onDrop-files={(files) => {
          names.value = files.map((file) => file.name);
        }}
      >
        Drop files here, or click to browse
      </HkAddTile>
      <p>{names.value.length === 0 ? "No files yet." : `Dropped: ${names.value.join(", ")}`}</p>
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
| `disabled` | `Boolean` | `false` | — |
| `droppable` | `Boolean` | `false` | — |
| `compact` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |
| `drop-files` | `File[], DragEvent` |

<!-- api:end -->

## 접근성

- 타일은 실제 `<button type="button">`이므로 포커스를 받고 Enter와 Space에 반응하며, 캡션이 접근 가능한 이름이 됩니다.
- 비활성화된 타일은 클릭뿐 아니라 드래그도 거부합니다 — `dragover`를 취소하지 않으므로 브라우저가 드롭을 허용하지 않습니다.
- `icon`은 컴포넌트(lucide 스타일)를 받고, `icon` 슬롯은 기본 글리프를 렌더링 가능한 임의의 노드로 대체합니다.

## 관련 컴포넌트

- [Button](./button.md) — 목록에 묶이지 않은 동작입니다.
- [HkFab](./fab.md) — 페이지 전역의 “생성” 동작입니다.
