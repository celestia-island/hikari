---
title: LoadMore 더 보기
icon: chevrons-down
component:
  layer: layer2
  group: tables-lists
  order: 60
  vue: HkLoadMore
  rust: LoadMore
---

# LoadMore 더 보기

`HkLoadMore`는 동적으로 로드되는 리스트의 통일된 바닥 표시기입니다. 가운데 컨트롤 하나를 담은 구분선 띠로, 하나의 높이를 공유하는 세 상태를 가집니다. `idle`은 고스트 "Load more" 버튼이고, `loading`은 같은 버튼에 자체 스피너를 입힌 것이며, `end`는 그것을 (고정 문자열로, 개수가 들어 있지 않은) 차분한 문장으로 바꾸고 카운터는 옆에 남깁니다. 존재 이유는 크루즈 패널, 테이블, 피드가 각자 "더 있음" 줄을 발명하지 않게 하고, 사용자의 손가락 아래에서 상태가 바뀌어도 어포던스가 튀지 않게 하는 것입니다.

- 이것은 로더가 아니라 **표시기**입니다. 컨트롤을 렌더링하고 `loadMore`를 발생시키며, 페이지 상태, 요청, 항목 리스트는 여러분의 것입니다.
- 표시기를 완전한 무한 리스트 꼬리로 바꿔 주는 컴포넌트 — 페이지가 진행 중일 때의 스켈레톤 행, 버튼 대신 스크롤이 결정할 때의 보이지 않는 센티널 — 는 [InfiniteTail](./infinite-tail.md)입니다. 그 꼬리도 수동 모드와 `end` 상태에서 이 컴포넌트를 조합하므로, 두 페이지가 같은 띠를 양쪽에서 설명합니다.
- "같은 리스트의 더"가 아닌 대기 — 아직 행이 없는 첫 로드 — 에는 대신 [SkeletonList](./skeleton-list.md)를 쓰십시오. 꼬리가 이미 둘 사이를 골라 줍니다.
- 버튼 옆의 카운터는 `shown / total`을 읽습니다. 권위 있는 총계가 없으면 빼십시오. 추정한 분모를 가진 모노 카운터는 카운터가 없는 것보다 나쁩니다.

## 임포트

```tsx
import { HkLoadMore } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadMore, LoadMoreState, load_more_label
use hikari_components::prelude::*; // LoadMoreProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `LoadMore(LoadMoreProps { … })`이고, `rsx!` 안에서 요소 형태는 `LoadMore { … }`이며 모든 prop을 생략할 수 있습니다. 그쪽에서 Vue의 `loadMore` 발생은 `on_load_more`이고, `state` 문자열은 `LoadMoreState` 열거형입니다. `Idle`(기본값), `Loading`, `End`입니다.

## 세 상태

상태는 내부가 아니라 prop입니다. 컴포넌트는 결코 `idle`을 벗어나기로 결정하지 않습니다. `idle`은 아래 셰브론 글리프가 있는 고스트 `sm` 크기 버튼을 렌더링하고 누르면 `loadMore`를 발생시킵니다. `loading`은 내장 스피너를 입은 **같은** 버튼을 렌더링합니다. 두 번째 스피너를 끼워 넣는 것이 아니라 어포던스가 제자리에서 변하고 띠는 안정적인 높이를 유지합니다. `end`는 버튼을 전혀 렌더링하지 않고 끝 안내만 렌더링하며, 그 안내는 `role="status"` 영역이라 포커스를 빼앗지 않고 변경이 알려집니다.

`shown`과 `total`은 전달된 항목 수와 전체 항목 수입니다. 카운터가 렌더링되려면 둘 다 있어야 하며, 하나만 있으면 무시되고 `3 / undefined`처럼 출력되지 않습니다. `end` 상태에서 카운터는 남습니다. 미러의 끝 문장이 고정 문자열이므로 `19 / 19`가 그 옆에 렌더링됩니다. Vue는 대신 총계를 문장에 접어 넣습니다(`[D]` — 마지막 절 참고).

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="loading" shown={3} total={19} onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={19} total={19} />
    <p style={note}>Idle, in flight, and exhausted — the strip keeps one height through all three.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::Loading, shown: Some(3), total: Some(19) }
        LoadMore { state: LoadMoreState::End, shown: Some(19), total: Some(19) }
        p { style: "margin:0;color:#8a929e;font-size:12px", "Idle, in flight, and exhausted — the strip keeps one height through all three." }
    }
}
```

