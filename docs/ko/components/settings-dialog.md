---
title: 설정 대화 상자
icon: settings
component:
  layer: layer3
  group: onboarding-system
  order: 680
  vue: HkSettingsDialog
  rust: SettingsDialog
---

# SettingsDialog 설정 대화 상자

`HkSettingsDialog`는 고전적인 설정 창입니다: 본문이 섹션 항목의 왼쪽 레일과 활성 섹션의 콘텐츠를 보여 주는 오른쪽 창으로 이루어진 [Modal](./modal.md)이며, 프레임 높이가 안정적이라 모달 자체의 스크롤바가 창과 경쟁하는 일이 없습니다. `SettingsBody`를 얇게 감싼 것이며 — 본문은 페이지에 마운트할 수 있고, 대화 상자는 같은 본문을 창 안에 둔 것입니다 — 창에 들어가는 두 콘텐츠 기본 요소는 `SettingsGroup`과 `SettingsSub`이고, 컨트롤 아래 흐린 설명 줄에는 `SettingsHint`를 씁니다.

- 구성에 섹션이 둘 이상이고 사용자가 아래의 페이지를 잃지 않으면서 섹션 사이를 이동해야 할 때 사용하십시오. 단일 폼은 평범한 모달이고, 설정 *표면*은 이것입니다.
- 768px 아래에서는 같은 셸이 창 위의 섹션 탭 상단 띠로 뒤집힙니다. 휴대폰에서 설정 **페이지**를 원하는 호스트는 자체 라우트에 `SettingsBody`를 렌더링하고 이 대화 상자를 그곳에 마운트하지 않습니다.
- Rust 미러는 `theme::` 컴포넌트입니다: `SettingsDialog`, `SettingsBody`, `SettingsGroup`, `SettingsSub`, `SettingsHint`가 모두 `hikari_components::theme`의 멤버이며, 임포트 섹션이 그것이 펜스에서 치르는 비용을 정확히 설명합니다.

## 임포트

```tsx
import {
  HkSettingsDialog,
  HkSettingsBody,
  HkSettingsGroup,
  HkSettingsSub,
  HkSettingsHint,
  type HkSettingsSection,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsDialogProps, SettingsSection, SettingsBodyProps, SettingsGroupProps
use tairitsu_vdom::{VElement, VNode, VText}; // wrappers, fragments and text nodes
```

Vue 배럴은 계열 전체와 `HkSettingsSection` 형태를 내보냅니다. Rust 쪽이 표기가 중요한 곳입니다: 프렐루드된 이름은 **props** 타입(`SettingsDialogProps`, `SettingsBodyProps`, `SettingsGroupProps`, …)이고, 컴포넌트 자체는 `theme::`에 있으며 완전 한정 경로로만 닿을 수 있습니다. 이 트리 기준으로 대안들을 컴파일하면 다음과 같습니다:

- `use hikari_components::theme::SettingsDialog;` 뒤의 `rsx! { SettingsDialog { … } }` → `error: could not find SettingsDialog in this scope`. 매크로는 컴포넌트 블록을 프렐루드를 통해 해석하는데, 프렐루드는 `SettingsDialogProps`를 공개할 뿐 `SettingsDialog`라는 이름은 공개하지 않습니다.
- `rsx! { theme::SettingsDialog { … } }` 그리고 `use hikari_components::theme as th;` + `th::SettingsDialog` → `::`에서 `error: unexpected token`. 블록은 맨 식별자를 받습니다.
- 모든 예제를 여는 광범위한 `use hikari_components::*;`를 나중 `use`가 이길 수 없으므로, 어떤 별칭이나 재임포트도 이를 고치지 못합니다.

컴파일 가능한 형태는 호출입니다: `VNode`를 반환하는 헬퍼 안에서 `hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps { … })`를 호출하고, 헬퍼를 엘리먼트의 `{expr}` 자식으로 삽입합니다. `SettingsSection`은 크레이트 루트 재내보내기의 평범한 데이터 구조체라 경로가 필요 없습니다.

