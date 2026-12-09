---
title: 통계 카드
icon: chart-column
component:
  layer: layer3
  group: page-scaffold
  order: 420
  vue: HkStatCard
  rust: StatCard
---

# StatCard 통계 카드

`HkStatCard`는 관리자 통계 그리드용 KPI 셀 하나입니다. 레이블, 대표 숫자 하나, 선택 사항인 상세 행으로 이루어지고, 패밀리 전체가 공유하는 카드 표면으로 감싸집니다. 대시보드 행의 가장 작은 단위이므로 조용하게 유지됩니다. `plain` 카드는 레이블 옆 색 점으로 상태를 알리며 텍스트 색은 절대 바꾸지 않습니다.

네 가지 형태가 이 표면을 공유하며 숫자를 제시하는 방식만 다릅니다. `plain`(기본값, 텍스트 중심), `chip`(값과 레이블 옆에 톤이 입혀진 아이콘 칩), `ring`(값이 안에 들어간 단일 사용률 링), `bar`(레이블 + 값 행 아래의 톤 색 진행 막대)입니다. 개수에는 `plain`을, 숫자가 알려진 최댓값 대비 비율일 때는 `ring`이나 `bar`를, 아이콘 행을 한눈에 읽어야 할 때는 `chip`을 사용하십시오.

- 시계열은 통계 셀이 아니라 차트입니다. `BarChart` / `TrendChart`는 데이터의 모양을 그리며, 통계 카드는 숫자 하나를 말할 뿐입니다.
- 숫자 없는 상태 표시등은 `StatusPill`이고, 제목·본문·바닥이 있는 카드는 `SectionCard`입니다.
- Rust 형태인 `StatCard`는 같은 컴포넌트입니다. 클래스, 시트, 톤 팔레트가 모두 같습니다. 문서화된 차이는 "두 형태의 차이" 절에 정리되어 있습니다.

## 임포트

```tsx
import { HkStatCard, type StatTone, type StatVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatCard, StatTone, StatVariant
use hikari_components::prelude::*; // StatCardProps, MdiIcon, rsx!, VNode
```

`HkStatCard`는 `defineComponent`이며 그 모듈은 `statToneColor` 헬퍼와 `StatTone` / `StatVariant` 타입 별칭도 내보냅니다. 배럴은 이 컴포넌트를 `HkStatCard`와 레거시 별칭 `HStatCard` 두 이름으로 재내보내고, 두 타입 별칭을 `StatTone` / `StatVariant`로 재내보냅니다. Rust 형태는 일반 함수 `StatCard(StatCardProps { … })`입니다. `StatTone`과 `StatVariant`는 크레이트 루트에 있고 **프렐류드에는 없으므로**, 이를 이름으로 쓰는 호스트는 `hikari_components::*`에서 임포트해야 합니다(위 블록이 그렇게 합니다).

## 네 가지 형태

`variant`가 형태를 고르며 카드의 다른 부분은 바뀌지 않습니다. `plain`은 `.hk-stat-card-head` 행(레이블 + 점)을 렌더링한 뒤 값, 그다음 힌트를 렌더링합니다. `chip`은 선택 사항인 아이콘 칩, 값 + 레이블 스택, 선택 사항인 `aside` 슬롯을 담은 `.hk-stat-card-chip-body`를 렌더링합니다. `ring`은 104px에 7px 두께로 고정된 `HkGaugeRing`을 값(과 `unit`)을 가운데 두고 렌더링하고, 이어서 아이콘을 13px로 담을 수 있는 레이블 행을 렌더링합니다. `bar`는 레이블 + 값 머리 행 아래에 크기 `xs`의 `HkProgressBar`를 한 세그먼트 폭으로 렌더링합니다.

`tone`은 네 형태가 공유하며 기본값은 `muted`입니다. 팔레트는 `statToneColor(tone)`으로 내보내지므로, 형제 크롬이 매핑을 다시 선언하지 않고 카드와 정확히 같은 색을 쓸 수 있습니다. Rust 대응물은 `StatTone::color()`이며 여섯 값이 동일합니다.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import { Cpu, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "460px" };

