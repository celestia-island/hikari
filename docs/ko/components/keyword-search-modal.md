---
title: KeywordSearchModal 키워드 검색 모달
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal 키워드 검색 모달

`HkKeywordSearchModal`은 모달 찾기 창입니다. 검색 필드 하나와 결과 리스트를 담은 40rem 창으로, 항목을 고르면 레코드를 돌려주고 창을 닫습니다. 자체 퍼지 엔진 — 양쪽에서 같은 점수 계산 — 을 지니고, 선택 사항인 두 번째 갈래로 의미 검색 엔진이 돌려준 결과를 렌더링합니다.

- 명령 팔레트나 "점프" 찾기가 자리를 필요로 할 때 사용하십시오. 결과 리스트가 핵심이고, 열려 있는 동안 페이지는 비켜나 있습니다.
- 검색이 인라인이고 페이지가 바뀌지 않을 때는 [SearchInput](./search-input.md)을, 헤더 버튼으로 찾기를 열어야 할 때는 [SearchTrigger](./search-trigger.md)를 사용하십시오.
- Rust 형태는 같은 표면의 제어 미러입니다. 쿼리, 디바운스 경계, 의미 엔진은 모두 호스트에 있습니다. 이 릴리스의 컴포넌트는 인스턴스별 상태를 지니지 않기 때문입니다.

## 임포트

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `KeywordSearchModal(KeywordSearchModalProps { … })`입니다. `rsx!` 안에서는 모두 생략할 수 있고, `open: false`(기본값)는 아무것도 렌더링하지 않습니다.

## 퍼지 엔진: 부분 문자열 먼저, 부분 수열 그다음

빈 쿼리는 모든 레코드를 점수 0으로 호스트 순서대로 일치시킵니다. 레코드가 전혀 없는 경우가 아니면 열 때 리스트가 비어 있는 일은 없습니다. 용어가 있는 쿼리는 공백으로 나누고 소문자로 바꾼 뒤, **모든 용어가 일치해야** 합니다(AND). 레코드의 점수는 각 용어의 최고 가중 필드 일치 점수의 합입니다.

하나의 용어와 하나의 필드는 두 갈래로 점수가 매겨집니다. 부분 문자열 적중은 곧바로 이깁니다. `1000 + query.length * 10`에, 적중이 인덱스 0에서 시작하거나 경계 문자(`whitespace _ - / . :`) 뒤에 오면 `50`을 더합니다. 그렇지 않으면 부분 수열 순회가 연속 구간에 점수를 매깁니다. 일치한 문자마다 `10 + run * 4`, 이번에는 더 넓은 부류 `whitespace _ - / . : , ( )`의 경계 문자 뒤에 오면 `+15`입니다. 필드는 최고 일치에 `weight`(기본값 1)를 곱한 값을 취하고, 동점이면 첫 필드가 이깁니다. 적중은 점수 내림차순으로 정렬되고, 두 엔진의 정렬은 안정적이므로 같은 점수는 레코드 순서를 유지합니다.

그래서 `set`에 대해 `my-set`이 `offset`보다 높습니다(1080 대 1030). 경계 보너스가 길이 항보다 크기 때문입니다. 튜닝 없이도 리스트가 알맞게 느껴지는 이유도 이것입니다. 접두사나 단어 시작은 항상 단어 중간의 적중을 이깁니다.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

TSX 카드는 빈 쿼리로 시작해 모든 레코드를 호스트 순서로 나열합니다. 타이핑해 필터링하고, 필드의 지우기 ✕를 눌러 전체 목록으로 돌아가십시오. Rust 카드는 엔진을 실행할 수 없으므로 상태의 두 절반을 모두 선언합니다. `query`는 필드 자체의 텍스트이고, `debounced_query`는 리스트가 실제로 검색하는 텍스트로, 여기서는 `work`입니다. 이것은 단어 시작에서 부분 문자열로 `Temporary workspace`에 일치하고, `work`가 `network`의 부분 문자열이기도 하므로 `Network panel`에도 일치합니다. 두 행이 모두 남는 것은 버그가 아니라 설계대로 동작하는 엔진입니다.