## 창, 레일, 프레임 높이

`open`은 기본값 `false`의 제어식이며 닫혀 있는 동안 빈 vnode를 렌더링하고, ✕와 오버레이 누름은 `on_open_change(false)`로 돌아옵니다. `width`는 기본값이 설정 표준인 `58rem`이고, `height`는 창이 그 안에서 스크롤되는 **안정된 셸**을 서술합니다 — 기본값 `calc(70vh - 6.5rem)`은 제목 표시줄과 패딩을 감안한 것이며, 대화 상자는 이를 본문 루트의 `--hk-settings-height` 사용자 정의 속성으로 씁니다. 프레임 높이가 안정적이므로 모달 본문의 스크롤러는 유휴로 남고 창이 유일한 스크롤바입니다.

`sections`는 순서가 있는 레일입니다: 각 항목은 `key`(활성 섹션을 추적하는 정체성이기도 함), `label`, 선택적 `icon`, `disabled` 플래그를 가집니다. 최초 기본값은 **첫 번째 사용 가능한** 섹션이며 비활성 섹션은 절대 아닙니다. 비활성 키나 알 수 없는 키는 절대 활성화되지 않으므로 — 잠긴 창으로의 딥링크는 죽은 창을 열지 않고 첫 번째 사용 가능한 섹션에 착지합니다 — 창 콘텐츠는 하나의 슬롯입니다: Vue는 `slots[activeKey]`를 렌더링하므로 호스트가 섹션 키마다 렌더러를 하나씩 공급하고, Rust 미러는 단일 `children` 엘리먼트를 받아 호스트가 이를 전환합니다. 그쪽에서는 활성 키가 제어 prop이기 때문입니다.

```hikari rust
fn settings_window() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "appearance".to_string(),
            label: "Appearance".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Appearance controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window()} } }
```

```hikari tsx
import { HkSettingsDialog, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "appearance", label: "Appearance" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    width="58rem"
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={(key: string) => { section.value = key; }}
    v-slots={{
      appearance: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  />
);
```

`section`이 바인딩되지 않으면 미러는 렌더링마다 활성 키를 해석합니다: 여기서는 `tokens`가 비활성이고 `network`가 겨우 두 번째이므로 `appearance`입니다. 비활성 항목은 그래도 레일에 렌더링되며 `disabled`와 `aria-disabled`를 지니고, 누름은 아무 일도 하지 않습니다.

## 섹션 상태, 휴대폰 띠, 차이

선택은 미러에서 `section` + `on_section_change`로, Vue에서 `v-model:section`으로 제어됩니다. 레일 누름이 키를 발생시키고 호스트가 이를 다시 쓰며, 가드는 양쪽에 적용되므로 버튼을 빠져나간 누름으로도 비활성 항목을 선택할 수 없습니다. 키를 바인딩 해제하는 것이 Vue의 “내부 상태” 모드이고, 미러에서는 바인딩되지 않은 `section`이 렌더링마다 그저 첫 번째 사용 가능한 키로 다시 해석됩니다.

`phone`은 셸의 레이아웃 분기입니다. Vue는 `useBreakpoint`(`window.innerWidth < 768`)에서 이를 도출하고 크기 조정 시 실시간으로 뒤집으며, 미러에는 브레이크포인트 훅이 없어 호스트에게서 답을 받습니다 — `settings_phone_layout(viewport_width)`가 호출할 순수 규칙입니다. 휴대폰에서는 데스크톱 레일이 상단 띠가 되고 루트에 `data-phone` 속성이 붙으며, 시트의 열 레이아웃이 그 속성으로 키를 잡습니다. 데스크톱에서는 속성이 아예 없습니다.

