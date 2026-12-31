---
title: JSON 트리
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree JSON 트리

`HkJsonTree`는 상호작용형 **JSON 뷰어**입니다. 원시 JSON 문자열(`text`) 또는 이미 파싱된 객체(`value`)를 주면 페이로드의 펼칠 수 있는 트리를 렌더링합니다. 키마다 행 하나, 값은 유형(`null` / `boolean` / `number` / `string`)별로 색조를 입고 옆에 유형 힌트가 붙으며, 컨테이너는 닫혀 있을 때 한 줄로 잘린 요약으로, 열려 있을 때 `{n}` / `Array(n)` 배지로 접힙니다. 컨테이너가 아닌 입력은 **아무것도** 렌더링하지 않으므로, 가드 없이 어떤 도구 출력이든 넣을 수 있습니다.

- 임의의 레이블, 아이콘, 상태를 가진 일반 중첩 행 뷰(JSON 페이로드가 아닌 것)는 [Tree](./tree.md)입니다. 둘은 토글 셰브론 / 들여 쓴 자식 문법을 공유할 뿐 그 밖에는 공유하지 않습니다.
- JSON 트리는 기본적으로 **읽기 전용**이며 의도적으로 *텍스트 선택을 막습니다*("복사, 선택, 모션" 참고). 페이로드는 대신 그 복사 어포던스로 꺼냅니다.
- Vue의 `editable` 모드(메뉴 기반 키/값 편집)는 Vue 전용이며, 미러에는 편집 경로가 없습니다. "미러에 없는 것"을 참고하십시오.

## 임포트

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

Rust 형태는 평범한 함수 `JsonTree(JsonTreeProps { … })`입니다. 프렐류드에 있는 것은 `JsonTreeProps`뿐이고, `JsonValue`와 `JsonNode`(그리고 `json_*` 파서 도우미)는 크레이트 루트에서 옵니다. Vue 배럴은 컴포넌트를 **두 표기 모두** — `HkJsonTree`와 별칭 `HJsonTree` — 로, 그리고 `buildJsonTree`와 `HJsonNode` 타입을 내보냅니다. 어느 이름이든 컴파일됩니다.

## 페이로드 넣기

Vue는 `value`를 먼저 읽고 `text`로 대체합니다. `text` 경로는 `JSON.parse`를 실행하고 객체와 배열만 유지하므로, 맨 스칼라나 구문 오류는 아무것도 렌더링하지 않습니다. `maxDepth`(기본값 8)는 트리가 **구축되는** 깊이를 제한합니다. 더 깊은 컨테이너는 여전히 렌더링되지만 그 아래에 자식이 없습니다.

미러는 `text`(내부에서 파싱, 컨테이너만) 또는 이를 이기는 미리 파싱된 `value`를 받고, 크레이트가 `serde_json`에 의존하지 않으므로 자체 RFC 8259 리더를 구현합니다. 그 리더는 `JSON.parse`가 거부하는 비엄격 표기(`1.`, `+1`)를 받아들이고, 중복 객체 키를 소스 순서로 유지하며(`JSON.parse`는 마지막 값을 유지하고 정수형 키를 앞으로 재정렬합니다), `1e999` 같은 오버플로에서는 오류를 내고(`JSON.parse`는 `Infinity`를 냅니다), 중첩을 128단계로 제한합니다.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## 접기: 열린 집합과 미러의 제어 쌍둥이

Vue는 확장 집합을 **루트와 그 직접 컨테이너**로 씨앗을 심고, 트리가 다시 만들어질 때마다(새 노드 id) 초기화합니다. 이후의 접기는 모두 내부 상태이며 컴포넌트는 그것에 대해 아무것도 발생시키지 않습니다. 그 유일한 발생은 `update:value`이고, 이는 편집 경로만 씁니다.

미러는 그 집합을 `expanded` prop으로 받습니다. `None`은 Vue의 초기 집합(`json_initial_expanded`)을 그대로 재현하고, 토글은 노드 id와 함께 `on_toggle`로 보고됩니다. id는 Vue가 번호를 매기는 것과 똑같이 재귀 뒤(후위 순회)에 번호가 매겨지므로, 특정 노드를 미리 접으려는 호스트는 인덱스를 짐작하지 말고 `JsonNode.children`을 순회해야 합니다. **긴 문자열**(72자 초과, `JSON_STR_PREVIEW_LEN`)은 접기 관점에서 컨테이너로 다룹니다. 닫히면 앞 72자와 `string (n)` 힌트를, 열리면 줄마다 행 하나를 보여 줍니다.

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

위의 두 스냅숏은 정지 프레임입니다. Rust 형태는 넘겨받은 접기 상태를 그리고 아무것도 실행하지 않습니다.

## 복사, 선택 그리고 모션

**잎** 행을 누르면 Vue에서는 페이로드를 복사하고, 미러에서는 원시 JSON과 함께 `on_copy`를 발생시킵니다(wasm 대상에는 클립보드가 없습니다). **부모** 행을 누르면 대신 토글되며 결코 복사하지 않습니다. 루트의 누름 핸들러는 모든 `.s-jt-row[data-parent]`를 건너뜁니다. `selectable`은 호스트를 행 텍스트 선택에 옵트인시킵니다. 없으면 시트가 선택을 막아, 토글이나 복사를 의도한 클릭이 반쯤 선택된 페이로드를 남기지 않게 하고, 옵트인한 트리 안에서 시작된 선택 드래그는 핸들러를 발생시키는 대신 보존됩니다.

