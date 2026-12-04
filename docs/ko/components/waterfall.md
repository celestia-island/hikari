---
title: Waterfall 워터폴
icon: gallery-vertical
component:
  layer: layer2
  group: scroll-layout
  order: 90
  vue: HkWaterfall
  rust: Waterfall
---

# Waterfall 워터폴

`HkWaterfall`은 버킷으로 묶인 카드 워터폴의 기본 뷰입니다. 항목 스트림이 순서 있는 섹션(보고서나 히스토리 뷰의 날짜 버킷)으로 묶이고, 각 섹션이 독립적인 칼럼으로 배치되며, 이 모두가 컴포넌트가 소유한 하나의 스크롤 영역 안에 있습니다. 채팅 워터폴이 공유하는 부모로, 메커니즘(버킷 나누기, 칼럼, 윈도잉, 활성 버킷 추적)은 소유하고 콘텐츠는 하나도 소유하지 않으며, 콘텐츠는 슬롯으로 들어옵니다.

- 호스트 자신의 스크롤 표면(모달 본문, 페이지 섹션) 안에 사는 한정된 카드 집합으로 조밀한 채우기만 필요할 때는 [HkMasonry](./masonry.md)입니다. 같은 칼럼 아이디어에 스크롤 소유도, 가상화도 없습니다.
- 칼럼이 없는 평범한 세로 리스트는 `HkCardList`입니다. 워터폴은 카드 높이가 다르고 밴드가 아니라 채워지는 콘텐츠를 위한 것입니다.
- 워터폴이 전달하는 독 슬롯(`dockTop` / `dockBottom`)은 [HkScrollContainer](./scroll-container.md)의 것이고, 페이지 위에 떠 있는 독은 [HkDockBar](./dock-bar.md)입니다.

## 임포트