**[D]** 미러의 차이는 모두 이번 배치의 “인스턴스별 상태 없음, 타이머 없음”에서 비롯됩니다: `HkScrollContainer` 미러가 없어 레일과 창이 시트의 뷰포트 리듬을 인라인으로 지니며 네이티브 바로 스크롤하고, 창 교체는 `HkTransitionContainer`가 없어 모핑 대신 단절적으로 바뀌며 창은 전환 시 자체 스크롤을 초기화하지 않습니다. 휴대폰 띠는 `HTabs`의 미러가 없어 평범한 가운데 정렬 버튼 밴드이고, 하나의 `children` 엘리먼트가 Vue의 섹션별 슬롯 채널을 대체합니다. 대화 상자 자체는 같은 위임을 유지합니다: 제목, `width`, `contentClass="hk-settings-host"`가 미러된 `Modal`로 전달됩니다.

```hikari rust
fn settings_window_phone() -> VNode {
    let sections = vec![
        hikari_components::theme::SettingsSection {
            key: "general".to_string(),
            label: "General".to_string(),
            ..Default::default()
        },
        hikari_components::theme::SettingsSection {
            key: "network".to_string(),
            label: "Network".to_string(),
            ..Default::default()
        },
    ];
    let dialog = hikari_components::theme::SettingsDialog(hikari_components::theme::SettingsDialogProps {
        open: true,
        title: "Settings".to_string(),
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        phone: true,
        height: "calc(100vh - 4rem)".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Network controls")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![dialog])
}
rsx! { div { {settings_window_phone()} } }
```

```hikari tsx
import { HkSettingsDialog, HkSettingsGroup, HkSettingsSub, HkSettingsHint, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [
  { key: "network", label: "Network" },
  { key: "appearance", label: "Appearance" },
];

export default () => (
  <HkSettingsDialog
    modelValue
    title="Settings"
    height="calc(70vh - 6.5rem)"
    sections={sections}
    section="network"
    navLabel="Settings sections"
    onUpdate:modelValue={() => {}}
    onUpdate:section={() => {}}
    v-slots={{
      network: () => (
        <HkSettingsGroup title="Network">
          <p>Requests leave this workspace through one transport.</p>
          <HkSettingsSub title="Proxy">
            <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
          </HkSettingsSub>
        </HkSettingsGroup>
      ),
      appearance: () => <p>Language, theme and density.</p>,
    }}
  />
);
```

휴대폰 카드는 섹션을 `network`에 고정하고(바인딩되었고 사용 가능한 키라서 첫 사용 가능 기본값을 이깁니다), 보조 기술을 위해 내비게이션을 명명하며, 더 높은 셸을 요청합니다. 대화 상자의 다른 부분은 바뀌지 않습니다 — 이 분기는 미디어 쿼리가 아니라 호스트의 결정입니다.

## 콘텐츠 기본 요소: Group, Sub, Hint

세 어휘 컴포넌트는 의도적으로 멍청합니다: `SettingsGroup`은 선택적 `h3` 제목을 가진 `section`이며 컨트롤 한 묶음이 사는 카드이고, `SettingsSub`는 그 카드 안의 제목 있는 블록을 위한 선택적 `h4` 제목을 가진 `div`이며, `SettingsHint`는 컨트롤 아래의 흐린 문장 하나를 위한 `p`입니다. 제목은 텍스트상 선택 사항입니다: Vue는 제목이 거짓이면 제목 노드를 건너뛰고, 미러는 문자열이 비어 있으면 건너뜁니다 — 빈 문자열은 양쪽 모두에서 제목을 *하나도* 렌더링하지 않습니다.

어느 것도 아무것도 저장하거나 컨텍스트를 읽지 않으므로, 어떤 창에서든, 평범한 페이지에서든, 문구가 요구하는 어떤 순서로든 서로 중첩해 쓸 수 있습니다. 대화 상자는 이들을 요구하지 않고 — 창 슬롯이 만들어 내는 무엇이든 렌더링합니다 — 이들을 쓰는 것이 설정 표면을 폼 덤프가 아니라 설정 표면처럼 보이게 유지합니다.

