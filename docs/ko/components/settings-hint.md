---
title: 설정 힌트
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint 설정 힌트

`HkSettingsHint`는 설정 창에서 컨트롤 아래에 오는 작고 흐린 설명 줄입니다: `p` 엘리먼트 하나로, 호스트가 그렇지 않으면 레이블의 툴팁이나 플레이스홀더에 밀어 넣었을 문장입니다. 설정 어휘 중 가장 작은 구성원이며 — 카드는 `SettingsGroup`, 제목 있는 블록은 `SettingsSub` — “이 컨트롤이 왜 있는지”와 “바꾸면 무슨 일이 일어나는지”가 아이콘 뒤에 숨는 대신 창 안의 평범한 산문으로 읽히도록 존재합니다.

- 컨트롤의 레이블에 속하지 않고 힌트 속성으로는 너무 긴 결과나 주의 사항에 사용하십시오: “Applies to every outgoing request”, “Requires a workspace restart” 등입니다.
- 오류 채널로 쓰지 마십시오: 힌트는 라이브 영역도 상태 role도 없는 정적 텍스트이므로, 검증 메시지는 필드 자체의 오류 표면에 속하며 여기가 아닙니다.
- 의도적으로 툴팁도 팝오버도 아닙니다 — 열리는 것도, 호버되는 것도, 포커스되는 것도 없습니다.

## 임포트

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint`는 Vue 배럴에서 그 자체로 그리고 `HSettingsHint`로 내보냅니다. Rust 쪽의 `SettingsHint`는 **`theme::` 멤버**이고 `SettingsHintProps`만 프렐루드되어 있으므로, 직접 표기는 컴파일할 때 실패합니다:

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope` — `rsx!`는 컴포넌트 블록을 프렐루드의 props 집합을 기준으로 해석하는데, 거기에는 props 타입만 있습니다.
- `rsx! { theme::SettingsHint { … } }`, 그리고 별칭 형태 `use hikari_components::theme as th;` + `th::SettingsHint` → `::`에서 `error: unexpected token`. 컴포넌트 블록은 경로가 아니라 맨 식별자를 받습니다.

이 페이지에서 컴파일 가능한 표기는 호출입니다: `VNode`를 반환하는 헬퍼 안에서 `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })`를 호출하고, 실제 엘리먼트의 `{expr}` 자식으로 삽입합니다. 모든 예제를 여는 광범위한 `use hikari_components::*;`가 나중 재임포트를 가리는 원인이므로, 어떤 별칭도 실패하는 두 형태를 고치지 못합니다.

## 컨트롤 아래의 한 문장

컴포넌트는 prop을 하나만, 오직 하나만 받습니다: `children`. 그 내용을 안에 담은 `<p class="hk-settings-hint">`를 렌더링할 뿐 그 밖의 것은 없습니다 — 래퍼 `div`도, 아이콘도, 숨은 라이브 영역 노드도 없습니다. 그것이 API 표면의 전부이며 의도적입니다: 힌트는 텍스트이고, *어떤* 텍스트가 들어갈지에 대한 모든 결정은 호스트의 몫입니다.

그 클래스는 이 줄을 시트의 흐리고 작은 활자로 만듭니다. 문장보다 풍부한 것 — 링크, 코드 샘플, 값 쌍 — 도 자식으로 여전히 동작하지만(문단은 평범한 플로 콘텐츠입니다), 힌트 안에 블록을 넣고 있는 자신을 발견한 호스트는 보통 대신 `SettingsSub`를 찾아야 합니다.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

두 카드는 같은 단일 문단입니다. Vue에서는 텍스트가 기본 슬롯이고, 미러에서는 `children`이며, Rust 카드가 이를 이름 있는 필드로 쓰는 이유입니다.

## 배치: 필드 아래 또는 블록 아래

힌트는 설명하는 컨트롤 바로 뒤, 같은 블록 안에 속하므로 읽기 순서는 컨트롤 → 결과입니다. 필드 한 무리 아래에 힌트가 여러 개 쌓이면, 그 무리는 보통 `SettingsSub` 제목을 원합니다. 그래야 설명 묶음에 이름이 생깁니다. 이름 없는 흐린 줄 다섯 개가 있는 창은 제목 있는 무리 두 개가 있는 창보다 훑기 어렵습니다.

