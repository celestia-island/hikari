---
title: 탭
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs 탭

`HkTabs`는 이 라이브러리의 유일한 필 스트립이며 두 가지 모드로 동작합니다. `variant="pill"`(기본값)은 탭 스트립입니다: `tablist` / `tab` / `aria-selected` 의미, 스트립 아래의 선택적인 패널, 미끄러지는 표시자, 단일 선택 스트립에서의 완전한 방향키 탐색을 갖습니다. `variant="segmented"`는 같은 외곽을 상호 배타적 옵션 선택기로 쓰는 것입니다: `radiogroup` / `radio` / `aria-checked`, 패널 없음, 그리고 스트립이 자기 행을 채우게 하는 `block` 추가 옵션입니다.

- 옵션이 하나의 콘텐츠 영역의 동료이고 화면에 정확히 한 영역만 켜져 있을 때는 `pill`을, 선택이 폼 값(필터, 단위, 밀도)이고 그 아래에 아무것도 드러나지 않을 때는 `segmented`를 쓰십시오.
- Rust 형태인 `SegmentedTabs`는 **segmented 변형만** 미러합니다. 그것은 렌더링 부분집합이지 필 스트립의 두 번째 구현이 아닙니다. 그 차이가 아래 두 번째 절의 주제입니다.
- 폐기된 Rust `Tabs`는 이 페이지와 이름을 공유하는 전혀 다른 컴포넌트입니다. [Tabs (Rust)](./tabs-rust.md)를 보십시오. 좁은 화면에서 한 행으로 접히는 스트립은 [AdaptiveTabs](./adaptive-tabs.md)입니다.

## 임포트

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

Rust 형태는 일반 함수, `SegmentedTabs(SegmentedTabsProps { … })`입니다. Vue의 `tabs` 배열은 그곳에서 `items`이고(`key` / `label` / `attrs` / `disabled`의 `Vec<SegmentedTabOption>`), `modelValue`는 `active_key`입니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. `active_key`는 `""`로 기본값이 잡히고(어느 옵션에도 맞지 않습니다), `aria_label` / `class`는 빈 문자열입니다.

## 옵션, 선택, 두 모드

옵션은 `{ key, label }`에 선택적인 장식을 더한 것입니다: `icon`(레이블 앞의 vnode), `badge`(개수 표식, 아래에서 설명합니다), `disabled`, `span`(블록 스트립 전용), `actions`(옵션에 붙는 호버로 드러나는 버튼), `contextMenu`(오른쪽 클릭 / 길게 누르기 바인딩)입니다.

키는 고유해야 하며 `$indicator`나 `$merged`가 되어서는 안 됩니다. `HkTabs`는 중복 키의 첫 번째 발생을 유지하고 나머지를 버리므로, 인덱스에서 파생되는 모든 기능(표시자, 키보드 걷기, 병합된 구간)이 하나의 옵션 리스트와 일관되게 유지됩니다.

선택은 `modelValue`로 제어됩니다. 누르면 누른 키와 함께 `update:modelValue`가 발생하고 컴포넌트는 선택을 스스로 바꾸지 않으므로 호스트가 값을 되씁니다. 이미 활성인 옵션을 다시 누르면 아무것도 발생하지 않습니다(그 옵션이 `actions`를 나를 때는 예외입니다. "Attached actions"를 보십시오). `variant="pill"`은 패널을 렌더링하고, `variant="segmented"`는 `renderPanels`가 무엇을 말하든 결코 렌더링하지 않습니다.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

위의 두 형태는 같은 것의 두 렌더링이 **아닙니다**. Vue 쪽은 패널 영역을 그리고(`renderPanels`가 기본으로 켜져 있습니다), Rust 쪽은 스트립만 그리므로, 첫 카드의 Rust 미리보기는 세그먼트 스트립을 보여 주는 반면 TSX 미리보기는 스트립과 그 패널을 함께 보여 줍니다.

## Rust 부분집합과 호스트에 맡기는 것

