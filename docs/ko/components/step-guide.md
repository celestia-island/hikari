---
title: 단계 안내
icon: book-open
component:
  layer: layer3
  group: onboarding-system
  order: 340
  vue: HStepGuide
  rust: StepGuide
---

# StepGuide 단계 안내

`HStepGuide`는 큰 삽화가 있는 단계 목록입니다. 하드웨어와 맞닿은 플로우에서 "지금 물리적으로 무엇을 해야 하는가"를 보여 주는 표면입니다. 각 단계는 둥근 카드로, 카드 면에 자기 삽화가 크게 놓이고 그 아래에 짧은 명령형 제목과 한 줄 설명이 오며, 서수는 카드 바깥 모서리에 고정됩니다. `doneIds`에 단계의 id를 넘기면 그 서수가 체크 표시로 바뀌고 카드에 성공 테두리가 붙으므로, 플로우가 진행되는 동안 이 안내는 체크리스트 역할도 겸합니다.

- 단계에 *그림*이 필요할 때 사용하십시오. 케이블을 꽂는 일, 버튼을 누르고 있는 일, 포트를 가리키는 일이 그렇습니다. 삽화가 없는 플로우에는 `HkSteps`와 `HkStepper`가 더 작은 표면입니다.
- 방향은 뷰포트가 아니라 **가용 폭**을 따릅니다. 이 안내는 자체 컨테이너 쿼리 루트이므로, 넓은 호스트는 연속한 단계 사이에 셰브론을 두고 카드를 나란히 배치하며 폭이 모자랄 때만 쌓습니다. `layout="grid"`는 이들을 auto-fill 그리드로 감쌉니다.
- 문서화된 단계는 마법사가 아니라 데이터입니다. 스스로 진행되는 것도, 포커스를 가두는 것도 없습니다.

## 임포트

```tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepGuide, StepGuideItem, StepGuideLayout
use hikari_components::prelude::*; // StepGuideProps, rsx!, VNode
```

Rust 형태는 일반 함수 `StepGuide(StepGuideProps { … })`입니다. Vue 쪽 표기를 보십시오. 배럴은 이 컴포넌트를 `HkStepGuide`가 아니라 **`HStepGuide`**로 내보냅니다. `import { HkStepGuide }`는 현재 `TS2724`이며, 그 뒤의 파일은 `HStepGuide.tsx`입니다. 양쪽 모두 빈 `items` 목록에는 **아무것도 렌더링하지 않습니다**. Vue는 `null`을, 미러는 빈 vnode를 반환하므로 아직 준비되지 않은 안내가 페이지에 틈을 남기지 않습니다. `rsx!` 안에서는 모든 prop을 생략할 수 있고 Vue와 같은 방식으로 기본값을 취합니다.

## 단계, 삽화와 서수

단계는 `{ id, title, description?, icon?, image?, alt? }`입니다. `id`는 안정적인 키이고 `title`은 명령형 행입니다. `description`은 선택 사항이며 **빈 문자열은 양쪽 모두에서 행 자체를 렌더링하지 않습니다**(JS 진릿값이며 의도적으로 미러링했습니다). `icon`과 `image`가 모두 주어지면 `icon`이 이깁니다.

삽화 레인은 의도적으로 관대합니다. `icon`은 컴포넌트(lucide 글리프나 자체 SVG 컴포넌트)이고, `image`는 비트맵이나 스크린샷 URL이며, 둘 다 없으면 삽화 상자가 `aria-hidden`이 됩니다. 텍스트만 있는 단계로 구성된 안내도 유효합니다. 다만 번호가 붙은 카드 목록으로 읽힐 뿐입니다.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";

const items: StepGuideItem[] = [
  { id: "cable", title: "Unplug the board", description: "Leave the SD card in place." },
  { id: "button", title: "Hold the button", description: "Keep it pressed while you reconnect the cable." },
  { id: "write", title: "Write the image", description: "Release once the progress bar starts." },
];

