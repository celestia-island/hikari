---
title: 모델 카드
icon: bot
component:
  layer: layer3
  group: onboarding-system
  order: 330
  vue: HkModelCard
---

# ModelCard 모델 카드

`HkModelCard`는 티어로 묶인 모델 그리드를 위한 밀집 모델 카드입니다. 네 개의 레인을 가진 프레젠테이션 셸입니다: 선두의 정체성 레인(`title` 슬롯), 선택적 액션 레인(`actions`), 선택적 캡션(`caption`, 보통 병합된 카드가 어느 제공자에서 왔는지), 선택적 푸터(`footer`, 사용량과 기능 힌트)입니다. 기능 티어는 세 가지 색 중 하나의 안쪽 선두 스트라이프로 카드에 실리며, 카드가 해석하는 유일한 정보입니다.

- 모델 명단이 그리드로 표시되고 각 항목이 자체 컨트롤 — 대표적으로 서빙 스위치 — 을 가질 때 사용하십시오. 카드는 비켜 있습니다: 프레임, 강조색, 호버를 소유할 뿐 콘텐츠는 소유하지 않습니다.
- `disabled`는 카드를 흐리게 하고 강조색을 없애지만 **의도적으로 컨트롤을 계속 조작 가능하게 둡니다**. 카드 안의 서빙 스위치가 바로 그 비활성화를 푸는 수단이기 때문입니다. `pointer-events: none`이 아닙니다.
- 자체 전체 페이지 상세를 가지는 모델은 [PageHeader](./page-header.md)와 그 페이지가 소유하는 본문이며, 단일 모델의 사용량 비중은 [GaugeRing](./gauge-ring.md)입니다.

## 임포트

```tsx
import { HkModelCard, type ModelCardTier } from "@celestia-island/hikari";
```

`HkModelCard`에는 **Rust 대응물이 없습니다** — 크레이트에서 `ModelCard` 함수를 grep해 보면 하나도 없습니다 — 따라서 아래 세 섹션은 TSX 펜스일 뿐입니다.

## 티어 스트라이프와 네 개의 레인

`tier`는 `deep`, `normal`, `basic` 중 하나이며 `--hk-model-card-accent`만 구동합니다. 선두 가장자리를 따라 안쪽으로 들어간 2px 스트라이프로, 순서대로 primary, success, 그리고 차분한 45% 워시입니다. 생략하면 스트라이프가 전혀 그려지지 않습니다 — 티어 없는 카드는 값이 빠진 것이 아니라 정당한 상태입니다. 명단 쪽의 수용 기준은 호스트의 몫입니다(예를 들어 `HkUsageFlow`의 명단은 전혀 다른 형태입니다).

레인은 모두 슬롯이며, 각각 아무것도 렌더링하지 않으면 사라집니다: `actions`는 제목 오른쪽, `caption`은 상단 행 아래, `footer`는 맨 아래입니다. 제목만 있는 카드는 제목만 있는 카드이며, 빈 띠는 없습니다.

```hikari tsx
import { HkModelCard, HkTag, type ModelCardTier } from "@celestia-island/hikari";

const tiers: { tier: ModelCardTier; name: string; caption: string; footer: string }[] = [
  { tier: "deep", name: "opus", caption: "edge-eu · merged", footer: "200k context · vision" },
  { tier: "normal", name: "sonnet", caption: "edge-us", footer: "200k context" },
  { tier: "basic", name: "haiku", caption: "edge-apac", footer: "32k context" },
];

export default () => (
  <div style={{ display: "grid", gap: "8px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: "640px" }}>
    {tiers.map((entry) => (
      <HkModelCard
        key={entry.name}
        tier={entry.tier}
        v-slots={{
          title: () => <strong style={{ fontFamily: "var(--font-mono, monospace)" }}>{entry.name}</strong>,
          actions: () => <HkTag size="sm">{entry.tier}</HkTag>,
          caption: () => <span style={{ fontSize: "12px" }}>{entry.caption}</span>,
          footer: () => <span style={{ fontSize: "12px" }}>{entry.footer}</span>,
        }}
      />
    ))}
  </div>
);
```

## 비활성화, 호버, 상호작용

세 개의 플래그가 카드의 *외형*을 바꾸고, 하나가 카드가 *주장하는 것*을 바꿉니다:

- `hoverable`(기본값 `true`)은 호버 시 테두리 색만 바꿉니다. 카드는 절대 변형되지 않으므로 호버가 이웃을 밀어내거나 그리드를 재배치하는 일은 없습니다 — 이는 실수로 빠뜨린 것이 아니라 기록된 제품 결정입니다.
- `disabled`는 카드를 흐리게 하고(`opacity: 0.5`) 강조색을 제거하며 `data-hoverable`과 `data-interactive`를 모두 지우지만, 포인터는 그대로 둡니다.
- `interactive`는 클릭 가능한 표현을 추가합니다: `cursor: pointer`, `user-select: none`, `:focus-visible` 아웃라인입니다. role도, tabindex도, 키 처리가 **아니므로** — 카드는 `div`로 남습니다 — 상호작용 카드는 호스트가 배선해야만 접근하고 조작할 수 있습니다.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";

