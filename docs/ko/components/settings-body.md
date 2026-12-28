---
title: 설정 본문
icon: settings-2
component:
  layer: layer3
  group: onboarding-system
  order: 681
  parent: settings-dialog
  vue: HkSettingsBody
  rust: SettingsBody
---

# SettingsBody 설정 본문

`HkSettingsBody`는 창이 없는 섹션형 설정 셸입니다: 섹션 항목의 왼쪽 레일과 활성 섹션을 보여 주는 오른쪽 창으로 구성되며, 호스트가 자체 페이지, 라우트, 서랍 안에 마운트할 수 있습니다. `HkSettingsDialog`가 [Modal](./modal.md) 안에 감싸는 바로 그 조각이라, 페이지에 삽입된 표면과 대화 상자가 하나의 구현을 공유합니다 — 호스트 팀이 앱마다 직접 만들던 형태(“고전적인 설정 창” 구성)가 이제 하나의 컴포넌트입니다.

- 설정이 자체 페이지나 라우트를 가질 만하고 — 휴대폰 설정 화면, 워크스페이스 환경 설정 페이지 — 대화 상자가 잘못된 컨테이너일 때 사용하십시오. 창 안에서는 대신 대화 상자를 마운트하고, 이 본문을 자체 모달로 감싸지 마십시오.
- 휴대폰 구성은 그 자체로 별개입니다: 계열 브레이크포인트 아래에서는 레일이 가로로 스크롤되는 띠로 옮겨져 상단으로 가고 창이 그 뒤를 따르므로, 페이지에 삽입된 본문도 대화 상자와 같은 반응형 셸을 얻습니다.
- 콘텐츠에 대해서는 프레젠테이션용입니다 — 창 하나, 섹션별 저장 없음. 창에 들어갈 것의 어휘는 `SettingsGroup` / `SettingsSub` / `SettingsHint`입니다.

## 임포트

```tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsBodyProps, SettingsSection, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsBody`는 Vue 배럴에서 그 이름과 `HSettingsBody`로, 그리고 `HkSettingsSection` 형태와 함께 배포됩니다. Rust 미러는 **`theme::` 멤버**입니다: `SettingsBodyProps`와 `SettingsSection`은 프렐루드가 공개하지만 `SettingsBody`는 아닙니다. 이 트리 기준으로 컴파일했을 때 실패하는 표기는 다음과 같습니다:

- `use hikari_components::theme::SettingsBody;` + `rsx! { SettingsBody { … } }` → `error: could not find SettingsBody in this scope`. 컴포넌트 블록이 프렐루드의 props 집합을 기준으로 해석되기 때문입니다.
- `rsx! { theme::SettingsBody { … } }`, 그리고 별칭 모듈(`use hikari_components::theme as th;` + `th::SettingsBody`) → `::`에서 `error: unexpected token`. 블록은 맨 식별자를 원합니다.

컴파일되는 형태 — 이 페이지의 모든 펜스에서 쓰는 형태 — 는 함수 호출입니다: `VNode`를 반환하는 헬퍼 안에서 `hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps { … })`를 호출하고, 그 헬퍼를 손으로 만든 엘리먼트의 `{expr}` 자식으로 삽입합니다. 모든 예제를 여는 광범위한 `use hikari_components::*;`는 나중 `use`가 이길 수 없으므로, 어떤 별칭도 실패하는 두 형태를 고치지 못합니다.

## 레일, 섹션, 선택

`sections`는 필수이며 순서가 있습니다: 각 항목은 `{ key, label, icon?, disabled? }`입니다. Vue의 `icon`은 컴포넌트이며 레일에서 16px로 렌더링되고, 미러의 `icon`은 `Option<Element>` — 호스트가 만든 vnode — 입니다. tairitsu의 슬롯은 렌더 함수가 아니라 엘리먼트이기 때문입니다. 비활성화된 항목은 렌더링되지만 활성화할 수 없습니다.

선택은 제어 채널입니다. Vue에서 `section`은 `v-model:section`입니다: 바인딩하면 호스트가 누를 때마다 `update:section`을 듣고, 바인딩하지 않으면 컴포넌트가 상태를 내부에 유지합니다. 최초 기본값은 **첫 번째 사용 가능한** 섹션이며 비활성 섹션은 절대 아닙니다. Vue의 워처는 즉시형이므로, 이미 `section="network"`로 딥링크된 상태에서 마운트하는 오프너가 그 기본값을 이깁니다. 비활성 키나 알 수 없는 키는 절대 활성화되지 않습니다: 그것으로 딥링크하면 잠긴 창 대신 첫 번째 사용 가능한 섹션에 착지합니다.

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkSettingsSection[] = [
  { key: "general", label: "General" },
  { key: "network", label: "Network" },
  { key: "tokens", label: "Access tokens", disabled: true },
];
const section = ref("network");