```tsx
import { HkWaterfall, type WaterfallBucket, type WaterfallCardSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Waterfall, WaterfallBucket, WaterfallItem, WaterfallColumns, waterfall_group_buckets
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 형태는 일반 함수, `Waterfall(WaterfallProps { … })`입니다. 두 형태는 한 가지 구조적 방식으로 다릅니다. Vue는 평평한 `items` 스트림과 `bucketOf(item, index)` 콜백을 받아 스스로 묶는 반면, Rust 미러는 섹션을 데이터로 받습니다(`buckets: Vec<WaterfallBucket>`). 아직 평평한 스트림 하나를 들고 있는 호스트는 `waterfall_group_buckets`로 묶으며, 이것이 각 항목의 `bucket` 필드를 읽고 Vue의 맵이 하는 첫 등장 순서를 유지합니다.

## 버킷과 칼럼

섹션은 `bucketOf`에서 옵니다. `itemKeyOf`와 달리 항목과 **스트림 전체**에서의 인덱스로 호출되고, 키는 첫 등장 순서를 유지합니다. `null`, `undefined`, `""` 키는 같은 이름 없는 섹션에 떨어지고, `bucketOf`가 아예 없으면 리스트는 평평한 섹션 하나입니다. 각 섹션은 키를 `data-*` 속성(기본값 `data-waterfall-bucket`)에 나르므로 점프가 그것을 지정할 수 있습니다.

`columns`는 개수 또는 `"auto"`입니다. `"auto"`는 측정된 폭과 `columnMinWidth`로 개수를 도출합니다. 섹션 안에서 항목은 **오래된 것 → 새로운 것** 순으로 걸어가며 현재 가장 짧은 칼럼에 떨어지므로, 새로 맨 앞에 추가된(가장 새로운) 항목이 걷기의 마지막 단계이고 오래된 항목은 칼럼을 바꾸지 않습니다. 카드가 칼럼보다 적은 섹션은 행의 몫을 먹지 않고 폭이 0으로 접히는 "빈" 칼럼을 남깁니다.

```hikari tsx
import { HkWaterfall, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Report { id: string; day: string; title: string }

const reports: Report[] = [
  { id: "r3", day: "Today", title: "Nightly export" },
  { id: "r2", day: "Today", title: "Index rebuild" },
  { id: "r1", day: "Yesterday", title: "Backup" },
];

const frame: CSSProperties = { height: "320px", maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={reports}
      columns={2}
      bucketOf={(item) => (item as Report).day}
      itemKeyOf={(item) => (item as Report).id}
      ariaLabel="Reports"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Report).title}>
            <p>Finished with no warnings.</p>
          </HkCard>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:520px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            columns: WaterfallColumns::Count(2),
            buckets: vec![
                WaterfallBucket {
                    key: "Today".to_string(),
                    header: Some(rsx! { h3 { "Today" } }),
                    items: vec![
                        WaterfallItem { key: "r2".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Index rebuild".to_string()), p { "Finished with no warnings." } } } },
                        WaterfallItem { key: "r3".to_string(), bucket: "Today".to_string(), content: rsx! { Card { title: Some("Nightly export".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
                WaterfallBucket {
                    key: "Yesterday".to_string(),
                    header: Some(rsx! { h3 { "Yesterday" } }),
                    items: vec![
                        WaterfallItem { key: "r1".to_string(), bucket: "Yesterday".to_string(), content: rsx! { Card { title: Some("Backup".to_string()), p { "Finished with no warnings." } } } },
                    ],
                },
            ],
        }
    }
}
```

두 형태 모두에서 두 번째 섹션이 두 칼럼에 걸친 카드 하나를 담으므로, 그 두 번째 칼럼은 옆에 반쪽 폭 유령을 남기는 대신 접힙니다. Rust 샘플에서 후행 `data-empty` 칼럼이 마크업에 보이는 것이 바로 그 이유입니다.

## 자동 칼럼과 레일

`columns="auto"`이면 개수는 `floor(width / columnMinWidth)`이고 결코 1 아래로 내려가지 않습니다. Vue는 그 폭을 자체 루트의 `ResizeObserver`로 읽는 반면, Rust 미러는 `width` prop으로 받습니다(0은 "알 수 없음"이며 칼럼 하나를 냅니다). `rail` 슬롯은 스크롤러 위에 형제로 그려집니다. Vue 쪽에서는 버킷, 활성 키, `jumpToBucket` 함수를 받고, Rust 미러에서는 호스트가 같은 데이터로 만드는 평범한 `Option<Element>`입니다. 미러는 자체 `jumpToBucket`을 배포하지 않고, 스크롤 메커니즘은 호스트에 맡기며 대신 순수 결정 함수(`waterfall_active_bucket`, `waterfall_back_top_visible`)를 내보냅니다.

Vue 형태는 `jumpToBucket`, `backToTop`, `getScrollTop`, `refresh`와 살아 있는 `activeBucket` / `backTopVisible` ref도 노출하며, `update:activeBucket` / `update:backTopVisible`을 발생시켜 사용자의 맨 위로 버튼이 자체 리스너를 더하지 않고 같은 스크롤 패스를 타게 합니다.

```hikari tsx
import { HkWaterfall, HkCard, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", maxWidth: "640px" };

function card(label: string) {
  return (
    <HkCard title={label}>
      <p>Two lines of summary.</p>
      <p>And a second paragraph.</p>
    </HkCard>
  );
}

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[{ id: "n1" }, { id: "n2" }, { id: "o1" }]}
      columns="auto"
      columnMinWidth={180}
      bucketOf={(item) => ((item as { id: string }).id.startsWith("n") ? "Newest" : "Older")}
      estimatedItemHeight={140}
      ariaLabel="Recent activity"
      v-slots={{
        bucketHeader: ({ bucketKey }: { bucketKey: string }) => <h3>{bucketKey}</h3>,
        rail: () => <div style={{ display: "flex", gap: "6px", paddingBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "12px" }}>Newest</h3>
          <HkButton size="sm" variant="ghost">Jump</HkButton>
        </div>,
        card: ({ item }: { item: unknown }) => card((item as { id: string }).id),
        overlay: () => <HkButton size="sm" variant="secondary">Back to top</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:320px;max-width:640px",
        Waterfall {
            aria_label: Some("Recent activity".to_string()),
            columns: WaterfallColumns::Auto,
            width: 640.0,
            column_min_width: 180.0,
            buckets: waterfall_group_buckets(&[
                WaterfallItem { key: "n1".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n1".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "n2".to_string(), bucket: "Newest".to_string(), content: rsx! { Card { title: Some("n2".to_string()), p { "Two lines of summary." } } } },
                WaterfallItem { key: "o1".to_string(), bucket: "Older".to_string(), content: rsx! { Card { title: Some("o1".to_string()), p { "Two lines of summary." } } } },
            ]),
            overlay: Some(rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Back to top" } }),
        }
    }
}
```

## 빈 상태

`empty` 슬롯은 버킷이 아예 없을 때 섹션 대신 렌더링됩니다. Vue 쪽은 빈 `items` 배열, Rust 쪽은 빈 `buckets` 벡터입니다. 스크롤 영역, 레일, 오버레이는 그 주변에 마운트된 채로 남으므로 맨 위로 버튼이나 작성기 독이 콘텐츠와 함께 깜빡이며 사라지지 않습니다.

```hikari tsx
import { HkWaterfall, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkWaterfall
      items={[]}
      ariaLabel="Reports"
      v-slots={{ empty: () => <HkEmptyState title="No reports yet" description="Runs appear here as they finish." /> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;max-width:480px",
        Waterfall {
            aria_label: Some("Reports".to_string()),
            buckets: Vec::new(),
            empty: Some(rsx! { EmptyState { title: Some("No reports yet".to_string()), description: Some("Runs appear here as they finish.".to_string()) } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `bucketOf` | <code>Function as PropType&lt;(item: unknown, index: number) =&gt; string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `1` | — |
| `columnMinWidth` | `Number` | `320` | — |
| `estimatedItemHeight` | `Number` | `120` | — |
| `estimatedItemHeightOf` | `Function as PropType<(item: unknown, index: number) => number>` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `animate` | `Boolean` | `true` | — |
| `activeBucket` | `String` | `undefined` | — |
| `activeThreshold` | `Number` | `24` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `sectionAttr` | `String` | `"data-waterfall-bucket"` | — |
| `ariaLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:activeBucket` | — |
| `update:backTopVisible` | — |

### Rust

**속성** — `Waterfall`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `buckets` | `Vec<WaterfallBucket>` | `[]` | The sections to render (Vue: `items` + `bucketOf`). |
| `columns` | `WaterfallColumns` | `WaterfallColumns::Count(1)` | Column count, or `Auto` from `width` / `column_min_width`. |
| `column_min_width` | `f64` | `WATERFALL_DEFAULT_COLUMN_MIN_WIDTH (320.0)` | Minimum column width (px) used by `Auto` (Vue: `columnMinWidth`). |
| `width` | `f64` | `0.0` | Container width in px for `Auto` (Vue measures it; 0 = unknown → one column). |
| `section_attr` | `String` | `WATERFALL_DEFAULT_SECTION_ATTR.to_string()` | The `data-*` attribute carrying each section's bucket key (Vue: `sectionAttr`); validated by `waterfall_section_attr`. |
| `aria_label` | `Option<String>` | `None` | Accessible label for the waterfall region (Vue: `ariaLabel`). |
| `rail` | `Option<Element>` | `None` | The `rail` slot, drawn behind the scroller (a timeline mirroring the buckets). |
| `overlay` | `Option<Element>` | `None` | The `overlay` slot (floating affordances such as a back-to-top FAB). |
| `empty` | `Option<Element>` | `None` | The `empty` slot, rendered instead of the sections when there are no buckets. |

<!-- api:end -->

## 접근성

- 영역은 `ariaLabel`(워터폴 루트의 `aria-label`)에서 이름을 얻습니다. 그것이 없으면 루트는 이름 없는 `div`이므로, 워터폴이 페이지의 구별되는 영역일 때는 언제나 넘기십시오.
- 모든 카드는 호스트의 슬롯 콘텐츠이므로 읽기 순서는 칼럼의 렌더 순서입니다. 오래된 것에서 새로운 것 순의 배치는 DOM 순서가 항목 스트림이 아니라 칼럼을 따른다는 뜻이므로, 스트림 순서로 닿아야 하는 카드는 자체 제목을 나는 것이 좋습니다.
- Vue의 윈도잉은 뷰포트 근처의 화면만 마운트해 둡니다(`overscanScreens`). Rust 미러에는 윈도잉이 없어 모든 카드를 마운트하므로, 아주 긴 섹션은 그쪽에서 DOM 전체 비용을 치릅니다.
- 프로그램적 점프는 Vue 쪽에서 `prefers-reduced-motion`을 읽고 즉시 스크롤로 폴백합니다. Rust 미러는 자체 스크롤 엘리먼트를 소유한 호스트를 위해 순수 결정 함수를 내보냅니다.

## 관련 컴포넌트

- [Masonry](./masonry.md) — 호스트 자신의 스크롤 표면 안의 한정된 카드 집합을 위한, 측정된 비가상화 채우기입니다.
- [Card](./card.md) — `card` 슬롯 안의 보통 카드입니다.
- `CardList` — 카드의 평범한 단일 칼럼 리스트입니다.
- [ScrollContainer](./scroll-container.md) — 워터폴이 독 슬롯을 전달하는 스크롤 호스트입니다.