## `#result` 행과 선택이 돌려주는 것

퍼지 갈래는 적중마다 실제 `<button class="hk-kw-search-result">` 하나를 렌더링합니다. 그 내용은 레코드와 함께 호출되는 `#result` 스코프 슬롯이며, 컴포넌트는 결코 항목 배치를 짐작하지 않습니다. 슬롯을 넘기지 않는 호스트는 빈(시트 패딩이 붙은) 버튼을 얻고, 그것은 동작하지만 조용한 리스트입니다. 항상 행을 넘기십시오.

Vue의 `records`는 타입이 없는 배열에 `fieldsOf` / `keyOf` 함수를 더한 것입니다. Rust 형태는 셋을 `KeywordSearchRecord { key, fields }`로 합칩니다. 호스트가 키와 가중 필드를 한 번 미리 계산하고, 렌더 순회가 이를 직접 읽습니다. 선택은 양쪽 모두 전체 레코드를 돌려주고(Vue는 레코드 자체, Rust는 `KeywordSearchPick::Record`), **그리고 나서 닫기를 요청**합니다. 컴포넌트가 그 순서로 `select`와 `update:modelValue(false)`를 발생시키므로, select 핸들러에서 찾기를 다시 여는 호스트도 닫기와 경쟁하지 않습니다.

`[D]` 결과 리스트는 자체 스크롤 영역을 소유하지 않습니다. 모달 창이 유일한 스크롤바입니다(창마다 스크롤바 하나). Vue는 추가로 새 결과가 들어올 때마다 그 스크롤러를 맨 위로 되돌리는데, Rust 미러에는 요소 핸들이 없으므로 호스트가 자기 창을 스크롤합니다.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

TSX 카드는 `#result` 슬롯으로 두 부분 행(굵은 제목과 em 태그)을 렌더링하고 `emptyText`를 배선합니다. 아무것도 일치하지 않는 것을 입력해 힌트를 보십시오. Rust 카드는 정확히 그 상태를 그립니다. `zzz`의 `debounced_query`는 어떤 레코드에도 일치하지 않으므로, `empty_text` 문자열을 담은 `div.hk-kw-search-empty`가 버튼이 있었을 `hk-kw-search-results` 안에 렌더링됩니다. 띠 요소 자체는 어느 쪽이든 있습니다. Vue는 힌트 주위에도 그것을 유지합니다.

## 의미 갈래와 타이밍의 주인

`semanticSearch`가 함수일 때(Vue) 컴포넌트는 디바운스된 쿼리가 바뀔 때마다 그 엔진에도 묻고, 낡은 해석이 더 새로운 해석을 덮어쓰지 못하도록 토큰 가드를 둡니다. 그 행은 `#semanticResult` 슬롯으로, 또는 제목, 점수 칩, 스니펫, 출처의 기본 트리로 렌더링됩니다. 의미 선택은 항목이 아니라 항목의 `raw` 페이로드를 발생시키므로, 호스트는 자기가 넣은 것을 그대로 돌려받습니다.

띠에는 네 가지 상태를 가진 힌트 슬롯이 하나 있습니다. 검색 중(로딩, 아직 아무것도 해석되지 않음), 일치 없음(비어 있지 않은 쿼리), 플레이스홀더 텍스트(빈 쿼리), 그리고 행이 있을 때의 힌트 없음입니다.

`[D]` **그 타이밍을 Rust가 소유하는 것은 없습니다.** 여기의 렌더링은 비동기 작업을 시작할 수 없으므로 엔진은 호스트의 것입니다. `semantic`이 갈래를 알리고, `semantic_results`와 `semantic_loading`이 그 출력을 담으며, `on_select`가 전체 `SemanticSearchItem`을 돌려줍니다(Vue는 `raw`를 돌려주는데, Rust 항목은 그것을 자체 `raw` 필드에 담으므로 잃는 것은 없습니다). 120ms 디바운스도 호스트의 것입니다. Vue는 cron 버스로 예약하고, Rust 필드는 키 입력마다 `on_query_change`로 보고하며, 호스트는 자체 타이머가 울릴 때 `debounced_query`를 씁니다. 열림 경계에서 쿼리와 의미 상태를 초기화하는 일도 호스트의 것입니다. 창을 열 때 직접 비우십시오.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