export default () => (
  <HkSettingsBody
    sections={sections}
    section={section.value}
    navLabel="Settings sections"
    onUpdate:section={(key: string) => { section.value = key; }}
  >
    {{
      general: () => <p>Language, theme and density.</p>,
      network: () => <p>Proxy host and port.</p>,
      tokens: () => <p>Locked until the workspace is verified.</p>,
    }}
  </HkSettingsBody>
);
```

```hikari rust
fn settings_body() -> VNode {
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
        hikari_components::theme::SettingsSection {
            key: "tokens".to_string(),
            label: "Access tokens".to_string(),
            disabled: true,
            ..Default::default()
        },
    ];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        section: Some("network".to_string()),
        nav_label: Some("Settings sections".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Proxy host and port.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body()} } }
```

두 카드는 같은 문을 씁니다: 바인딩된 키가 창을 명명합니다. Vue는 섹션 키마다 렌더러를 하나씩 공급하고 본문이 `slots[active]`를 고르며, 미러는 단일 `children` 엘리먼트를 받으므로 Rust 호스트가 창 콘텐츠를 직접 전환합니다 — 그쪽에서는 키가 제어 prop이므로 키는 이미 호스트가 소유합니다.

## 창과 스크롤 계약

창은 본문의 유일한 스크롤러이고, 데스크톱 레일은 독립적으로 스크롤합니다. Vue는 둘 다 `HkScrollContainer`로 구현합니다: 오버레이 스크롤바 크롬이 네이티브 바를 대체하고, 레일은 선택 힌트를 옵트인하며(레일 밴드 밖으로 스크롤된 활성 항목이 부드러운 primary 가장자리를 켭니다), 섹션을 바꾸면 창이 맨 위로 초기화됩니다 — 반쯤 스크롤된 창에 도착하는 것은 깨진 페이지로 읽히기 때문입니다. 대화 상자 안에서는 호스트가 넘기는 높이 규칙 덕분에 모달 본문의 자체 스크롤러가 수학적으로 유휴가 되므로 스크롤바가 정확히 하나입니다.

휴대폰 분기는 계열 브레이크포인트가 구동합니다: 그 아래에서 레일은 가장자리 페이드와 함께 가로로 스크롤되는 탭 상단 띠가 되고, 활성 탭을 화면에 유지하며, 같은 비활성 상태를 렌더링하는 한편 창은 작은 간격을 두고 그 아래에 놓입니다. 루트는 그 분기에서만 `data-phone`을 가지며, 시트의 열 레이아웃은 속성의 존재 여부로 키를 잡습니다.

**[D]** 미러에서는 레일과 창이 `HkScrollContainer`를 거치지 않고(이번 배치에는 그러한 미러가 없습니다) 시트의 뷰포트 리듬을 인라인으로 지니며 네이티브 바로 스크롤합니다. 창 교체는 모핑 없이 단절적으로 바뀌고, 창은 전환 시 자체 스크롤을 초기화하지 않습니다. 휴대폰 분기는 실시간 측정이 아니라 `phone` prop을 통해 호스트가 결정하며(`settings_phone_layout(viewport_width)`가 순수 규칙입니다), 휴대폰 띠는 `HTabs`의 미러가 없어 평범한 가운데 정렬 버튼 밴드입니다. 이것이 Rust 호스트가 대응해야 하는 네 가지 차이이며, 그 밖의 모든 것 — 활성 섹션 해석, 레일 클래스, `aria-current` / `aria-disabled` 속성 — 은 일대일로 미러됩니다.

```hikari rust
fn settings_body_phone() -> VNode {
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
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Settings sections".to_string()),
        phone: hikari_components::theme::settings_phone_layout(390),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {settings_body_phone()} } }