`SegmentedTabs`는 `HkTabs`가 segmented 모드에서 **측정 단계 이전에** 렌더링하는 DOM을 정확히 그대로 내보냅니다. 루트 `.hk-tabs[data-variant="segmented"]`(Vue 렌더가 찍는 리터럴 `data-tauri-drag-region="false"` 포함), `.hk-tabs-list[role="radiogroup"]` 트랙, 그 미끄러지는 표시자 노드(런타임이 측정할 때까지 시트가 투명하게 유지하도록 `data-ready`가 없습니다), 그리고 `aria-checked`, `data-active`, `data-key`, 로빙 tabindex를 나르는 `role="radio"` 트리거입니다.

의도적으로 **나르지 않는** 것은 다음과 같습니다:

- **필 변형 없음.** `tablist` / `tabpanel` 의미의 Rust 형태도, `renderPanels`도, 패널 슬롯들도, `mergeKeys` / `#merged` 셀도 없습니다. 패널이 있는 탭 스트립이 필요한 Rust 페이지는 드러남을 직접 만들거나 Vue 컴포넌트를 씁니다.
- **스트립 수준 컨트롤 없음.** `disabled`(스트립 전체 플래그), `block`(`data-block` / 슬롯 단위 분배), `startAction` / `endAction`, `scrollable`, `scrollbar`, 옵션별 `icon` / `badge` / `span` / `actions` / `contextMenu`에는 대응물이 없습니다. 비활성 옵션은 옵션별로 표현하며(`SegmentedTabOption::disabled`), 미러는 이것을 실제로 존중합니다.
- **키보드 없음.** Vue 스트립은 `role="radio"` 버튼에 네이티브 동작이 없기 때문에 방향키와 Home, End를 스스로 소유합니다. 정적 노드는 그 동작을 하나도 배포하지 않습니다. 다만 **tabindex 계약**은 미러됩니다. 활성 옵션은 `tabindex`를 가지지 않고(페이지의 Tab 순서에 들어갑니다) 나머지 트리거는 `-1`이므로, 그룹은 호스트가 방향키를 구현해야 하는 Tab 정지점 하나입니다.

**제어 선택은 전달됩니다.** 각 트리거에는 `on_change` 가 바인드되어 있습니다 — Vue의 `update:modelValue` 자리입니다. 탐색 가능한(비활성화되지 않은) 옵션을 활성화하면 그 `key`가 발행되고, `active_key`는 호스트의 소유입니다. 다시 써서 선택을 옮기십시오. 활성 옵션을 다시 눌러도 아무것도 발행되지 않습니다(Vue는 재입력 emit을 무조건 억제합니다. 이 미러도 그대로 따릅니다 — 같은 값의 제어 쓰기 되돌림은 무해하지만 무의미합니다). 비활성 옵션은 아무것도 발행하지 않으며, 핸들러가 바인드되지 않았을 때 노드의 렌더링은 이전과 그대로입니다.

통과 속성(passthrough)은 마지막 지점을 위한 탈출구입니다. `SegmentedTabOption::attrs`는 `("name", "value")` 쌍을 그 트리거에 그대로 기록하며, 미러 자체 속성 **뒤**에 쓰므로 호스트의 `data-pane`, `aria-controls`, `hx-*` 훅이 조용히 덮어써질 수 없습니다.