힌트를 컨트롤 *앞*에 두는 것은 다른 진술입니다 — 필드에 대한 각주가 아니라 블록의 도입 문장이 됩니다. 둘 다 유효하지만, 유효하지 않은 것은 필요한 동작이 힌트에만 적히는 경우입니다. 흐린 텍스트는 건너뛰기 쉽기 때문입니다.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

페어는 하나의 제목 있는 무리에 놓이고, 각 힌트는 자기 레이블 바로 아래에 있습니다 — 읽기 순서가 핵심입니다. Rust 카드는 TSX 형태와 같은 필드 컴포넌트인 `Input`의 `label` prop으로 레이블을 전달합니다.

## 텍스트, 톤, 미러의 차이

힌트는 의도적으로 단색입니다. 톤 prop도, 심각도도, 아이콘도 없습니다: 시트의 흐린 색이 유일한 신호이고, 의미는 문장이 담아야 합니다. 창에 경고가 필요한 호스트는 컴포넌트가 색을 입혀 주기를 기대하지 말고 말로 밝혀야 하며(“Changing this restarts the workspace”), 경고가 실행 가능한 것이라면 흐린 텍스트가 아니라 동작 옆에 두어야 합니다.

**[D]** Vue 쪽과의 문서화된 차이 두 가지입니다. 미러는 컴포넌트 옆에 순수 렌더러 `settings_hint_node(children)`를 제공해 호스트가 트리 밖에서도 동일한 줄을 만들 수 있게 하며, 텍스트를 다시 감싸지 않고 자식 vnode를 그대로 통과시킵니다. 어휘의 나머지처럼 `.hk-settings-hint` 스타일링은 대화 상자나 본문이 등록하는 설정 시트와 함께 오므로, 둘 다 마운트하지 않은 페이지에 렌더링된 힌트는 평범한 문단입니다.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

두 카드는 현실적인 두 길이를 보여 줍니다: 절 하나와 문장 쌍 하나입니다. 그보다 긴 것은 창에서 산문처럼 읽히며, 아마도 창이 링크하는 문서에 들어가야 합니다.

<!-- api:start -->
## API

### Vue

### Rust

**속성** — `SettingsHint`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 접근성

- 힌트는 role도, `aria-live`도, 포커스 가능성도 없는 `<p>`입니다. 앞서는 컨트롤 뒤에 문서 순서로 읽히며, 배치가 중요한 이유가 바로 이것입니다: 컨트롤보다 먼저 읽히는 힌트는 잘못된 것을 설명합니다.
- 컨트롤에 설명으로 연결되어 있지 않습니다 — `aria-describedby` 관계도, id 관례도 없습니다. 스크린 리더가 필드와 함께 설명을 안내하길 원하는 호스트는 `aria-describedby`를 직접 설정하고 힌트 래퍼를 감싸 id를 주어야 합니다. 컴포넌트는 id를 렌더링하지 않기 때문입니다.
- 텍스트는 스타일로만 흐려져 있으므로 문장은 접근성 트리에서 온전한 강도로 남습니다: 흐림은 시각적 처리이지 노출 결정이 아닙니다.
- 오류나 상태 채널로 쓰지 마십시오: 라이브 영역이 없으므로 그 안에 바꿔 넣은 메시지는 안내되지 않습니다. 검증 피드백은 필드 자체의 오류 표면에 속합니다.
- 하나의 콘텐츠 계약 때문에 호스트가 실수로 `<button>`을 넣고 동작으로 안내되기를 기대할 수 없습니다 — 그것은 문단 안의 버튼이 될 뿐입니다. 블록에 컨트롤이 필요하면 `SettingsSub`를 찾으십시오.

## 관련 컴포넌트

- [SettingsDialog](./settings-dialog.md) — 이 줄들이 주석을 다는 창을 가진 설정 창이며, 힌트에 흐린 활자를 주는 설정 시트를 등록하는 컴포넌트입니다.
