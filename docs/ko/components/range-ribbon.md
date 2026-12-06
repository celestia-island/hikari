---
title: 범위 리본
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon 범위 리본

`HkRangeRibbon`은 호스트가 공급한 하나의 시퀀스에서 투영된 두 레이어의 시퀀스 리본 워터폴입니다. 위 레이어(`data-layer="minimap"`)는 모든 레인의 세그먼트를 **도메인**에 클립하여 칠하고 절대 윈도를 따라가지 않으므로, 지금 보고 있는 위치를 계속 찾을 수 있게 해 줍니다. 이 레이어가 브러시 표면, 윈도 프레임, 바깥쪽 스크림 두 개, 양쪽 가장자리 핸들, 초기화 버튼을 소유합니다. 아래 레이어(`data-layer="detail"`)는 선택된 윈도에 초점을 둔 더 높은 레인 목록이며, 트랙은 그 윈도에 정규화됩니다.

- 긴 시퀀스에 가리키고 싶은 구조가 있고 — 리플레이의 프레임, 일정의 슬롯, 예산의 소진 — 독자가 전체를 잃지 않으면서 그중 일부 구간을 골라야 할 때 사용하십시오.
- 리본은 **콘텐츠 어휘를 소유하지 않습니다**: `lanes`는 사용자의 행 구조이고, `segments`는 그 구성 요소이며, `domain`은 그것들이 측정되는 축입니다(기본값 `[0, 1]`, 익숙한 0%…100%).
- `minimal` 모드에서는 레인 행도 세부 레이어도 없는 맨 양손잡이 범위 바를 제공하며, 차트가 아니라 폼 값에 쓰입니다. 단순 진행량은 `HkProgressBar`이고, 시계열 차트는 [TrendChart](./trend-chart.md)입니다.

## 임포트

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon`에는 **Rust 대응물이 없습니다**: 크레이트가 `RangeRibbon`을 배포하지 않으므로, Rust 페이지는 Vue 아일랜드를 호스팅해야만 이 바를 얻습니다. 그래서 아래 세 섹션은 모두 TSX 펜스입니다.

## 레인, 세그먼트, 도메인 축

레인은 `{ key, label }`이고, 세그먼트는 `{ id, lane, start, end, label }`에 선택적 `tone`(`success` / `secondary` / `warning` / `error` / `muted`), `status`(`pending` / `error`), 스타일링 훅으로 `data-kind`에 전달되는 자유 형식 `kind`, 그리고 호버나 포커스 때 표시되는 `tip` 카드(`{ title, lines? }`)를 더한 것입니다.

`start`와 `end`는 **호출 지점의 도메인 축 위의 절대 좌표**이며, 확대된 뷰의 비율이 결코 아닙니다. `[0.35, 0.67]` 윈도는 도메인이 어떻게 배치되어 있든 세부 표시를 0에서 시작해 100%에서 끝내며, 기본 축에서는 그 좌표가 익숙한 35%…67%입니다. 도메인 밖의 콘텐츠는 잘려 나가고, 도메인 안에서 콘텐츠가 채우지 않은 공간은 빈 채로 남습니다 — 10%의 선행 여백은 그저 빈 선행 여백입니다.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window`는 넘기면 제어식이고 전혀 넘기지 않으면(`undefined`) 비제어식이며, `window === null`은 제어된 전체 뷰입니다. 발생되는 값이 항상 도메인 좌표이므로, 사용자는 이를 그대로 써서 자기 행 목록을 필터링할 수 있습니다 — 호스트 측에서 다시 스케일링할 필요가 없습니다.

## 브러싱, 키보드, 초기화

스트립에서 드래그해 새 윈도를 브러시하고, 가장자리 핸들 중 하나를 드래그해 크기를 바꾸며, 초기화 버튼, 스트립 더블클릭, 리본 안 어디서든 Escape, 또는 범위 표면(스트립, 핸들, 초기화 버튼)이 포커스를 가진 상태의 Home으로 초기화합니다. 스트립 자체는 포커스 가능한 `role="slider"`입니다: 화살표 키는 윈도를 밀고 Shift와 화살표는 크기를 바꾸며, 단계는 축 폭의 5%입니다. 각 핸들은 자체 슬라이더이며 자기 가장자리만 미세 조정합니다.