미러는 접힘 상태는 유지하지만 모션은 유지하지 않습니다. 셰브론은 정적 미러에서 네이티브 `open` 속성으로 회전하고(Vue의 div 그룹은 `data-open`에서 회전), **높이 접기는 Vue 전용**입니다(JS로 측정한 전환이며, tairitsu 렌더러에는 전환 기계 장치가 없습니다). Vue는 또한 모든 노드를 두 상태 모두에서 `.s-jt-group`으로 감싸 접기 전환에 안정적인 자리를 주고, Vue의 접기는 동작 줄이기와 전역 애니메이션 스위치도 애니메이션 대신 즉시 바뀜으로 존중합니다. 네이티브 `<details>` 접기는 셰브론을 움직이고 자식 표시만 바꿉니다. summary의 배지나 잘린 미리보기는 처음 렌더링된 그대로 남습니다(미러에 이를 다시 쓰는 코드가 없습니다).

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## 미러에 없는 것

- **`editable` 없음.** Vue의 메뉴 기반 편집(API 표의 `Editable`)은 행마다 컨텍스트 메뉴를 열고, 인라인 편집기로 뒤집고, 모든 커밋을 `update:value`로 돌려줍니다. 미러에는 prop도 `update:value` 발생도 없습니다. 밖으로 나가는 신호는 `on_toggle`과 `on_copy`뿐입니다.
- **전환 없음.** Rust 쪽에서는 시간에 따라 접히는 것이 없고, 최종 상태가 렌더링됩니다.
- **`value`의 복사 페이로드가 다릅니다.** Vue는 `value`를 두 칸 들여쓰기로 문자열화하고(`JSON.stringify(value, null, 2)`), 미러는 `json_serialize`로 **조밀하게** 직렬화합니다.
- **렌더 호스트가 다릅니다.** 루트는 호스트들이 그것을 겨냥하고 있어서 레거시 `s-tool-json-tree` 클래스를 유지하며, 자체 오버레이 스크롤러와 함께 최대 높이 320px로 제한됩니다. 미러는 같은 시트를 컴파일하므로 그 상한과 스크롤바가 일치합니다.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:value` | — |

### Rust

**속성** — `JsonTree`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 루트는 `role="tree"`이고 `ariaLabel` / `aria_label`에서 `aria-label`을 받습니다. 어느 형태에서든 빈 문자열은 속성을 쓰지 않으므로, 페이지에 둘 이상 있을 때는 항상 트리에 이름을 붙이십시오.
- **접을 수 있는 그룹은 네이티브 `<details>/<summary>`입니다.** 그 행은 `summary.s-jt-row`이고(잎 행은 여전히 `div.s-jt-row`), `role="treeitem"`과 `aria-level`은 여전히 없으므로 알려지는 구조는 "평문을 담은 트리"입니다. 스크린 리더는 키/값 텍스트를 얻고, 위치와 접힘 상태는 그룹이 갖습니다. 열림 상태는 의미론에 있습니다: `details`의 `open` 속성과 회전한 셰브론이며, Vue 형태는 열린 그룹을 `data-open`으로 표시합니다. 네이티브 접기는 summary 텍스트를 다시 쓰지 않습니다. 표시되는 배지나 미리보기는 렌더 시점의 상태입니다.
- **접을 수 있는 그룹은 키보드를 기본으로 지원합니다.** 컨테이너와 긴 문자열 그룹은 `summary.s-jt-row`이며, 브라우저가 Tab 포커스와 Enter/Space 접기·펼치기를 네이티브로 제공합니다. 잎 행의 복사는 여전히 포인터 전용이고, 트리 자체에는 `tabindex`도 로빙 커서도 없으므로 행별 커서 접근이 필요한 호스트는 자체 컨트롤로 `expanded`를 구동하십시오.
- 복사 어포던스는 버튼도, 레이블도, 알림도 없는 잎 행 누름이라서 스크린 리더 사용자가 닿을 수 없습니다. 복사가 중요하다면 트리 옆에 실제 버튼을 두고 같은 코드 경로를 호출하십시오(미러의 `on_copy`가 이를 위한 이음새입니다).
- 긴 문자열과 컨테이너는 **의도적으로 잘립니다**(`.s-jt-clamp` / `.s-jt-preview`). 접힌 텍스트는 전체 값이 아니므로, 보이는 것을 페이로드로 다루지 마십시오.
- 선택은 기본으로 막히며, 이는 조각을 복사하려는 독자에게서 값을 빼앗는 일이기도 합니다. `selectable`은 의도된 옵트인이고, 보조 기술이 알리는 것은 바꾸지 않습니다.
- 색이 값 유형의 유일한 신호이므로(`.s-jv-null` / `bool` / `num` / `str`), 유형은 값 옆에 평문으로도 기록됩니다(`s-jt-type`). 스타일시트 없이도 살아남는 부분입니다.

## 관련 컴포넌트

- [Tree](./tree.md) — 레이블, 아이콘, 상태를 가진 일반 중첩 행 뷰입니다.
- [TreeNode](./tree-node.md) — 레거시 노드로, 양쪽 반쪽에 미러되며(`HkTreeNode` / `TreeNode`) 자체 화살표 / 콘텐츠 / 레이블 마크업을 가진 단일 잎입니다.
- `HkToolBlock` — JSON 결과를 위해 이 뷰어를 소비하는 채팅 도구 출력 패널입니다.
- [Collapse](./collapse.md) — Rust JSON 트리에 없는 높이 전환을 호스트가 원할 때의 레거시 애니메이션 접기입니다.