미러 안의 Rust `Button`은 `loading`이 설정된 동안 `disabled`를 강제하므로(Vue의 `disabled || loading`), 로딩 상태를 두 번 누를 수 없습니다. 요청이 이미 진행 중이고, 두 번째 누름은 같은 창을 또 요청할 것입니다.

## 끝 안내와 카운터

끝 안내의 텍스트는 호출자가 무엇을 아는지에 달려 있습니다. 0보다 큰 개수가 있으면 지역화된 "All {n} items listed" 문장이고, 개수가 전혀 없으면 평범한 "All items listed"로 퇴화합니다. Vue는 `total`이 없을 때 `shown`으로 대체하므로, 전달한 것만 세는 리스트도 여전히 숫자를 얻습니다. 그리고 `0`은 "개수 없음"으로 통과시킵니다. "All 0 items listed"는 끝맺음이 아니라 오류처럼 읽히기 때문입니다.

카운터는 의도적으로 끝 안내의 쌍둥이가 아닙니다. `idle`과 `loading`에서만 렌더링되어 진행 상황("3 / 19")이고, 두 번째 상태 영역이 아니라 평범한 텍스트라서, 버튼의 이름을 대신하는 것이 아니라 그것에 이어 읽힙니다.

```hikari tsx
import { HkLoadMore } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "20px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkLoadMore state="idle" onLoadMore={() => {}} />
    <HkLoadMore state="end" shown={0} total={0} />
    <HkLoadMore state="end" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        LoadMore { state: LoadMoreState::Idle }
        LoadMore { state: LoadMoreState::End, shown: Some(0), total: Some(0) }
        LoadMore { state: LoadMoreState::End }
    }
}
```

**[D]** Rust 미러에는 `useI18n` 폴백 체인이 없습니다. `load_more_label`은 Vue가 제공하는 것과 같은 `components.hk.loadMore.*` 키를 같은 영어 폴백과 함께 읽지만, 끝 안내를 위한 `{n}` 치환이 없습니다. 미러의 `end` 레이블이 고정이므로, Rust `end` 상태는 끝에 도달했다는 문장과 카운터 텍스트(`19 / 19`)를 따로 알리며 총계를 문장에 접어 넣지 않습니다. Vue의 문장을 원하는 Rust 호스트는 `load_more_count_text`로 이를 만들고 자체 노드에 렌더링하십시오.

## 페이지에 배선하기

수동 모드에서 버튼이 곧 트리거입니다. 페이지에 스크롤 센티널이 없고, 사용자가 다음 창을 명시적으로 요청합니다. 리스트가 짧거나, 요청이 비싸거나, 주변 페이지에 이미 가로채면 안 되는 스크롤 주인이 있을 때 맞는 형태입니다.

두 기계 장치는 층이 아니라 대안입니다. 리스트 아래에 `HkLoadMore` **또는** 자동 꼬리 하나만 마운트하십시오. 둘 다면 바닥까지 스크롤하는 페이지가 같은 다음 페이지를 위해 센티널을 발생시키고 버튼도 보여 줍니다. 여기서는 플래그 쌍 하나면 충분합니다. 아래 예제는 모두 도착했을 때 `end`, 타이머가 요청을 대신하는 동안 `loading`, 그 밖에는 `idle`을 읽습니다. [InfiniteTail](./infinite-tail.md)이 문서화한 것과 같은 도출로, `exhausted`가 `busy`를 이기고 바쁨 플래그 하나가 첫 페이지와 이후의 모든 페이지를 모두 덮습니다.

