---
title: 사용 흐름
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow 사용 흐름

`HkUsageFlow`는 호출자 → 업스트림 → 모델의 3단 Sankey로, 한 사용 구간 위에 그려지고 그 아래에 등록된 모든 모델의 범례 테이블이 붙습니다. "트래픽이 어디로 갔는가", 즉 어떤 키가 어떤 백엔드를 거쳐 어떤 모델로 몰렸는지, 어떤 모델이 등록되어 있지만 놀고 있는지를 답합니다. 이 컴포넌트는 **설계상 멍청합니다**. 호스트가 행을 집계하고, 지표(토큰, 요청, 비용)를 고르고, 로케일 문자열을 제공합니다. 이 컴포넌트는 확정된 숫자를 배치합니다.

- 세 개의 알려진 차원에 걸친 분포를 한꺼번에 보여 줘야 하는 관리자나 콘솔 표면에서 사용하십시오. 레이아웃은 지표와 무관하므로 같은 행이 어떤 크기에서도 렌더링됩니다.
- 리본은 **대상** 노드의 색으로 채워지므로 흐름은 항상 "그 막대로 들어간다"로 읽힙니다.
- 2단계 분해는 [DonutChart](./donut-chart.md)와 범례 하나이고, 시간에 따른 값은 [TrendChart](./trend-chart.md)입니다. 이 컴포넌트는 세 번째 차원을 소유합니다.