export default () => (
  <div style={frame}>
    <HkStatCard label="Hub health" value="2/2" tone="success" hint="entelecheia / arona" />
    <HkStatCard variant="chip" icon={Server} tone="info" label="Running" value={3} />
    <HkStatCard variant="ring" tone="success" pct={37.5} value="38%" unit="cores" icon={Cpu} label="Cores" hint="12 / 32 · monthly" />
    <HkStatCard variant="bar" tone="warning" pct={72} label="Storage" value="72%" hint="47 / 65 GB" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:460px",
        StatCard { label: "Hub health".to_string(), value: "2/2".to_string(), tone: StatTone::Success, hint: Some("entelecheia / arona".to_string()) }
        StatCard { variant: StatVariant::Chip, icon: Some(MdiIcon::Check), tone: StatTone::Info, label: "Running".to_string(), value: "3".to_string() }
        StatCard { variant: StatVariant::Ring, tone: StatTone::Success, pct: Some(37.5), value: "38%".to_string(), unit: Some("cores".to_string()), icon: Some(MdiIcon::Check), label: "Cores".to_string(), hint: Some("12 / 32 · monthly".to_string()) }
        StatCard { variant: StatVariant::Bar, tone: StatTone::Warning, pct: Some(72.0), label: "Storage".to_string(), value: "72%".to_string(), hint: Some("47 / 65 GB".to_string()) }
    }
}
```

 두 카드는 같은 네 형태이지만, **아이콘에서 두 런타임이 갈립니다**. Vue는 컴포넌트 참조를 받고(`icon={Server}`, `chip`에서는 16px, `ring`에서는 13px로 렌더링), 미러는 타입이 지정된 `Option<MdiIcon>`을 받습니다. 두 아이콘 집합은 겹치는 부분이 많지 않습니다. 팩된 lucide 집합에는 `server`나 `hard-drive` 글리프가 없어서, 위의 Rust 카드는 TSX 카드가 서버와 CPU를 쓰는 자리에 체크 표시를 사용합니다. Rust 아이콘은 `MdiIcon` 이름 목록에서 고르십시오(각 이름은 lucide 글리프 하나를 그리는 Display 문자열입니다). Vue 쪽에서 쓰던 lucide 이름을 그대로 옮겨오지 마십시오.

## 값, 백분율과 힌트 행

`value`는 Vue 쪽에서 `String | Number`이고 미러에서는 일반 `String`입니다. 카드는 이 값을 절대 서식화하지 않으므로 천 단위 구분자나 단위를 원하는 호스트는 문자열에 직접 넣어야 합니다. `pct`는 `ring`과 `bar`에만 쓰이며 `clampPct`(미러에서는 `stat_clamp_pct`)로 **0–100으로 클램프**됩니다. `null` / `undefined`는 0으로 클램프되므로, `pct` 없는 막대는 사라지는 대신 빈 트랙으로 렌더링됩니다.

`hint`는 값 아래의 상세 행입니다. `.hk-stat-card-hint`로 렌더링되고 요소의 `title`이 되며, 양쪽이 지키는 예외가 하나 있습니다. `chip`에서는 힌트에 `title` 속성이 **없고**(브라우저 툴팁이 보이는 행을 반복하지 않도록), `ring`과 `bar`는 자체 상세 수정자 클래스(`hk-stat-card-ring-detail`, `hk-stat-card-bar-detail`)를 덧붙입니다. `hint`가 없으면 힌트 노드 자체를 렌더링하지 않습니다.

```hikari tsx
import { HkStatCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "340px" };

