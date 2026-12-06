---
title: 설정 그룹
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup 설정 그룹

`HkSettingsGroup`는 설정 창 안에서 컨트롤 한 묶음이 사는 카드입니다: 선택적 `h3` 제목과 그 뒤에 호출 지점이 넣는 내용을 담는 `section` 엘리먼트입니다. 설정 표면의 세 콘텐츠 기본 요소 중 하나이며 — 나머지는 카드 안의 제목 있는 블록을 위한 `SettingsSub`와 컨트롤 아래 흐린 줄을 위한 `SettingsHint`입니다 — [SettingsDialog](./settings-dialog.md)와 설정 본문을 직접 마운트하는 모든 페이지가 사용합니다.

- 구성 창, 환경 설정 패널, 섹션별 페이지 본문의 제목 있는 카드입니다. 주제마다 카드 하나(“Network”, “Appearance”, “Notifications”)를 두고 그 아래에 컨트롤을 둡니다.
- 카드 안의 레이블 있는 하위 블록 — “Network” 아래의 “Proxy” — 에는 `SettingsSub`를, 컨트롤을 설명하는 문장에는 `SettingsHint`를 사용하십시오. 그 두 슬러그 페이지는 이 배치에 속하지 않으며, 짧은 이름은 그대로 두십시오.
- 그룹은 프레젠테이션용입니다: 아무것도 저장하지 않고, 컨텍스트를 읽지 않고, 자체 스타일을 등록하지 않으며, `div` 수준 블록을 허용하는 어떤 것 안에도 중첩할 수 있습니다.

## 임포트

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup`은 Vue 배럴에서 정식 이름과 `HSettingsGroup` 별칭으로 내보냅니다. Rust 쪽의 `SettingsGroup`은 **`theme::` 멤버**입니다: 프렐루드는 `SettingsGroupProps`를 공개할 뿐 컴포넌트는 결코 공개하지 않습니다. 이 트리 기준으로 컴파일하면, 당연해 보이는 표기가 바로 실패하는 표기입니다:

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope` — 블록이 프렐루드를 통해 해석되는데, 프렐루드에는 props 타입만 있습니다.
- `rsx! { theme::SettingsGroup { … } }`(또는 `theme as th` 별칭 뒤의 `th::SettingsGroup`) → `::`에서 `error: unexpected token`. 블록은 경로가 아니라 맨 식별자를 받습니다.

컴파일되는 형태는 호출 경로입니다: `VNode`를 반환하는 헬퍼 안에서 `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`를 호출하고, 그 헬퍼를 실제 엘리먼트의 `{expr}` 자식으로 삽입합니다. 모든 예제 상단의 광범위한 `use hikari_components::*;`는 나중 `use`가 이길 수 없으므로, 다른 무엇도 실패하는 두 표기를 고치지 못합니다.

## 제목 있는 카드

`title`은 선택 사항입니다. **비어 있지 않은** 문자열로 설정하면 카드가 `h3.hk-settings-group-title`을 렌더링한 뒤 자식을 렌더링하고, 설정하지 않거나 비어 있으면 제목 노드가 아예 없습니다 — 상자는 여전히 렌더링되며, 그저 첫 자식으로 시작할 뿐입니다. 그것이 prop 표면의 전부이며 의도적입니다: 컴포넌트는 카드와 제목 수준을 주지, 안에 무엇이 들어가는지의 레이아웃은 주지 않습니다.

제목이 `h3`이므로 그룹으로 구성된 설정 창은 3단계의 실제 제목 개요를 가지며, 이것이 스크린 리더 사용자가 모든 컨트롤을 Tab으로 훑는 대신 주제 사이를 건너뛸 수 있게 합니다. `SettingsSub`는 그 개요를 `h4`에서 이어 갑니다.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

두 카드는 같은 `h3`와 안의 문단 하나를 가진 같은 `section`입니다. Rust 쪽에서 자식을 `children:`으로 쓰는 이유는 tairitsu의 슬롯이 자식 목록이 아니라 하나의 `Element`이기 때문입니다.

## 제목 없는 카드

`title`을 설정하지 않거나 빈 문자열을 넘기면 제목을 없애고 프레임은 유지합니다. 주변 창에 이미 섹션 제목이 있는 경우 — 활성 섹션이 “Network”인 대화 상자는 그 아래 모든 카드가 그 단어를 반복할 필요가 없습니다 — 또는 카드가 제목 있는 주제가 아니라 일련의 행을 묶는 장치일 때 쓰는 형태입니다.