`minWindow`는 도메인 단위의 윈도 폭 하한(기본값 `0.02`)이며 축 폭으로 상한이 걸립니다. `windowEnabled={false}`는 킬 스위치입니다: 리본이 정적 전체 도메인 뷰가 되고, 넘긴 윈도는 무시되며, 모든 윈도 어포던스 — 핸들, 스크림, 초기화 — 가 사라집니다.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

세그먼트는 `tabindex={0}`을 가진 `role="button"`이며 클릭과 Enter·Space에서 `select`를 발생시키므로, 독자에게 필요한 두 채널 — 범위 고르기, 세그먼트 고르기 — 이 모두 존재합니다. `selectedId`는 호스트 소유입니다: id를 다시 넘기면 세그먼트가 선택됨으로 그려집니다.

## 축, `headroom`, 최소 모드

`domain`은 모든 것이 측정되는 축입니다. 정제됩니다: 양의 폭을 가진 두 유한 숫자여야 하고, 뒤집힌 쌍은 정렬되며, 그 밖의 것(배열 아님, 유한하지 않은 구성원, 폭 0)은 단위 축으로 폴백합니다. 200% 예산(`[0, 2]`), 중앙 정렬 축(`[-0.5, 1.5]`), 확대된 관심 윈도(`[0.2, 0.8]`)는 이렇게 표현합니다.

`headroom`은 뒤쪽 축 사례를 위한 **더 이상 권장되지 않는** 약식입니다: 양수 값은 축이 `[0, 1 + headroom]`임을 뜻하므로 “110%” 표기는 `headroom={0.1}`이고, 유효한 `domain`이 이보다 우선합니다. 이는 옛 prop과 소스 호환이지만 의도적으로 **동작 호환은 아닙니다**: 특별한 꼬리 클램프가 없고 리본 전체가 `[0, 1 + headroom]`을 좌표계로 읽으므로, 예전에 예약된 꼬리가 선택 가능한 축이 되고 초기화 상태는 콘텐츠 100%가 아니라 축 끝입니다. 새 코드는 `domain`을 넘겨야 합니다.

`minimal`은 미니맵 레인 행과 세부 레이어 전체를 억제하면서 맨 바를 개요 컨테이너에 유지합니다. 그 모드에서는 `segments`와 `selectedId`가 무시됩니다 — 선택할 세그먼트 DOM이 없기 때문입니다 — 그리고 손잡이는 null이 아닌 윈도에서만 그려지므로, 제어된 “전부 선택” 표기는 기본 도메인에서 `window={[0, 1]}`을 원합니다.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## 접근성

- 스트립은 `role="slider"`에 `aria-orientation="horizontal"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow`, 윈도 양 끝을 모두 명명하는 `aria-valuetext`(“35% – 67%”)를 가지며, `aria-label`(“Observation range”)로 명명되고 드래그 지시를 담은 힌트 엘리먼트로 설명됩니다. `windowEnabled={false}`이면 `aria-disabled="true"`가 되고 tabindex가 `-1`로 떨어집니다.
- 두 가장자리 핸들은 각자 `role="slider"`이며 “Window start”와 “Window end”로 명명되고, 각자 고유한 min / max / now를 가지므로 두 핸들이 조용히 서로를 넘어 이동할 수 없습니다.
- 세그먼트는 `role="button"`이며 포커스를 받습니다: Enter와 Space가 `select`를 발생시키고, 세그먼트에 호버하거나 포커스하면 팁 카드가 `role="tooltip"`으로 떠오릅니다. 팁은 장식입니다 — 세그먼트 자체의 레이블이 접근 가능한 이름입니다.
- 리본에 윈도도, 진행 중인 드래그도 없을 때 Escape는 호스트로 넘겨지므로, 리본 위의 대화 상자가 첫 Escape에서 여전히 닫힙니다. Home은 범위 표면 자체가 포커스를 가질 때만 초기화하므로, 포커스된 세그먼트의 네이티브 Home 동작이 그대로 유지됩니다.
- 레이블 열은 JS로 측정되어 루트 CSS 변수로 공개되므로 두 레이어가 같은 인라인 x에서 시작합니다. 호스트가 레이블 위를 스타일링해도 이를 숨기지 않는 한 정렬은 유지됩니다.

## 관련 컴포넌트

- [TrendChart](./trend-chart.md) — 독자가 시퀀스의 구조가 아니라 값의 모양을 필요로 할 때, 같은 윈도 아이디어를 차트로 표현한 것입니다.
