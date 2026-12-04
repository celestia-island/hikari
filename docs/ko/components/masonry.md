---
title: Masonry 메이슨리
icon: brick-wall
component:
  layer: layer2
  group: scroll-layout
  order: 100
  vue: HkMasonry
---

# Masonry 메이슨리

`HkMasonry`는 가볍게 측정하는 메이슨리입니다. 항목 흐름을 독립적인 플렉스 열로 채우며, 각 카드는 **측정된** 높이에 따라 현재 **가장 짧은** 열에 들어가므로, 모든 열이 하나의 이어진 더미로 읽힙니다. 카드 다음에 카드, 가장 키 큰 이웃을 기다리는 행 띠는 없습니다. 스크롤도 가상화도 소유하지 않는, 콘텐츠로부터 크기를 정하는 평범한 블록입니다.

- 가상화되고 스크롤을 소유하며 버킷으로 묶인 형제는 [HkWaterfall](./waterfall.md)입니다. 카드 집합이 한정되어 있고 호스트가 이미 스크롤하는 표면(모달 본문, 설정 서랍, 페이지 섹션) 안에 살 때 이 컴포넌트를 사용하십시오.
- 카드의 단일 열 리스트는 `HkCardList`입니다. 모든 카드가 같은 높이라면 채우기보다 평범한 그리드가 더 단순합니다.
- 컴포넌트는 Vue 형태 하나만 제공하고 Rust 미러가 없으므로, 같은 표면의 Rust 호스트는 자체 레이아웃을 유지합니다.

## 임포트

```tsx
import { HkMasonry, type MasonryCardSlotProps } from "@celestia-island/hikari";
```

Rust 대응물은 없습니다. `packages/components/src`에 `Masonry`도, 메이슨리 프리미티브도 없어서, 채우기는 Vue 쪽에만 존재합니다.

## 측정 기반 채우기

모든 카드는 컴포넌트가 `ResizeObserver`로 관찰하는 래퍼에 있습니다. 카드의 콘텐츠가 높이를 바꾸면(행이 제자리에서 교체됨) 새 높이가 보고되고 그 아래의 모든 것이 다시 채워집니다. 래퍼는 레이아웃 투과(`min-width: 0`)이며, 카드가 무엇을 렌더링하든 키마다 안정적인 상자 하나를 관찰자에게 주기 위해 존재합니다. 높이 0 보고(`display: none` 서브트리)는 무시되므로, 숨겨진 카드는 표를 오염시키는 대신 마지막으로 알려진 높이를 유지합니다.

그래서 레이아웃이 CSS 다단이 아니라 플렉스 열입니다. 다단 균형기는 콘텐츠를 조각내고 낡을 수 있어서, 변경 전의 열 높이를 유지하고 카드를 옛 바닥 가장자리에서 잘라 냅니다. 플렉스 열에는 조각낼 것이 없습니다. 카드는 통째로 배치되거나 레이아웃이 틀립니다.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

interface Note { id: string; title: string; lines: string[] }

const notes: Note[] = [
  { id: "a", title: "Short", lines: ["One line."] },
  { id: "b", title: "Tall", lines: ["First.", "Second.", "Third."] },
  { id: "c", title: "Medium", lines: ["First.", "Second."] },
  { id: "d", title: "Short", lines: ["One line."] },
];