## 임포트

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow`는 이번 릴리스에서 **Rust 대응물이 없습니다**. 크레이트에 `UsageFlow`가 없으므로 Rust 페이지는 숫자를 테이블로 렌더링하거나 Vue 섬을 호스팅합니다. 아래 내용은 모두 Vue 계약이며, 그래서 세 절이 모두 TSX 펜스입니다.

## 행, 로스터, 레이아웃 프레임

`rows`는 서로 다른 `{ source, middle, target }` 삼중항마다 항목 하나이며, 지표가 `value`입니다. 컴포넌트는 집계하지 않습니다. 같은 삼중항을 두 번 넘기면 두 행이 모두 그려집니다. 값이 양수가 아닌 행은 아무것도 기여하지 않고, 양수 행이 **하나도** 없는 집합은 막대 없는 축 대신 빈 면을 렌더링합니다.

`models`는 등록된 *전체* 로스터입니다. 로스터 순서가 각 모델의 색 슬롯을 정하므로 트래픽이 없는 모델도 스와치를 유지하고 사라지는 대신 회색 `--idle` 범례 행으로 나타납니다. 로스터 항목 없이 트래픽을 처리한 모델은 로스터 뒤에 덧붙습니다. 차트는 무슨 일이 있었는지를, 범례는 무엇이 존재하는지를 보여 주는 것입니다.

`width` / `height`는 CSS 픽셀이 아니라 레이아웃 단위의 SVG `viewBox`입니다. 차트는 `preserveAspectRatio="xMidYMid meet"`로 컨테이너에 맞춰 확대되고 레이블 텍스트도 같은 단위로 크기가 정해지므로, 호스트는 브레이크포인트를 쫓지 말고 자기 열에 맞는 폭을 고르면 됩니다.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

막대 안의 레이블은 막대가 읽을 만한 텍스트를 담기에 너무 짧으면 생략됩니다(`labelVisible`). 그래서 밀집된 꼬리에서 문자열이 서로 겹쳐 쌓이는 일이 없고, `data-hint` 페이로드와 범례 행이 여전히 그 노드를 지목합니다.

## 긴 꼬리 접기

`maxNodes`는 열마다 노드 수를 제한하고 꼬리를 `othersLabel`로 레이블된 버킷 하나로 접습니다. 지역화된 문자열("Others", "其他")을 넘기십시오. 상한은 최소 `2`와 프레임이 실제로 쌓을 수 있는 수로 클램프되므로, 호스트가 맞지 않는 레이아웃을 요구할 수 없습니다. 버킷은 평범한 노드 형태를 유지하므로 다른 노드처럼 호버 힌트와 범례 목록에 나옵니다.

`labelMaxChars`는 노드 레이블의 잘라내기 예산으로 문자 단위이며, CJK는 두 개로 셉니다. 혼합 문자 키 id가 라틴 문자 것보다 두 배의 공간을 얻지 않습니다. 호버하면 `data-hint`를 통해 전체 문자열을 여전히 볼 수 있습니다.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

`maxNodes={2}`이면 업스트림 열은 가장 큰 막대 두 개를 유지하고 `edge-apac`을 "Others"로 접습니다. 모델 열도 마찬가지이며, 범례는 등록된 네 모델과 각각이 실제로 처리한 트래픽을 여전히 나열합니다.

## 숫자, 색, 빈 면

`formatValue`는 모든 범례 숫자와 모든 힌트를 서식화합니다. 생략하면 런타임 로케일의 `toLocaleString()`이 쓰이므로, 로케일을 고정하는 호스트는 자체 포매터를 넘깁니다. 범례의 백분율 열은 **반올림하지 않은** 비율에서 `formatFlowPercent`로 나오므로, 행을 다시 합산해도 드리프트가 없습니다.

`colors`는 내장 의미 사다리(테마 토큰 식)를 재정의합니다. 범례 스와치, 막대 채움, 리본 채움이 모두 같은 해석된 색을 읽으므로 한 번만 재정의하면 됩니다. `showLegend={false}`는 테이블을 없애지만 차트의 접근 가능한 이름은 유지하며, 그 이름은 그때 범례 자체의 비율 요약 문자열로 대체됩니다.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

`rows={[]}`를 넘기면 컴포넌트가 `hk-usage-flow--empty`로 바뀝니다. `emptyText` 행과, 로스터가 제공된 경우 "등록된 모든 모델"이라는 질문에 여전히 답할 수 있는 로스터 테이블입니다. 그 분기는 모든 행을 `0%`와 `--idle`로 읽으며, 이는 오류가 아니라 정직한 상태입니다. 빈 상태는 차트의 가로세로비와 같은 자리를 확보하고(컨테이너 너비에서 차트가 차지하는 것과 동일한 면적), 명단 범례는 그 아래에서 필요할 때 줄바꿈합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## 접근성

- 데이터가 있으면 파이 스타일 `<svg>`는 `role="img"`이고 접근 가능한 이름을 소유합니다. `ariaLabel`이 주어지면 그것을, 아니면 범례로 만든 비율 요약("sonnet 71%, embed 0%")을 씁니다. 막대별 `aria-label`은 의도적으로 없습니다. `img` 역할 서브트리는 표시 전용이므로 죽은 마크업이 될 뿐입니다.
- 차트 아래 범례 테이블은 실제 텍스트(레이블, 값, 백분율이 있는 `ul` / `li` 행)이고 **바로 그것이** 접근 가능한 분해입니다. 호스트가 같은 숫자를 다른 곳에서 렌더링하지 않는 한 `showLegend`를 켜 두십시오.
- 빈 면에서는 루트가 `ariaLabel`(또는 이름 없음)을 가진 `role="group"`이고 그 안에 `emptyText`가 있습니다. 범례 행은 여전히 모든 모델을 `0`으로 나열합니다.
- 호버 힌트는 패밀리 관례인 `data-hint`를 탑니다. 네이티브 `title` 버블도 차트 라이브러리도 없으므로 스스로 열리는 것도, 포커스를 가두는 것도 없습니다.
- 포커스 가능한 것은 없습니다. 어떤 막대도 어떤 범례 행도 포커스를 받지 않으므로, 키보드 사용자는 차트가 아니라 테이블을 읽습니다.

## 관련 컴포넌트

- [DonutChart](./donut-chart.md) — 세 번째 차원이 페이지가 읽을 수 있는 것보다 많은 차트가 될 때 쓰는 2단계 비율 분해입니다.