const cell = { display: "grid", gap: "8px", width: "220px" } as const;

export default () => (
  <div style={{ display: "flex", gap: "12px" }}>
    <div style={cell}>
      <HkModelCard
        tier="deep"
        v-slots={{ title: () => <strong>serving</strong> }}
      />
      <span style={{ fontSize: "12px" }}>default</span>
    </div>
    <div style={cell}>
      <HkModelCard tier="deep" disabled v-slots={{ title: () => <strong>paused</strong> }} />
      <span style={{ fontSize: "12px" }}>disabled</span>
    </div>
    <div style={cell}>
      <HkModelCard
        tier="normal"
        hoverable={false}
        v-slots={{ title: () => <strong>pinned</strong> }}
      />
      <span style={{ fontSize: "12px" }}>hoverable=false</span>
    </div>
  </div>
);
```

## 클릭 이벤트, 그리고 `interactive`가 표현에 그치는 이유

`HkModelCard`는 emit을 정확히 하나 선언합니다: `click`이며, `interactive` 설정 여부와 관계없이 **모든** 누름에서 발생합니다 — 이 플래그는 커서, 선택 동작, 포커스 링만 바꿉니다. 이벤트는 원시 `MouseEvent`를 실으므로, 클릭으로 상태를 순환하는 호스트는 의미(그리고 접근성 배선)를 자기 쪽에 유지합니다.

이는 해당 prop의 문서 자체에 적혀 있으며 문자 그대로 받아들일 가치가 있습니다: role이 없는 `interactive` 카드는 버튼이 아닙니다. 안전한 형태는 (a) `actions` 슬롯에 실제 컨트롤을 두고 `interactive`는 끄거나, (b) 둘러싼 호스트에 실제 버튼을 주고 카드는 장식으로 두는 것입니다. `interactive`를 그 어느 쪽의 대체물로 쓰지 마십시오.

```hikari tsx
import { HkModelCard } from "@celestia-island/hikari";
import { ref } from "vue";

const order = ["serving", "draining", "paused"];
const state = ref(0);

export default () => (
  <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "420px" }}>
    <div style={{ flex: "1 1 auto" }}>
      <HkModelCard
        tier="normal"
        interactive
        onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
        v-slots={{
          title: () => <strong>sonnet</strong>,
          caption: () => <span style={{ fontSize: "12px" }}>{order[state.value]}</span>,
        }}
      />
    </div>
    <button
      type="button"
      onClick={() => { state.value = ((state.value ?? 0) + 1) % order.length; }}
    >
      Cycle state
    </button>
  </div>
);
```

위에서 눌린 카드와 버튼은 같은 `ref`를 설정하지만, 키보드로 조작할 수 있는 것은 버튼뿐입니다. 이것이 이 플래그에 대한 정직한 시연입니다: `interactive`는 커서와 링을 주고, 실제 컨트롤이 상호작용을 줍니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `tier` | `String as PropType<ModelCardTier>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `hoverable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `click` | `MouseEvent` |

<!-- api:end -->

## 접근성

- 카드는 `interactive`를 포함한 모든 모드에서 role도, 이름도, tabindex도 없는 `div`를 렌더링합니다. 슬롯 안의 텍스트 외에는 아무것도 안내되지 않습니다.
- `data-interactive`는 `:focus-visible` 아웃라인을 제공하지만, 카드에 포커스를 주는 코드 경로는 없습니다 — 호스트가 엘리먼트를 직접 포커스 가능하게 만들 때만 아웃라인이 나타납니다.
- `disabled`는 시각적 상태입니다(`data-disabled`, 불투명도, 강조색 없음). 어떤 것에도 `aria-disabled`를 설정하지 않으므로 보조 기술은 모델이 꺼져 있다는 것을 모릅니다. 같은 이유로 보이는 캡션에 “일시 중지됨”처럼 말로 밝혀야 합니다.
- 티어 스트라이프는 `deep`, `normal`, `basic` 사이의 유일한 차이입니다 — 색상만의 채널입니다. 그 구분이 핵심이라면 슬롯에서 티어를 텍스트로 드러내십시오.
- 카드의 클릭 핸들러는 표면 전체에서 발생하므로, `actions` 슬롯에 실제 `<button>`을 둔 호스트는 겹치는 히트 영역 두 개를 갖게 됩니다. 버튼에서 전파를 멈추거나 `interactive`를 생략하십시오.

## 관련 컴포넌트

- [GaugeRing](./gauge-ring.md) — 카드의 푸터가 암시하는 “할당량 중 얼마”가 질문일 때, 이런 카드의 명단 옆에 어울리는 모델별 수치입니다.
