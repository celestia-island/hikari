---
title: 설정 하위 블록
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub 설정 하위 블록

`HkSettingsSub`는 설정 카드 안의 제목 있는 하위 블록입니다: 선택적 `h4` 제목과 그 뒤에 그 하위 주제에 속하는 컨트롤들이 오는 `div`입니다. `HkSettingsGroup` 한 단계 아래에 있으며 — 카드는 섹션의 주제를, 하위 블록은 그 안의 한 측면을 담습니다(네트워크 아래의 프록시, 알림 아래의 소리 신호) — 컨트롤 아래 흐린 줄을 위한 `SettingsHint`와 같은 어휘에 속합니다.

- 한 카드가 실제로 서로 다른 레이블을 가진 두 묶음의 컨트롤을 담을 때 사용하십시오. 두 무리를 구별할 것이 없다면 카드 안의 평범한 문단으로 충분하고, 추가 제목은 개요만 길게 만듭니다.
- 카드가 아닙니다: 설정 시트에서 자체 프레임을 그리지 않으므로, 카드 안에 중첩된 하위 블록은 두 번째 상자가 아니라 그 카드의 블록으로 읽힙니다.
- 나머지를 채우는 조각은 카드를 위한 `SettingsGroup`과 설명 줄을 위한 `SettingsHint`입니다. 그 슬러그 페이지들은 이 배치에 없으며, 짧은 이름을 사용하십시오.

## 임포트

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub`는 Vue 배럴에서 그 자체로 그리고 `HSettingsSub`로 제공됩니다. Rust 쪽의 `SettingsSub`는 **`theme::` 멤버**입니다: 프렐루드된 것은 `SettingsSubProps`뿐입니다. 이 트리 기준으로 컴파일하면 자연스러운 표기들이 실패합니다:

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope`. 컴포넌트 블록이 프렐루드의 props 집합을 기준으로 해석됩니다.
- `rsx! { theme::SettingsSub { … } }`, 또는 모듈 별칭과 `th::SettingsSub` → `::`에서 `error: unexpected token`. 블록은 맨 식별자만 받습니다.

동작하는 형태는 전체 경로를 쓴 호출입니다: `VNode`를 반환하는 헬퍼 안에서 `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })`를 호출하고, 엘리먼트의 `{expr}` 자식으로 삽입합니다. 그리고 모든 예제가 광범위한 `use hikari_components::*;`로 시작하므로, 나중의 `use`는 가려져서 실패하는 두 형태 모두 재임포트로 고칠 수 없습니다.

## 제목 있는 하위 블록

`title`은 선택 사항이며 블록은 항상 렌더링됩니다. 비어 있지 않은 제목이면 컴포넌트가 `h4.hk-settings-sub-title`을 렌더링한 뒤 자식을 렌더링하고, 제목이 없거나 비어 있으면 제목이 없고 블록이 첫 자식에서 시작합니다. Vue의 검사는 참 여부이고 미러의 검사는 비어 있지 않음 확인이며, 호스트가 현실적으로 넘길 수 있는 모든 입력에서 결과는 같습니다.

제목 수준이 이 컴포넌트의 핵심입니다. 설정 창이 `SettingsGroup`(`h3`) → `SettingsSub`(`h4`)로 구성되면 대화 상자 자체 제목 아래에서 보조 기술에 2단계 개요가 생기며, 이것이 긴 창을 Tab이 아니라 제목으로 탐색 가능하게 만듭니다.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

Rust 카드는 두 문단을 `VNode::Fragment`에 쌓습니다. `children`이 목록이 아니라 단일 `Element`이기 때문입니다. Vue 카드는 그것들을 평범한 자식으로 넘깁니다.

## 카드 안의 중첩

일반적인 사용은 그룹 안의 하위 블록이며, 그 조합이 실제 설정 카드의 모습입니다: 도입 문장, 일반 컨트롤, 그다음 측면마다 자체 힌트 줄을 가진 제목 있는 무리 하나입니다. 중첩을 강제하는 것은 없습니다 — 하위 블록은 평범한 `div`입니다 — 하지만 카드 안에 머무는 것이 창의 간격을 규칙적으로 유지하며, 시트의 규칙이 그 중첩을 전제로 쓰여 있습니다.