**[D]** tabindex 계약 안의 동작상 차이 하나입니다. `active_key`가 어떤 **내비게이션 가능한** 옵션에도 맞지 않을 때(아예 맞지 않거나, 맞은 옵션이 비활성일 때) Vue는 첫 내비게이션 가능 트리거를 Tab 정지점으로 표시하고 미러도 그렇게 합니다. 선택이 낡았다는 이유만으로 라디오 그룹이 키보드로 도달 불가능해지는 일은 결코 없습니다.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block`은 Vue 전용입니다. TSX 스트립은 320px 프레임을 채우고, Rust 스트립은 같은 프레임 안에서 콘텐츠 크기입니다. 낡은 값의 두 번째 스트립은 두 형태에서 동일합니다. 폴백 Tab 정지점은 미러의 유일한 키보드 *상태* 조각이며, 스냅샷에 속성으로 기록됩니다.

## 배지, 붙는 동작, 끝 동작

`badge`는 트리거의 레이블에 `HkCornerBadge`를 매답니다: `{ count, max?, placement?, variant?, offset?, label? }`입니다. 0도 보이는 채로 남는데, 탭 개수는 알림 소음이 아니라 존재 정보이기 때문입니다. `placement`는 모서리 오버레이가 아니라 기본값이 `right`(레이블 옆, 수직 가운데)입니다. 탭은 버튼 그룹의 구성원이기 때문입니다. 표식에 `label`("3 changes")을 주십시오. 그것이 없으면 표식은 `aria-hidden` 장식이고 개수는 어디에서도 알려지지 않습니다.

`actions`는 트리거 옆에 버튼을 둡니다. `.hk-tabs-cell` 래퍼 안에서 트리거의 **형제**로 렌더링되고(버튼은 버튼을 중첩할 수 없습니다), 호버나 focus-within 시 드러나며, 선택에 결코 영향을 주지 않습니다. 각 동작은 `key`와 `label`이 필요하고, 누르면 그 `onSelect`가 호출됩니다. 터치에는 호버가 없으므로 옵션의 `contextMenu` 바인딩과 짝지으십시오. 활성 옵션을 다시 누르면 그 보조 요소가 열리고 닫히는데, 이것이 탭 경로입니다. 동작은 옵션이 `#merged` 셀로 병합되는 동안 무시됩니다.

`startAction` / `endAction`은 인라인 양 끝, 스크롤 뷰포트 밖에 삐져나온 아이콘 버튼이며 호버나 탭으로 드러납니다. 누르면 `"start"` 또는 `"end"`와 함께 `action`이 발생합니다. 기본 글리프는 플러스이고 레이블은 "Add tab"으로 폴백합니다.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

레이블 달린 두 트리거의 배지와 끝 동작은 Vue 전용 상태(`HkCornerBadge`, `HkHoverRevealAction`)입니다. Rust 미러에는 둘 다 없으므로 같은 스트립이 그곳에서는 맨 레이블 셋으로 렌더링됩니다.

## 패널, 스크롤, 상호작용 표면

`pill`은 활성 탭의 패널을 활성 키로 키가 붙은 `.hk-tabs-panels` 영역에 렌더링합니다. 떠나는 패널은 하나의 그리드 셀 안에서 크로스페이드되고 컨테이너의 높이는 들어오는 패널의 자연 크기를 따라갑니다. 옵션의 패널은 **키 이름의 슬롯**(`slots[tab.key]`)이므로 타입이 붙는 형태는 `v-slots={{ preview: () => … }}`입니다. `segmented` 스트립은 패널을 전혀 렌더링하지 않으며, 활성 키가 병합되면 패널 영역 전체가 빠집니다.

스트립은 기본적으로 가로 스크롤러(`scrollable`)로 감싸집니다. 옵션이 들어맞는 동안에는 가운데에 머물고(`block` 아래에서는 행을 채우고), 폭이 모자라면 스트립이 페이지 바의 오버플로 동작을 띕니다. 가장자리 페이드가 숨은 옵션을 암시하고, 스와이프나 휠로 거기에 닿으며, 선택이 바뀌면 활성 옵션이 보이도록 스크롤됩니다. `scrollbar`는 드래그 편의를 원하는 호스트를 위한 오버레이 스크롤바를 옵트인합니다.

키보드 탐색은 트랙의 몫입니다. Arrow Right / Arrow Down과 Arrow Left / Arrow Up은 순환하며 선택을 옮기고, Home과 End는 첫 번째와 마지막 내비게이션 가능 옵션으로 점프하며, 비활성 옵션과 병합되어 사라진 옵션은 건너뛰고, **선택이 포커스를 따라갑니다**. `#merged` 셀 자체의 상호작용 콘텐츠 안에서 누른 키는 그대로 둡니다. `ariaLabel`은 트랙의 이름을 붙입니다(tablist나 radiogroup의 `aria-label`).

