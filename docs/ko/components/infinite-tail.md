---
title: InfiniteTail 무한 꼬리
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail 무한 꼬리

`HkInfiniteTail`은 무한 리스트 골격의 DOM 절반입니다. 리스트 본문 바로 뒤에(페이지가 이미 소유한 스크롤 뷰포트 안에, 이 컴포넌트는 결코 새로 만들지 않습니다) 마운트하는 것으로, 리스트가 "다음 창이 오는 중", "더 있으니 스크롤하세요", "그게 전부였습니다" 중 하나를 말하는 바닥을 갖게 합니다. 상태와 모드에 따라 네 가지 어포던스 중 하나를 렌더링합니다. 스켈레톤 플레이스홀더 행, 페이지가 관찰할 수 있는 보이지 않는 센티널, 명시적인 더 보기 버튼, 또는 개수를 담은 끝 안내입니다.

- 이 컴포넌트는 꼬리일 뿐입니다. 페이지 상태 기계(어느 페이지가 진행 중인지, 순회가 소진되었는지, 실패를 어떻게 재시도하는지)는 여러분의 것입니다. 컴포넌트의 계약은, 아래 문서화된 정확한 규칙으로 여러분의 플래그에서 `state`를 도출하는 것입니다.
- 수동 모드와 끝 상태에서 이 컴포넌트가 위임하는 띠는 [LoadMore](./load-more.md)입니다. 버튼, 스피너 변형, `shown / total` 카운터, 끝 문장이 모두 그 컴포넌트에 속합니다. 이 페이지는 그 주변의 상태 기계를, 저 페이지는 그 안의 크롬을 설명합니다.
- 플레이스홀더 행은 [Skeleton](./skeleton.md) 원자로 만든 [SkeletonList](./skeleton-list.md)입니다. `skeletonItemHeight`를 실제 행 높이에 맞추십시오. 그렇지 않으면 실제 행이 들어올 때 리스트가 튑니다.
- 데이터가 덧붙여지는 것이 아니라 창으로 잘려 고정된 스크롤 길이를 유지하며 행을 갈아 끼우는 가상화 리스트라면, 항목 래퍼는 [WindowedItem](./windowed-item.md)이고 꼬리는 전혀 없습니다. 무엇이 그려질지는 가져오기가 아니라 스크롤 위치가 결정합니다.
- **스냅숏은 정지 프레임입니다.** 두 형태 모두 네 가지 분기 중 하나만 렌더링하고 그 밖의 것은 렌더링하지 않습니다. 센티널의 관찰자, 자동 채우기 재확인, `loadMore` 발생은 정적 렌더링이 수행하지 않는 런타임 동작입니다. 아래 절을 참고하십시오.

## 임포트

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `InfiniteTail(InfiniteTailProps { … })`이고, `rsx!` 안에서 요소 형태는 `InfiniteTail { … }`이며 모든 prop을 생략할 수 있습니다. Vue의 `state` 문자열은 그쪽에서는 `InfiniteTailState` 열거형입니다. `Idle`(기본값), `Loading`, `End`입니다. Vue의 `loadMore` 발생은 `on_load_more`입니다. 상태는 손으로 만들지 말고 `infinite_tail_state(exhausted, loading, loading_more)`로 만드십시오. 그 함수가 문서화된 도출이며, 그대로 이식되었습니다.

## 상태 도출하기