하위 블록은 설정이 아닌 표면에서도 단독으로 쓸 수 있습니다. 그저 `div`에 선택적 `h4`일 뿐이기 때문입니다. 대화 상자 전체를 끌어오지 않고도 다른 페이지에 삽입된 환경 설정 패널이 제목 있는 세분 구획을 얻는 방법이 이것입니다.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

한 주제 아래의 두 측면이며, 그중 하나는 힌트를 담습니다 — 독자가 건너뛰는 대상은 개요의 h3/h4 쌍입니다. Rust 쪽은 가독성을 위해 아래에서 위로 만듭니다; 렌더링된 트리는 같은 중첩입니다.

## 맨 블록과 미러의 차이

제목이 없어도 하위 블록은 `div.hk-settings-sub` 래퍼를 여전히 내보내며, 보이는 레이블 없이 시트의 하위 블록 간격을 원할 때 호스트가 써야 할 것이 바로 그것입니다 — 함께 속하지만 출력할 만한 이름이 없는 필드 무리입니다. 그 경우 Vue는 `h4`만 건너뛰고 래퍼는 결코 건너뛰지 않으며, 미러도 똑같이 하므로 무리에 제목을 다는 호스트와 그렇지 않은 호스트 사이에서 박스 모델이 안정적입니다.

**[D]** 미러는 컴포넌트 옆에 순수 렌더러 `settings_sub_node(title, children)`를 노출하므로 호스트가 트리 밖에서도 동일한 블록을 만들 수 있습니다. 또한 스타일시트를 지니지 않습니다: `.hk-settings-sub*` 규칙은 대화 상자와 본문이 등록하는 설정 시트와 함께 오므로, 둘 다 한 번도 마운트하지 않은 페이지에 렌더링된 하위 블록은 `h4`가 달린 스타일 없는 `div`처럼 보입니다. 그것은 이 컴포넌트의 결함이 아니라 계열의 패키징 사실이지만, 어휘의 한 조각을 단독으로 삽입하는 호스트를 놀라게 하는 유일한 점입니다.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

두 카드는 “미설정”과 “빈 문자열”이 같은 렌더링으로 합쳐진다는 것을 보여 주며, 이는 변수에서 제목을 보간하는 호스트에게 중요합니다: `""`를 특별 대우할 필요가 결코 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**속성** — `SettingsSub`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 제목이 있으면 블록은 카드의 `h3` 한 단계 아래인 실제 `h4`를 렌더링하므로 창은 진짜 2단계 개요를 가집니다. 제목이 없으면 제목이 아예 없어 — 블록은 개요에 아무것도 기여하지 않고 콘텐츠로만 접근할 수 있습니다 — 이름 없는 무리에 의도된 사용입니다.
- 제목 텍스트는 `title` 문자열 그대로입니다; 현지화하는 것은 없으므로, 번역된 UI는 호스트에서 번역해야 합니다.
- 컴포넌트는 role도, 랜드마크도, Tab 정지점도 추가하지 않습니다. 그 안에서 포커스 가능한 모든 것은 자식에서 오며, 블록 자체는 포커스를 받지도, 바쁨 상태를 안내하지도, 주변 폼 의미와 간섭하지도 않습니다.
- 래퍼가 `div`이므로 하위 블록은 랜드마크가 아닙니다: 스크린 리더가 영역으로 건너뛸 수 없습니다. 제목이 유일한 탐색 손잡이이며, 무리에 이름이 있을 때 제목을 설정해야 하는 이유입니다.
- `.hk-settings-sub*` 스타일링은 이 컴포넌트가 아니라 설정 시트와 함께 배포되므로, 설정 표면 밖의 하위 블록은 평범한 마크업으로 렌더링됩니다 — 구조가 먼저이고, 옷은 설정 창에서만 입습니다.

## 관련 컴포넌트

- [SettingsDialog](./settings-dialog.md) — 이 블록들이 창을 채우는 대화 상자이며, 블록의 클래스가 의존하는 설정 시트를 가져오는 컴포넌트입니다.