```

카드는 390px 뷰포트가 휴대폰인지 순수 헬퍼에 묻으므로, 호스트가 열기나 크기 조정 시 내릴 같은 판단을 예제에서 볼 수 있습니다. 바인딩되지 않은 `section`은 그러고 나서 첫 번째 사용 가능한 키인 `general`로 해석됩니다.

## 단독 삽입과 대화 상자

본문은 의도적으로 창 없이도 쓸 수 있습니다. 페이지에서는 자기 밖의 어떤 것도 소유하지 않으므로 — 오버레이도, 높이 계약도 없음 — 얼마나 커질지는 호스트 자체 레이아웃이 결정합니다. `style`은 미러에서 루트의 자유 형식 문자열이며(Vue에서는 속성 폴스루로, 대화 상자가 `--hk-settings-height`를 넘기는 방식입니다). 대화 상자의 기여는 바로 그 높이입니다: 기본 `calc(70vh - 6.5rem)`이 제목 표시줄과 패딩 공간을 남기는 안정된 프레임이라, 모달 본문은 절대 스크롤되지 않고 창이 항상 스크롤됩니다.

삽입하기 전에 알아 둘 Vue 측 메커니즘이 하나 더 있습니다: 본문은 확정된 창 교체를 계열의 시트 프로토콜 이벤트(`hk-stepflow-swap`)로 전달하고, `HkModal`이 이를 프레임 재측정으로 바꿉니다. 페이지에서는 모달 조상이 듣지 않고 이벤트가 어디로도 버블링되지 않습니다 — 무해하지만, 짧은 섹션이 높은 섹션을 열 때 대화 상자의 시트가 올바르게 커지는 이유와, 이 본문 주위에 자체 프레임을 만드는 호스트가 반드시 스스로 재측정해야 하는 이유를 설명해 줍니다.

`nav_label`은 데스크톱 레일의 접근 가능한 이름입니다 — 랜드마크를 위해서도, 같은 문자열을 받는 휴대폰의 병렬 띠를 위해서도 넘기십시오.

```hikari rust
fn embedded_body() -> VNode {
    let sections = vec![hikari_components::theme::SettingsSection {
        key: "general".to_string(),
        label: "General".to_string(),
        ..Default::default()
    }];
    let session_body = hikari_components::theme::SettingsBody(hikari_components::theme::SettingsBodyProps {
        sections,
        nav_label: Some("Workspace settings".to_string()),
        style: "height:360px".to_string(),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Language, theme and density.")),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![session_body])
}
rsx! { div { {embedded_body()} } }
```

```hikari tsx
import { HkSettingsBody, type HkSettingsSection } from "@celestia-island/hikari";

const sections: HkSettingsSection[] = [{ key: "general", label: "General" }];

export default () => (
  <HkSettingsBody
    sections={sections}
    section="general"
    navLabel="Workspace settings"
    style={{ height: "360px" }}
  >
    {{ general: () => <p>Language, theme and density.</p> }}
  </HkSettingsBody>
);
```

삽입된 카드는 대화 상자의 `--hk-settings-height` 대신 `style:`로 자체 높이를 고정하며, 페이지에 삽입된 본문이 취하는 형태가 바로 이것입니다: 호스트가 상자를, 본문이 레일과 창을 소유합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `sections` | `Array as PropType<HkSettingsSection[]>` | — | ✓ |
| `section` | `String` | `undefined` | — |
| `navLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:section` | `string` |

### Rust

**속성** — `SettingsBody`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `sections` | `Vec<SettingsSection>` | `[]` | Rail entries, in rail order. |
| `section` | `Option<String>` | `None` | Active section key (Vue: `v-model:section`; `None` = unbound — the first usable section, re-resolved every render). |
| `nav_label` | `Option<String>` | `None` | Accessible name for the rail navigation. |
| `phone` | `bool` | `false` | Host-decided phone layout (see `settings_phone_layout` and the header deltas). |
| `style` | `String` | `""` | Host style for the root (the dialog's `--hk-settings-height` rides here; Vue's attribute fallthrough). |
| `on_section_change` | `Option<EventHandler<String>>` | `None` | Fired when a rail entry is pressed (Vue: `update:section`); the host writes the key back into `section`. |
| `children` | `Element` | `(empty)` | The ACTIVE section's pane content (Vue: the per-section slots — see the header deltas). |

<!-- api:end -->

## 접근성

- 데스크톱 레일은 `nav_label`로 명명된 `<nav>`입니다. prop이 없어도 내비게이션 랜드마크이긴 하지만 이름이 없으므로, 페이지에 내비게이션이 여러 개인 설정 표면은 모호해집니다. 휴대폰에서는 띠가 같은 이름을 받습니다.
- 항목은 실제 `<button type="button">` 엘리먼트입니다: 활성 항목은 `aria-current="true"`를, 비활성 항목은 `disabled`와 `aria-disabled="true"`를 가지며 핸들러가 발생 전에 반환합니다. 레일 아이콘은 `aria-hidden` span에 있으므로 레이블이 이름입니다.
- 활성 섹션은 첫 번째 *사용 가능한* 항목으로 해석되므로, 키보드나 스크린 리더 사용자가 착지하는 창은 절대 잠긴 창이 아니며, 비활성 키나 알 수 없는 키로의 딥링크도 죽은 창을 제시하지 않고 같은 사용 가능한 항목으로 해석됩니다.
- 창 자체는 role도 이름도 가지지 않습니다. 호스트가 그 안에 렌더링하는 것은 제목으로 시작해야 하며(`SettingsGroup`의 `h3`가 의도된 것입니다) 그래야 콘텐츠가 자체 구조를 갖습니다.
- Vue는 섹션 전환 시 창 스크롤을 초기화하고 활성 휴대폰 탭을 화면 안에 유지하지만, 미러는 둘 다 하지 않으므로 Rust 표면에서 창을 전환하는 호스트는 자체 스크롤 위치를 초기화해야 합니다.
- 본문의 어떤 것도 버튼의 `aria-current` 이동 외에 섹션 변경을 안내하지 않습니다. 변경을 말로 안내하려는 호스트는 포커스를 새 창의 제목으로 옮겨야 합니다.

## 관련 컴포넌트

- [SettingsDialog](./settings-dialog.md) — 이 본문을 감싸는 창이며, 안정된 프레임 높이와 모달의 닫기 계약이 사는 곳입니다.