빈 문자열과 미설정 경우는 두 구현 모두에서 같은 결과입니다: Vue는 `h3`를 렌더링할지 결정할 때 제목의 참 여부를 검사하고, 미러는 `!text.is_empty()`로 거릅니다. 따라서 변수에서 `Some("")`를 넘기는 호스트는 빈 제목을 얻는 것이 아니라 제목을 얻지 않으며, 이것이 두 가지 가능한 계약 중 더 예측 가능한 쪽입니다.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

중첩은 의도된 위계를 보여 줍니다: 본문 텍스트와 제목 있는 하위 블록을 담은 제목 없는 카드입니다. `children`이 단일 `Element`이므로 미러가 두 형제를 쌓는 방법이 프래그먼트 래퍼입니다.

## 창 안의 구성과 미러의 차이

설정 창은 그룹으로 이루어집니다. 실용적인 창은 이렇게 읽힙니다: 주제마다 카드 하나, 각 카드에 짧은 도입 문장, 컨트롤, 그리고 설명이 필요한 컨트롤 아래의 `SettingsHint` 줄, 한 주제에 두 관객이 있으면(예: 프록시 설정과 인증서 설정) 카드 안의 하위 블록입니다. 대화 상자는 그중 아무것도 강제하지 않습니다 — 창 슬롯은 호스트가 만들어 내는 무엇이든 렌더링합니다 — 하지만 이 어휘가 호스트가 인라인 스타일로 같은 상자를 계속 새로 만드는 것을 막아 줍니다.

**[D]** 미러는 세 가지 작고 문서화된 점에서 Vue와 다릅니다. 컴포넌트 옆에 순수 렌더러 `settings_group_node(title, children)`가 내보내지므로, 호스트가 마운트를 통해서만이 아니라 트리 밖에서도(예: 가상화된 리스트용으로) 동일한 카드를 만들 수 있습니다. 제목 게이트는 참 여부 검사가 아니라 명시적 빈 문자열 검사이므로, 빈 문자열을 prop으로 보간하는 호스트는 두 언어 모두에서 제목을 얻지 않습니다. 그리고 컴포넌트는 두 언어 모두 자체 스타일시트를 지니지 않습니다. `.hk-settings-group*` 규칙은 대화 상자와 함께 묶인 설정 시트에서 오므로, `SettingsBody`나 `SettingsDialog`를 한 번도 마운트하지 **않고** 그룹을 마운트하는 페이지는 마크업은 얻지만 옷은 얻지 못합니다.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

레일이 보여 줄 순서대로 놓인 두 카드이며, 첫 번째는 하위 블록과 힌트를 담습니다. `SettingsSub`와 `SettingsHint` 호출을 빼도 여전히 유효한 카드 두 개입니다 — 어휘는 조합 가능한 것이지 필수인 것이 아닙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**속성** — `SettingsGroup`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 카드는 `<h3>` 제목을 가진 실제 `<section>`이므로 그룹으로 만든 설정 창은 행의 벽이 아니라 탐색 가능한 구조를 가집니다. 제목 없는 카드는 제목이 없어 개요에 아무것도 기여하지 않는데, 이는 주변 제목이 이미 주제를 명명하고 있을 때만 의도된 사용입니다.
- 제목 텍스트는 `title`에서 그대로 오며 섹션에 다른 접근 가능한 이름이 없으므로, 스크린 리더가 그 영역에 대해 안내하는 것은 제목입니다. 번역은 호스트의 몫입니다; 컴포넌트에서 문자열을 현지화하는 것은 없습니다.
- 컴포넌트는 자체 role도, 랜드마크도, Tab 정지점도 추가하지 않습니다: 평범한 블록이며, 그 안에서 닿을 수 있는 모든 것은 자식에서 옵니다(`SettingsSub`가 `h4`에서 개요를 잇고, 힌트는 `p`입니다).
- 카드에 상호작용 표면이 없으므로 포커스할 것도, 바쁨·펼침·비활성으로 안내할 것도 없습니다 — 그런 상태가 필요한 호스트는 카드가 아니라 컨트롤을 두어야 합니다.
- `.hk-settings-group*` 스타일링은 설정 시트와 함께 오므로, 설정 표면 밖에 마운트된 그룹은 스타일 없는 `section`처럼 보입니다 — 예제의 마크업이 아니라 외형을 판단하기 전에 알아 두면 좋습니다.

## 관련 컴포넌트

- [SettingsDialog](./settings-dialog.md) — 이 카드들을 호스팅하는 창과 레일이며, 카드의 클래스가 의존하는 설정 시트를 배포하는 컴포넌트입니다.