export default () => (
  <div style={frame}>
    <HkStatCard variant="bar" label="Memory" value="84%" pct={84} tone="error" hint="13.4 / 16 GB" />
    <HkStatCard variant="bar" label="Queue" value="0" pct={0} tone="muted" hint="idle" />
    <HkStatCard variant="bar" label="Disk" value="over" pct={140} tone="warning" hint="clamped to 100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:340px",
        StatCard { variant: StatVariant::Bar, label: "Memory".to_string(), value: "84%".to_string(), pct: Some(84.0), tone: StatTone::Error, hint: Some("13.4 / 16 GB".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Queue".to_string(), value: "0".to_string(), pct: Some(0.0), tone: StatTone::Muted, hint: Some("idle".to_string()) }
        StatCard { variant: StatVariant::Bar, label: "Disk".to_string(), value: "over".to_string(), pct: Some(140.0), tone: StatTone::Warning, hint: Some("clamped to 100%".to_string()) }
    }
}
```

세 번째 막대는 클램프를 눈에 보이게 한 것입니다. `pct: 140`은 트랙을 가득 채우며, `-5`가 빈 트랙을 채우는 것과 정확히 같습니다. 여기서 `hint`는 *자유 텍스트*이며 `pct`에서 파생되지 않습니다. 그래서 힌트가 "72%"라고 하면서 `pct`가 40인 카드는 40% 막대를 그립니다. 호스트 쪽에서 둘을 맞춰 두십시오. 카드는 맞춰 주지 않습니다.

## 슬롯, 드릴스루와 클릭 가능한 카드

세 개의 Vue 슬롯이 카드를 장식하며 미러는 같은 셋을 `Option<Element>` prop으로 받습니다. `aside`는 chip 전용으로 값 스택 옆의 뒤따르는 요소이며 tier 배지나 델타에 씁니다. `footer`는 모든 변형에서 힌트 아래의 자유 행입니다. `action`은 힌트 행의 뒤쪽 가장자리, 즉 카드의 오른쪽 아래 모서리에 고정되는 모서리 어포던스로 보통 아이콘 버튼입니다. `action` 슬롯은 `.hk-stat-card-action`으로 감싸지고 그 클릭 핸들러가 `stopPropagation`을 호출하므로, 동작 버튼이 `clickable` 카드의 클릭을 두 번 발생시키지 않습니다.

`clickable`은 카드 전체를 버튼으로 만듭니다. 루트에 `role="button"`과 `tabindex="0"`이 붙고, 클릭하면 `click`이 발생하며, 카드 자체에서 Enter / Space를 누르면 `preventDefault` 후 같은 이벤트가 발생합니다. 카드 **안의** 포커스 가능한 요소에서 버블링된 키 이벤트는 무시됩니다(`e.target !== e.currentTarget`). 그래서 `aside` 버튼을 드릴스루 없이 활성화할 수 있습니다.

```hikari tsx
import { HkStatCard, HkIconButton } from "@celestia-island/hikari";
import { MoreHorizontal } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px" };

export default () => (
  <div style={frame}>
    <HkStatCard
      label="Deploys today"
      value={17}
      tone="info"
      hint="last 12:04"
      clickable
      onClick={() => { void 0; }}
    >
      {{
        action: () => (
          <HkIconButton size={24} variant="ghost" aria-label="Customize card">
            {{ icon: () => <MoreHorizontal size={14} /> }}
          </HkIconButton>
        ),
        footer: () => <span>+3 vs. yesterday</span>,
      }}
    </HkStatCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:300px",
        StatCard {
            label: "Deploys today".to_string(),
            value: "17".to_string(),
            tone: StatTone::Info,
            hint: Some("last 12:04".to_string()),
            clickable: true,
            action: Some(rsx! {
                button { "⋯" }
            }),
            footer: Some(rsx! {
                span { "+3 vs. yesterday" }
            }),
        }
    }
}
```

Rust 카드는 **`role="button"`, `tabindex="0"`, 그리고 `aria-label` 없이 렌더링**되며, 이는 설계 선택이 아니라 결함입니다. 그 버튼의 접근 가능한 이름은 카드 안에 들어간 모든 텍스트이므로, 스크린 리더는 레이블·값·힌트를 이어서 낭독하고 카드가 *무엇을* 하는지는 전혀 말해 주지 않습니다. Vue도 같은 결함이 있습니다. 역시 `aria-label`도 `aria-labelledby`도 설정하지 않습니다. 그러므로 "클릭 가능한 카드"는 호스트가 이름을 공급해야 하는 컨트롤로 취급하고, 접근성 절을 참조하십시오.

이 페이지의 더 작은 델타 두 가지입니다.

- `padding`은 카드에 `--hk-pad` 사용자 지정 속성 하나를 기록하므로 공유 인셋을 카드별로 재정의할 수 있습니다(Vue: `none` / `xs` / `sm` / `md` / `lg`, 미설정 시 기존 인셋 유지). 미러에도 같은 prop이 있지만 타입이 `HkPad`이고, 이는 `hikari_components::utils`의 열거형이며 크레이트 루트나 프렐류드에서 재내보내지 **않습니다**. 따라서 미러의 `padding`은 `let` 수준 임포트를 쓰거나 자체 타입 사본에 의존하는 호스트에서만 접근할 수 있습니다.
- **[D]** Vue의 `action` 슬롯은 호스트가 넘길 때만 존재하며, `action`이 없으면 힌트는 맨 몸으로 렌더링됩니다. 미러는 `action`이 `Some`일 때만 힌트를 `.hk-stat-card-foot[data-has-action]`으로 감싸고, Vue와 달리 `action`은 있지만 `hint`는 없을 때도 그 foot 래퍼를 내보냅니다. 따라서 두 DOM은 두 슬롯이 모두 채워지거나 모두 비어 있을 때 일치하고, 그 경계 경우에서만 다릅니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `variant` | `String as PropType<StatVariant>` | `"plain"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `label` | `String` | — | ✓ |
| `value` | `[String, Number]` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"muted"` | — |
| `hint` | `String` | `undefined` | — |
| `clickable` | `Boolean` | `false` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `pct` | `Number` | `undefined` | — |
| `unit` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**속성** — `StatCard`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `variant` | `StatVariant` | `StatVariant::Plain` | — |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`). |
| `label` | `String` | `""` | — |
| `value` | `String` | `""` | The headline value (Vue: <code>string &#124; number</code>). |
| `tone` | `StatTone` | `StatTone::Muted` | — |
| `hint` | `Option<String>` | `None` | — |
| `clickable` | `bool` | `false` | Whole-card click (drill-through). |
| `icon` | `Option<MdiIcon>` | `None` | chip/ring: the leading glyph (Vue passes a component). |
| `pct` | `Option<f64>` | `None` | ring/bar: gauge percentage (clamped to 0–100). |
| `unit` | `Option<String>` | `None` | ring: the unit rendered inside the ring under the value. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a clickable card (click or Enter/Space). |
| `action` | `Option<Element>` | `None` | The `action` slot: a corner affordance in the hint row. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: free-form row under the hint. |
| `aside` | `Option<Element>` | `None` | The `aside` slot (chip variant only). |

<!-- api:end -->

## 접근성

- 모든 카드는 랜드마크가 아니라 **텍스트 묶음**입니다. 레이블은 `<span>`, 값은 `<div>`이고 어떤 수준의 제목도 없습니다. 그래서 카드 열 장으로 된 그리드는 개요 항목을 추가하지 않습니다. 그리드를 영역으로 탐색해야 한다면 호스트가 이름 있는 `section`으로 감싸야 합니다.
- 상태 신호는 `aria-hidden="true"`인 색 점이며 톤(`success` / `warning` / `error` …)은 **어디에서도 낭독되지 않습니다**. 톤이 의미를 담는 카드는 그 의미를 레이블이나 힌트에 넣어야 합니다("허브 상태 — 성능 저하"). 그렇지 않으면 스크린 리더 사용자는 중립적인 "2/2"를 읽게 됩니다.
- chip과 ring의 아이콘은 양쪽 모두 장식용입니다(감싸는 span에 `aria-hidden="true"`). 따라서 아이콘이 무언가의 접근 가능한 이름이 되는 일은 없습니다.
- `clickable`은 루트를 `tabindex="0"`이 붙은 `role="button"`으로 만듭니다. Enter와 Space로 활성화되며, 중첩된 포커스 가능 요소 안에서 누른 키는 그 요소에 맡깁니다. **두 구현 모두 버튼에 이름을 붙이지 않습니다.** 루트에 `aria-label`도 `aria-labelledby`도 `aria-describedby`도 없으므로 계산된 이름은 카드의 모든 텍스트를 이어 붙인 것이 됩니다. 카드의 레이블과 값이 동작으로 읽히지 않는다면("오늘 배포 17 마지막 12:04") 문장을 완성해 주는 `footer`나 `hint`를 넘기십시오. 라이브러리 내부에서는 이 문제를 고칠 수 없습니다.
- `action` 슬롯의 래퍼는 클릭 전파를 막지만 그 자체가 포커스 대상은 아닙니다. 호스트가 그 안에 넣는 버튼은 자기 이름을 지니며, 그 버튼은 클릭 가능한 카드에서 카드 활성화와 겸하지 않는 유일한 부분입니다.
- `hint`는 `title`을 겸하므로 포인터 호버로는 도달할 수 있지만 키보드 포커스로는 도달할 수 없습니다. `plain` / `ring` / `bar`에서는 같은 텍스트가 화면에도 보이므로 모두에게 이용 가능합니다. `chip`에서는 힌트에 `title`이 없으며, 이는 의도된 것이고 텍스트가 화면에 있으므로 손해도 없습니다.

## 관련 컴포넌트

- [Tabs](./tabs.md) — 통계 그리드를 보통 필터링하는 스트립이며, 대시보드 머리에서 이 셀들과 짝을 이루는 필 크롬입니다.