정확히 이것을, 이 순서로 바인딩하십시오.

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted`는 진행 중 플래그보다 우선합니다. `loading`은 첫 페이지, `loadingMore`는 이후의 모든 페이지이며, 둘 다 `loading`으로 가야 합니다. `idle`을 보고하는 첫 페이지는 빈 리스트 위에 센티널을 렌더링하고, 짧은 첫 페이지는 결코 자동 채우기를 하지 않기 때문입니다. 미러는 같은 규칙을 `infinite_tail_state`로 내보내므로, 자체 페이지 기계를 구성하는 호스트도 꼬리의 분기에서 어긋날 수 없습니다.

미러는 상태-어포던스 표도 `infinite_tail_affordance(state, auto)` — Vue 렌더 함수가 취하는 것과 같은 네 분기 — 로, 그리고 Vue의 `maybeLoad` 가드인 `infinite_tail_should_load(state, in_view)`도 내보냅니다.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

네 카드가 표 전체입니다. 첫 번째는 자동 더하기 로딩입니다. 플레이스홀더 행이 있고, 컨트롤도 텍스트도 없습니다. 두 번째는 수동 더하기 로딩입니다. 더 보기 버튼이 이미 스피너를 입고 있어, 요청 중에 어포던스가 사라지지 않습니다. 세 번째는 수동 더하기 유휴입니다. 버튼입니다. 네 번째는 끝 안내로, 두 모드에서 동일합니다.

## 자동 모드: 센티널, 그 예측 거리 그리고 재확인

`auto`(기본값)와 `idle`이면 꼬리는 보이지 않는 `aria-hidden` 센티널 — 안정적인 사각형을 가진 1px 레이아웃 조각 — 을 렌더링하고, `IntersectionObserver`가 이를 특정 스크롤 요소가 아니라 브라우저 뷰포트 안에서 관찰합니다. 그래서 어느 조상이 스크롤하는지 몰라도 중첩 스크롤러 아래에서 동작합니다.

`lookahead`는 센티널이 뷰포트에 도달하기 전의 활주로를 픽셀로 설정합니다. 관찰자의 `rootMargin`이 `lookahead px 0px lookahead px 0px`이 되므로, 그 영역은 뷰포트 **위와** 아래로 확장됩니다. 그 영역으로 빠르게 위로 튕겨 돌아와도 셈에 들어갑니다. 기본값은 480으로 화면의 절반 정도입니다. 실시간으로 바꾸면 새 여백으로 다시 관찰합니다.

교차만으로는 페이지가 도착했는데도 꼬리가 여전히 화면에 있는 경우를 놓칩니다. 기하 변화가 없으면 관찰자는 다시 발생하지 않습니다. 그래서 `idle`로 **들어가는** 모든 전환은 다음 애니메이션 프레임에서 센티널의 사각형을 다시 확인하고, 꼬리가 실제로 뷰포트를 벗어날 때까지 계속 묻습니다. 그것이 짧은 첫 화면에 대한 자동 채우기 계약이고, 빈 리스트에 새로 붙은 꼬리가 사용자가 스크롤하지 않아도 스스로 채워지는 이유입니다.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label`은 진단용 훅이지 접근 가능한 이름이 아닙니다. 테스트와 DOM 검사를 위해 센티널에 `data-label`로 찍히고, 센티널은 보이지 않는 기하이므로 `aria-hidden`으로 남습니다. 미러는 그런 속성을 하나 더합니다. `data-lookahead`로, 호스트나 DOM 테스트가 관찰해야 할 임계값을 읽을 수 있게 합니다. **[D]** 그 속성에는 Vue 대응물이 없습니다.

## 수동 모드, 끝 안내 그리고 발생된 `loadMore`

`auto={false}`는 센티널을 완전히 빼고 명시적 버튼을 대신 렌더링합니다. 어포던스가 곧 컨트롤이고, 스크롤로는 아무것도 발생하지 않습니다. 끝 안내는 두 모드 모두에서 렌더링됩니다.

Vue에서 `loadMore`는 두 곳에서 발생합니다. 관찰자와 재확인이 같은 가드를 호출하고, 수동 버튼도 이를 호출합니다. 가드는 엄격합니다. 꼬리가 `idle`이어야 하고, 기하 경로에서는 화면 안에 있어야 합니다. 여기서 문서화된 비기능이 나옵니다. **실패한 페이지 이후의 자동 재시도는 없습니다.** 실패한 페이지는 기계의 순회를 종결합니다. 센티널이 다시 화면에 들어오면 꼬리는 계속 `loadMore`를 발생시키지만, 호스트가 자신의 다시 로드 동사를 호출할 때까지 각 발생은 무효이며, 전달된 행은 페이지가 그리는 낡은 배너 아래 화면에 그대로 남습니다. 꼬리에서 자동 재시도하면 고정된 기하에서 백오프 없이 매 왕복마다 한 요청을 다시 발생시켜 공유된 레이트 예산을 잠그게 되므로, 사고로 남기지 않고 설계상 거부했습니다.

Rust 미러에는 관찰자와 재확인이 없으므로(아래 참고), `on_load_more`는 [LoadMore](./load-more.md) 자체의 발생과 똑같이 수동 버튼의 클릭에서만 발생합니다.

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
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
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## 정지 프레임, 그리고 미러가 호스트에 맡기는 것