아래 예제는 상호작용하는 쪽입니다. 선택을 `ref`에 두고 두 패널을 모두 보여 주므로, 미리보기에서 탭을 바꾸면 표시자와 패널 영역이 둘 다 바뀝니다. Rust 형태에는 이것을 위한 스냅샷이 없습니다. Rust 예제는 선언적이고, 이 스트립은 누름으로 구동됩니다.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**속성** — `SegmentedTabs`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 두 모드는 의도적으로 다른 것을 알립니다. `pill`은 트리거가 `aria-selected`를 가진 `tab`이고 그 아래 패널이 `tabpanel`인 `tablist`이며, `segmented`는 트리거가 `aria-checked`를 가진 `radio`인 `radiogroup`입니다. 두 트랙 모두 `ariaLabel`에서 접근 가능한 이름을 얻습니다. 이름이 붙은 팝오버 안의 이름 없는 radiogroup이 바로 그 레이블이 막으려는 것이므로, 스트립이 홀로 서는 경우에는 언제나 하나 넘기십시오.
- 트랙은 로빙 tabindex를 가집니다. 활성 옵션이 그룹의 단일 Tab 정지점이고 나머지는 `-1`이며 방향키로 도달합니다. 선택이 어떤 내비게이션 가능 옵션에도 맞지 않으면 첫 내비게이션 가능 옵션이 정지점을 대신 취하므로 그룹이 결코 키보드로 도달 불가능하지 않습니다. 비활성 옵션은 `aria-disabled`와 `disabled`이고(Tab 순서와 방향키 탐색에서 건너뜁니다), 스트립 전체의 `disabled`는 모든 트리거를 그 상태에 둡니다.
- 미끄러지는 표시자는 장식입니다. 선택은 이미 `aria-selected` / `aria-checked`로 밝혀져 있으므로 필이 움직이는 것을 보는 데 의존하는 것은 없습니다. `data-ready` 페이드는 마운트 시 툭 튀어나오는 것만 막습니다.
- `label` 없는 `badge`는 `aria-hidden`으로 렌더링되므로 개수가 어디에서도 알려지지 않습니다. 개수를 접근 가능한 이름에 남기려면 `label`("4 unread")을 넘기십시오. 트리거 슬롯(`trigger-<key>`)은 아이콘과 배지를 통째로 대체하므로 그 슬롯은 자체 접근 가능한 이름을 나는 것이 좋습니다.
- 붙는 `actions`는 `aria-label`과 네이티브 `title`을 가진 실제 버튼이지만, 호버나 focus-within에서만 드러납니다. 터치에서 도달 가능한 경로는 옵션의 `contextMenu` 바인딩이나 활성 옵션을 다시 누르는 것입니다.
- `SegmentedTabs`는 같은 역할, 이름, tabindex 계약을 배포하지만 동작이 없습니다. 포커스는 페이지의 Tab 키로만 움직이고, `role="radio"` 의미에서 광고하는 방향키는 호스트가 구현할 몫입니다.

## 관련 컴포넌트

- [Tabs (Rust)](./tabs-rust.md) — 폐기된 Rust `Tabs` / `TabPane`입니다. 같은 이름이지만 다른 컴포넌트이고 Vue 대응물이 없습니다.
- [AdaptiveTabs](./adaptive-tabs.md) — 넘치는 옵션을 스크롤하지 않고 하나의 메뉴 행으로 접는 탭 바입니다.
- [PillToggleGroup](./pill-toggle-group.md) — 하나의 선택이 아니라 다중 선택 토글에 쓰는 같은 필 외곽입니다.
- [MenuPanel](./menu-panel.md) — 스트립의 옵션이 패널이 아니라 메뉴를 열 때 쓰는 메뉴 리스트 컨테이너입니다.