로딩 우선 상태: 아직 아무것도 해석되지 않았고 엔진이 여전히 작업 중이므로, 띠는 검색 중 힌트(`searching_text` 또는 지역화된 "Searching…")를 보여 주고 행이 없습니다. `semantic_loading`을 `false`로 뒤집고 `semantic_results`를 비워 두면, 같은 비어 있지 않은 쿼리가 대신 "No matches" 힌트를 렌더링합니다. `semantic_results`를 채우면 각 항목이 `hk-kw-search-result hk-kw-search-result-semantic` 버튼이 되고, 그 기본 트리는 `hk-kw-search-semantic-head`(제목과 점수 칩, 예: `87`%), 스니펫, 출처입니다. 그 트리를 대체하려면 `semantic_result_row`를 넘기고, Vue의 빈 슬롯 없는 버튼을 얻으려면 퍼지 행에 `None`을 넘기십시오.

## 상호작용

상호작용 예제는 열림 플래그와 쿼리를 호스트에 둡니다. Vue 자체가 쓰는 형태이고, Rust 호스트가 모든 것에 반드시 써야 하는 형태입니다. 이 카드의 Rust 쪽은 위의 선언적 형태이며, 스냅숏은 어떤 핸들러도 실행하지 않습니다.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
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
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**속성** — `KeywordSearchModal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## 접근성

- 창은 [Modal](./modal.md) 대화 상자입니다. `role="dialog"`, `aria-modal="true"`이고 제목(기본값은 지역화된 "Search")으로 이름이 붙습니다. 필드와 리스트는 그 body에 있습니다.
- 검색 필드는 플레이스홀더가 달린 평범한 `input type="text"`입니다. 플레이스홀더는 레이블이 아니므로, 찾기에 `title`("Find a space")로 이름을 붙이고 플레이스홀더는 입력 형식에 대한 힌트로 남기십시오.
- 결과는 리스트 항목이 아니라 `button` 요소입니다. Tab이 이들을 훑고 Enter가 하나를 고릅니다. 로빙 포커스 화살표 탐색이 없으므로 긴 리스트는 행마다 Tab 하나의 비용이 듭니다. 화살표 키가 필요한 호스트는 리스트를 직접 감싸거나 다른 표면을 사용하십시오.
- 지우기 ✕는 `aria-label` "Clear"(지역화됨)를 가진 [IconButton](./icon-button.md)입니다. 쿼리가 있을 때만 렌더링되므로 죽은 컨트롤로 나타나는 일은 없습니다.
- 빈, 검색 중, 플레이스홀더 힌트는 `.hk-kw-search-empty` 안의 평문입니다. `emptyText`와 `searchingText`를, 찾은 것이 없다는 말뿐 아니라 다음에 무엇을 할지 알려 주는 문구로 설정하십시오.
- 점수 칩은 행 안의 장식 텍스트이고, 행 자체의 텍스트가 접근 가능한 콘텐츠입니다. 순위를 전달하는 데 백분율에 의존하지 마십시오.
- Rust 쪽에서 ✕, 행, 프레임은 같은 이름과 역할을 가집니다. 포커스 트랩과 포커스 복원은 모달 미러의 선언적 속성일 뿐이므로, 창이 열릴 때 포커스를 두는 것은 호스트입니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 프레임, 스크롤러, 해제 계약입니다.
- [SearchInput](./search-input.md) — 결과가 페이지에 남아야 할 때의 인라인 필드입니다.
- [SearchTrigger](./search-trigger.md) — 찾기 표면을 여는 헤더 버튼입니다.
- [AutoComplete](./auto-complete.md) — 폼 필드로 고르는 값을 위한, 고정된 제안 리스트입니다.