렌더링된 예제는 상태 기계의 한 프레임이고, 이 컴포넌트의 일 전체는 프레임을 바꾸는 것입니다. 위의 스냅숏에서 자동 꼬리는 플레이스홀더 행 세 개 또는 1px 조각을 보여 줍니다. 아무것도 관찰하지 않고, 아무것도 재확인하지 않으며, `loadMore`가 페이지를 떠나지도 않습니다. 브라우저 동작은 컴포넌트가 라이브 문서에 마운트될 때에야 도착합니다.

Rust 미러도 그 문서에 마운트될 수 없으며, 더 강한 이유 때문입니다. vdom에는 DOM 라이프사이클 훅이 없습니다. 따라서 `IntersectionObserver`도, 애니메이션 프레임 재확인도, 측정도 없습니다. 대신 미러는 호스트가 자체 관찰자를 돌려 같은 판정에 이르는 데 필요한 순수 술어를 내보냅니다.

- `infinite_tail_root_margin(lookahead)` — `rootMargin` 문자열로, 위아래 활주로가 같습니다.
- `infinite_tail_sentinel_in_view(…)` — 재확인 뒤의 사각형 계산으로, 면적 0 조기 탈출을 포함합니다.
- `infinite_tail_should_load(state, in_view)` — 가드, 즉 "자동 재시도 없음" 규칙을 코드로 표현한 것입니다.
- `infinite_tail_lookahead_px(lookahead)` — 정규화로, 음수이거나 유한하지 않은 활주로는 영역을 뒤집는 대신 `0`으로 읽힙니다.

문자열은 중복되지 않습니다. 미러의 끝 안내와 버튼 레이블은 같은 `components.hk.loadMore.*` i18n 패밀리 아래의 `LoadMore` 미러에서 오므로, 꼬리는 자체 키를 더하지 않습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `loadMore` | — |

### Rust

**속성** — `InfiniteTail`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## 접근성

- 스켈레톤 꼬리는 `aria-live="polite"`를 가진 `role="status"` 영역으로, `aria-hidden`인 리스트를 감쌉니다. 그래서 스크린 리더는 빈 플레이스홀더 행 열을 하나하나 훑지 않고도 리스트가 아직 채워지는 중임을 듣습니다. 메시지가 "무언가 로딩 중"보다 더 구체적이어야 한다면 페이지에서 그 영역에 자체 바쁨 텍스트(`aria-busy`를 리스트 컨테이너에)를 주십시오.
- 센티널은 `aria-hidden`이고 포인터 무반응입니다. 이름도, 역할도, 정지점도 없습니다. 그 `data-label`은 테스트와 DOM 검사용이며 결코 알려지지 않으므로, 사용자에게 무엇인가를 전달하는 데 쓰지 마십시오.
- 끝 안내와 수동 버튼은 [LoadMore](./load-more.md)의 접근 가능한 요소입니다. 전자는 `role="status"` 문장, 후자는 이름이 붙고 `aria-busy`를 가진 버튼입니다. 꼬리는 둘 중 무엇이 존재하는지를 바꾸고, 둘 다 나타날 때 알려집니다.
- 스켈레톤 행에서 끝 안내로 바꿔도 라이브 영역의 내용을 덧붙이지 않고 교체하므로, 알림은 "소진됨"이지 리스트의 두 번째 사본이 아닙니다.
- 자동 모드에서 꼬리의 어떤 것도 탭 정지점이 아니므로, 더 많은 행으로 가는 키보드 경로는 페이지 자체의 스크롤입니다. 수동 모드에서는 버튼이 유일한 정지점이며, 그것이 두 모드 사이의 의도된 트레이드오프입니다.

## 관련 컴포넌트

- [LoadMore](./load-more.md) — 수동 모드와 끝 상태에서 이 꼬리가 위임하는 띠로, 카운터와 끝 문장을 갖습니다.
- [SkeletonList](./skeleton-list.md) — 페이지가 진행 중일 때 자동 꼬리가 그리는 플레이스홀더 행입니다.
- [CardList](./card-list.md) — 꼬리가 뒤에 마운트되는 리스트 표면이자 빈 상태의 주인입니다.
- [WindowedItem](./windowed-item.md) — 다른 긴 리스트 전략: 모든 항목의 높이를 예약하고 내용을 교체하며 꼬리가 없습니다.
- [Table](./table.md) — 창으로 자른 데이터가 행이 아니라 열일 때의 표 형식 호스트입니다.