export default () => (
  <div style={{ width: "760px" }}>
    <HStepGuide items={items} title="Flashing a board" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "cable".to_string(),
        title: "Unplug the board".to_string(),
        description: Some("Leave the SD card in place.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "button".to_string(),
        title: "Hold the button".to_string(),
        description: Some("Keep it pressed while you reconnect the cable.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Release once the progress bar starts.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "width:760px",
        StepGuide { items, title: Some("Flashing a board".to_string()) }
    }
}
```

**[D]** Rust의 `title`은 `Option<String>`이고 미러는 빈 제목도 거부하므로, `title: Some("")`과 `None`은 같은 결과를 칠합니다. Vue의 `props.title &&` 가드를 충실히 옮긴 것입니다. `alt`도 같은 규칙을 따릅니다. `None`은 단계의 제목으로 대체되고, `Some("")`는 빈 alt로 남습니다.

## 완료와 체크리스트로서의 읽기

`doneIds`는 단계별 플래그가 아니라 id 목록입니다. 단계의 id가 그 안에 있으면 완료이며, 체크 글리프는 양쪽에서 바이트 단위로 동일한 `<svg>`입니다. 완료된 카드도 설명과 삽화를 그대로 유지합니다. 서수만 바뀌고 시트가 성공 테두리를 더할 뿐이므로, 끝난 플로우도 무엇을 했는지에 대한 기록으로 계속 읽힙니다.

진행 카운터도 "현재 단계" 상태도 없습니다. 이 안내는 목록과 완료된 id 집합을 표현할 뿐입니다. "현재 위치" 스타일이 필요한 플로우는 호스트에서 현재 단계의 `description`에 다른 텍스트를 주거나 안내의 `title`을 활용해 처리합니다.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { ref } from "vue";

const items: StepGuideItem[] = [
  { id: "pick", title: "Pick a board", description: "Choose the device you want to flash." },
  { id: "write", title: "Write the image", description: "Hold the button while plugging the cable in." },
  { id: "verify", title: "Verify" },
];

const done = ref<string[]>(["pick"]);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "560px" }}>
    <HStepGuide items={items} doneIds={done.value} title="Install" />
    <button
      type="button"
      onClick={() => {
        const pending = items.filter((item) => !(done.value ?? []).includes(item.id));
        const next = pending[0];
        done.value = next ? [...(done.value ?? []), next.id] : [];
      }}
    >
      Mark next step done
    </button>
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "pick".to_string(),
        title: "Pick a board".to_string(),
        description: Some("Choose the device you want to flash.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "write".to_string(),
        title: "Write the image".to_string(),
        description: Some("Hold the button while plugging the cable in.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "verify".to_string(),
        title: "Verify".to_string(),
        description: None,
        ..Default::default()
    },
];
rsx! {
    div { style: "width:560px",
        StepGuide {
            items,
            done_ids: vec!["pick".to_string()],
            title: Some("Install".to_string()),
        }
    }
}
```

## 레이아웃, 그리고 미러가 호스트에 남기는 것

`layout`은 `list`(기본값: 폭에 반응하는 카드와 연속한 단계 사이의 셰브론) 또는 `grid`(시퀀스가 아니라 참조 시트를 위한 auto-fill 그리드)입니다. 선택은 `data-layout`으로 기록되고 이에 관한 모든 시각적 처리는 CSS이므로, 두 형태 모두 같은 속성을 지니고 시트가 나머지를 맡습니다.

구조적 차이는 하나, 삽화 슬롯입니다. Vue는 `h(item.icon, { class: "hk-step-guide-art-svg" })`를 호출하므로 `icon`으로 넘긴 컴포넌트는 시트의 68% 크기 클래스를 자동으로 받습니다. Rust는 `item.icon: Option<Element>`에 **미리 만든 vnode**를 받으며, vnode에는 클래스를 주입할 수 없습니다. 그 크기를 원하는 Rust 호스트는 글리프를 직접 그 클래스와 함께 만듭니다(`Icon`이나 내부 HTML 호스트가 의도된 형태입니다). `.hk-step-guide-art-svg` 훅은 순수 CSS로 남고, 미러는 Vue가 내보내지 않는 래퍼 박스를 추가하지 않습니다.

```hikari tsx
import { HStepGuide, type StepGuideItem } from "@celestia-island/hikari";
import { Cable, HardDriveDownload, ShieldCheck } from "lucide-vue-next";

const items: StepGuideItem[] = [
  { id: "connect", title: "Connect", description: "USB-C into the debug port.", icon: Cable },
  { id: "flash", title: "Flash", description: "Pick the image and press write.", icon: HardDriveDownload },
  { id: "check", title: "Check", description: "Boot once before you close the case.", icon: ShieldCheck },
];

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "720px" }}>
    <HStepGuide items={items} layout="list" title="List layout" />
    <HStepGuide items={items} layout="grid" title="Grid layout" />
  </div>
);
```

```hikari rust
let items = vec![
    StepGuideItem {
        id: "connect".to_string(),
        title: "Connect".to_string(),
        description: Some("USB-C into the debug port.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "flash".to_string(),
        title: "Flash".to_string(),
        description: Some("Pick the image and press write.".to_string()),
        ..Default::default()
    },
    StepGuideItem {
        id: "check".to_string(),
        title: "Check".to_string(),
        description: Some("Boot once before you close the case.".to_string()),
        ..Default::default()
    },
];
rsx! {
    div { style: "display:grid;gap:24px;width:720px",
        StepGuide { items: items.clone(), layout: StepGuideLayout::List, title: Some("List layout".to_string()) }
        StepGuide { items, layout: StepGuideLayout::Grid, title: Some("Grid layout".to_string()) }
    }
}
```

Rust 카드는 의도적으로 글리프를 담지 않습니다. `MdiIcon`의 집합에는 다운로드나 케이블 항목이 없고, 억지로 만든 것은 위의 lucide 세트와 다른 그림이 되기 때문입니다. `data-layout` 차이는 삽화 없이도 충분히 보입니다. 리스트는 셰브론과 함께 줄바꿈되고 그리드는 행을 채웁니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `items` | `Array as PropType<StepGuideItem[]>` | — | ✓ |
| `doneIds` | `Array as PropType<string[]>` | `() => []` | — |
| `layout` | <code>String as PropType&lt;"list" &#124; "grid"&gt;</code> | `"list"` | — |
| `title` | `String` | `undefined` | — |

### Rust

**속성** — `StepGuide`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `Vec<StepGuideItem>` | `[]` | The steps in render order (Vue: `items`, required there; the Rust default renders NOTHING, exactly like Vue's empty-array `null`). |
| `done_ids` | `Vec<String>` | `[]` | Steps whose ids appear here render as completed (check, success edge) so the guide doubles as a checklist. |
| `layout` | `StepGuideLayout` | `StepGuideLayout::List` | Width-responsive flow cards (default) or an auto-fill card grid. |
| `title` | `Option<String>` | `None` | Section heading above the steps. |

<!-- api:end -->

## 접근성

- 단계는 실제 `<ol>`이므로 스크린 리더가 "항목 3개"와 각 카드의 위치를 낭독합니다. 서수는 목록상 위치를 반복한다는 점에서 시각적일 뿐이고, `data-done` 체크는 서수를 `aria-hidden` 글리프로 대체하므로 완료된 단계는 마크업만으로는 완료라고 낭독되지 **않습니다**.
- 체크 글리프는 양쪽 모두 `aria-hidden="true"`입니다. "완료"를 전달해야 한다면 단계 자체의 텍스트에 쓰거나 형제 상태 단어로 쓰십시오.
- 삽화 상자는 단계에 삽화가 전혀 없을 때만 `aria-hidden="true"`입니다. `<img>`는 `alt`(기본적으로 `alt ?? title`)를 지니고, 컴포넌트 아이콘은 그대로 렌더링되므로 스스로 장식용이거나 스스로 이름을 가져야 합니다.
- `title` 제목은 `h4`이며, 이는 안내가 이미 위에 `h1`–`h3`가 있는 페이지 안에 있다고 가정합니다. 페이지 최상단의 안내는 앞에 자체 제목이 필요합니다.
- 안내에서 상호작용 가능한 것도 포커스를 받는 것도 없으므로, "완료 표시" 어포던스는 호스트의 버튼입니다(두 번째 절을 참조하십시오). 카드가 그 역할을 하지는 않습니다.

## 관련 컴포넌트

- [UserGuide (legacy)](./user-guide.md) — Rust 크레이트의 오래된 가이드 투어 오버레이로, 역할이 다른 별개 컴포넌트이며 페이지 마이그레이션을 위해 유지됩니다.