const frame: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={notes}
      columns={2}
      itemKeyOf={(item) => (item as Note).id}
      ariaLabel="Notes"
      v-slots={{
        card: ({ item }: { item: unknown }) => (
          <HkCard title={(item as Note).title}>
            {(item as Note).lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </HkCard>
        ),
      }}
    />
  </div>
);
```

## 열

`columns`는 개수 또는 `"auto"`(기본값)입니다. `"auto"`는 루트의 측정 폭과 `columnMinWidth`(기본 220px)로 개수를 도출하며, 결코 1 아래로 내려가지 않습니다. 모든 열이 `flex: 1 1 0`을 공유하므로 한 열에서 측정한 높이가 다른 모든 열에서도 유효합니다. 그 고정점이 측정/채우기 루프가 진동하지 않고 한 번의 재분배 뒤에 수렴하는 이유입니다.

항목은 현재 가장 짧은 열로 **처음 → 끝** 순서로 들어가므로, 높이가 허락하는 한 채우기가 읽기 순서를 유지합니다. 관찰자가 아직 보고하지 않은 높이는 0이 아니라 **한 단위**로 셉니다. 그냥 0으로 두면 모든 합계가 같게 유지되어 스캔이 흐름 전체를 첫 열에 가둘 것이기 때문에, 측정되지 않은 흐름은 개수 탐욕적으로 채우고 첫 관찰 패스에서 스스로 교정합니다.

열은 컨테이너 `gap`이 아니라 형제 여백으로 간격을 둡니다. 그래서 접힌 빈 열은 양쪽 가장자리에 갭 비용을 들이지 않고, 카드가 없는 열(항목이 열보다 적음)은 살아남은 열을 반 폭 옆 유령 옆에 두는 대신 폭 0으로 접힙니다. 호스트는 `--hk-masonry-gap` 사용자 지정 속성으로 밀도를 조정하며, 이것이 세로 카드 갭과 가로 형제 여백을 모두 구동합니다.

```hikari tsx
import { HkMasonry, HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const labels = ["A", "B", "C", "D", "E", "F"];

const frame: CSSProperties = { maxWidth: "560px", ["--hk-masonry-gap" as string]: "16px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={labels}
      columns="auto"
      columnMinWidth={160}
      itemKeyOf={(item) => String(item)}
      ariaLabel="Cards"
      v-slots={{ card: ({ item }: { item: unknown }) => <HkCard title={String(item)}><p>Body</p></HkCard> }}
    />
  </div>
);
```

## 비어 있음과 키

`itemKeyOf`는 높이 표와 열 간 이동이 키로 삼는 안정적인 정체성을 공급합니다. 없으면 위치 인덱스가 흐름의 키가 되고, 그래도 렌더링은 되지만 중간에서 항목이 제거될 때마다 모든 래퍼를 다시 측정합니다. 빈 `items` 배열은 열 대신 `empty` 슬롯을 같은 루트 안에 렌더링합니다.

```hikari tsx
import { HkMasonry, HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkMasonry
      items={[]}
      ariaLabel="Notes"
      v-slots={{ empty: () => <HkEmptyState title="Nothing pinned yet" description="Pin a note to see it here." /> }}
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
| `items` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `itemKeyOf` | `Function as PropType<(item: unknown, index: number) => string>` | `undefined` | — |
| `columns` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `columnMinWidth` | `Number` | `220` | — |
| `ariaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## 접근성

- 루트는 `ariaLabel`에서 이름을 얻습니다. 없으면 메이슨리는 이름 없는 `div`이고, 스크린 리더 사용자는 건너뛸 영역 없이 카드들을 만납니다.
- 읽기 순서는 열의 DOM 순서이고, 채우기는 가장 짧은 열 기준으로 흐름을 처음 → 끝으로 순회하므로, 카드의 DOM 위치는 `items`에서의 위치가 아닙니다. 흐름 순서가 중요하면 각 카드에 자체 제목을 주어 그 제목이 탐색 단위가 되게 하십시오.
- 측정 래퍼는 레이아웃 투과이고 자체 의미론을 지니지 않으므로, 카드 자신의 접근 가능한 이름은 카드의 것으로 남습니다.
- 컴포넌트는 키보드 처리를 더하지 않습니다. 포커스 정지점은 콘텐츠의 것이며, 정상 문서 순서를 따릅니다.

## 관련 컴포넌트

- [Waterfall](./waterfall.md) — 채팅 흐름을 위한, 가상화되고 스크롤을 소유하며 버킷으로 묶인 형제입니다.
- `CardList` — 페이지네이션과 빈 상태가 있는 단일 열 카드 리스트입니다.
- [Card](./card.md) — `card` 슬롯이 보통 렌더링하는 카드입니다.
- [EmptyState](./empty-state.md) — `empty` 슬롯이 보통 렌더링하는 패널입니다.