```hikari rust
fn pane_content() -> VNode {
    let group = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
                title: Some("Proxy".to_string()),
                children: tairitsu_vdom::VNode::Fragment(vec![
                    hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    }),
                ]),
            }),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![group])
}
rsx! { div { {pane_content()} } }
```

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "360px" }}>
    <HkSettingsGroup title="Network">
      <HkSettingsSub title="Proxy">
        <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
      </HkSettingsSub>
    </HkSettingsGroup>
  </div>
);
```

카드는 `children` prop이 위의 창으로 실어 갈 바로 그 콘텐츠입니다: “Network”라는 제목의 그룹, “Proxy”라는 제목의 하위 블록, 그 아래의 힌트입니다. 셋 모두 `children: Element`를 받고 미러에는 형제 더미를 위한 슬롯 문법이 없으므로, 중첩은 `VNode::Fragment`로 합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `width` | `String` | `"58rem"` | — |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |
| `height` | `String` | `"calc(70vh - 6.5rem)"` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `update:section` | `string` |

### Rust

**속성** — `SettingsDialog`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `String` | `""` | Modal title (Vue default `""`). |
| `width` | `String` | `"58rem".to_string()` | Modal max-width (CSS value or HkModal preset; Vue default `"58rem"`). |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries — passed through to the body. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `height` | `String` | `"calc(70vh - 6.5rem)".to_string()` | Shell height — the stable frame the pane scrolls inside (Vue default `"calc(70vh - 6.5rem)"`). |
| `phone` | `bool` | `false` | Host-decided phone layout (forwarded to the body). |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |

<!-- api:end -->

## 접근성

- 창은 미러된 `Modal`입니다: `role="dialog"`, `aria-modal="true"`, 그리고 제목에서 오는 `aria-label`입니다. 여기서 `title`의 기본값은 빈 문자열이므로 반드시 넘기십시오 — 제목 없는 설정 창에는 접근 가능한 이름이 없습니다.
- 데스크톱 레일은 `<nav>`이며 접근 가능한 이름을 `nav_label`(하드코딩된 문자열이 아니라 prop)에서 가져오므로, 스크린 리더는 이를 익명 내비게이션 영역이 아니라 “Settings sections”로 안내합니다. 레이블이 없어도 랜드마크이긴 하지만 이름이 없습니다.
- 레일 항목은 실제 `<button type="button">` 엘리먼트입니다. 활성 항목은 `aria-current="true"`를, 비활성 항목은 `disabled`, `aria-disabled="true"`, 조기 반환하는 누름 핸들러를 가지므로 안내되고, 존재하며, 활성화될 수 없습니다. 레이블은 버튼의 텍스트이고 아이콘은 `aria-hidden` span에 있습니다.
- 최초 기본값은 첫 번째 *사용 가능한* 섹션이므로 키보드 사용자가 도착하는 창은 절대 죽은 창이 아니며, 비활성 키나 알 수 없는 키로의 딥링크도 잠긴 창을 보여 주지 않고 같은 첫 번째 사용 가능한 섹션으로 해석됩니다.
- 휴대폰에서는 내비게이션이 창 위의 같은 버튼 띠가 됩니다. 그 분기는 배치와 뒤따르는 패널로 안내되고, `data-phone` 속성은 프레젠테이션용일 뿐입니다.
- 세 콘텐츠 기본 요소는 `section > h3`, `div > h4`, `p`를 렌더링합니다. 이들이 창에 제목 개요를 주며, 긴 설정 창을 탐색 가능하게 만드는 것이 바로 그것입니다 — 제목을 유지하고 스타일만 입힌 텍스트로 평탄화하지 마십시오.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 대화 상자가 너비, ✕, 오버레이 누름, Escape, 포커스 기계를 위임하는 창 프레임입니다.