```hikari tsx
import { HkCardList, HkListRow, HkLoadMore } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const servers = [
  "api-prod-01",
  "api-prod-02",
  "api-prod-03",
  "api-prod-04",
  "api-prod-05",
];
const delivered = ref(2);
const busy = ref(false);
const exhausted = () => delivered.value >= servers.length;

function more() {
  if (busy.value || exhausted()) return;
  busy.value = true;
  window.setTimeout(() => {
    delivered.value = Math.min(delivered.value + 2, servers.length);
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {servers.slice(0, delivered.value).map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkLoadMore
      state={exhausted() ? "end" : busy.value ? "loading" : "idle"}
      shown={delivered.value}
      total={servers.length}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        LoadMore {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

Rust 예제는 같은 두 개의 전달된 행과 `2 / 5`로 읽히는 띠를 담습니다. 버튼의 누름은 호스트의 것이므로, 스냅숏은 Vue 예제가 시작하는 상태를 보여 줍니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle"` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `loadMore` | — |

### Rust

**속성** — `LoadMore`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `state` | `LoadMoreState` | `LoadMoreState::Idle` | The indicator state (Vue default `idle`). |
| `shown` | `Option<u32>` | `None` | Delivered item count — with `total`, renders the progress counter. |
| `total` | `Option<u32>` | `None` | Full item count behind the windowed list. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | Vue's `loadMore` emit. |

<!-- api:end -->

## 접근성

- 유휴와 로딩 컨트롤은 실제 `<button>` 하나이고, `aria-label`이 그 상태를 따릅니다("Load more" 또는 "Loading…"). 그래서 레이블을 대체한 스피너도 여전히 설명됩니다. 로딩 중에는 버튼이 `disabled`이자 `aria-busy`이므로 두 번 눌릴 수 없고 바쁨 상태가 알려집니다.
- 끝 안내는 `role="status"` 요소로, 나타날 때 포커스를 움직이지 않고 알려지며, "리스트가 끝났다"에 정확히 맞습니다. 그 밖에는 차분한 평문입니다. 버튼도, 탭 정지점도 없습니다.
- 띠를 양옆으로 감싸는 두 규칙은 `aria-hidden`이므로, 띠의 접근 가능한 콘텐츠는 컨트롤과 카운터뿐입니다.
- 카운터는 평범한 텍스트("3 / 19")로, 스크린 리더는 버튼 뒤에 이를 읽습니다. 유일한 숫자를 거기에만 두지 마십시오. 띠를 볼 수 없는 사용자는 끝 안내가 총계를 담아야 필요한데, 실제로 담고 있습니다.
- 이 컴포넌트는 유휴 상태에서 자체 라이브 영역을 더하지 않으므로, `loadMore` 뒤에 행을 덧붙이는 페이지는 도착을 리스트 영역(그 영역을 소유한 컨테이너의 `aria-busy`)에서 알려야지, 여기서 알리면 안 됩니다.

## 관련 컴포넌트

- [InfiniteTail](./infinite-tail.md) — 수동 모드와 끝 상태에서 이 컴포넌트를 렌더링하는 무한 리스트 꼬리입니다.
- [SkeletonList](./skeleton-list.md) — 페이지가 진행 중일 때 꼬리가 그리는 플레이스홀더 행입니다.
- [CardList](./card-list.md) — 이 띠들이 보통 아래에 놓이는 리스트 표면입니다.
- [Table](./table.md) — 다른 흔한 호스트: 창으로 자른 데이터를 가진 테이블은 이 띠를 마지막 행 아래에 둡니다.
- [Spinner](./spinner.md) — "더 많은 행"이 아닌 대기를 위한 맨 바쁨 표시기입니다.
