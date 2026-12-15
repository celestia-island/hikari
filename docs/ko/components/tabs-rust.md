---
title: 탭 (Rust 버전)
icon: panel-top-bottom-dashed
component:
  layer: layer2
  group: menus-tabs
  order: 20
  rust: Tabs
  rust_parts: [TabPane]
---

# Tabs (Rust) 탭 (Rust 버전)

`Tabs`는 Rust 크레이트의 예전 탭 컨테이너입니다. `.hk-tabs` 박스의 `.hk-tabs-nav`가 트리거와 잉크 바를 담고 `.hk-tabs-content`가 패널을 담습니다. `TabPane`은 트리거 하나와 패널 하나를 제공하는 자식입니다. 이 페이지는 **Rust 크레이트 고유 컴포넌트(미러 이전의 원본)**을 문서화합니다. 기존 Rust 페이지가 계속 빌드되게 유지하며, 새 표면은 Vue 스트립인 [HkTabs](./tabs.md)를 써야 합니다.

`TabPane`에는 자체 페이지가 없습니다. 그것을 구동하는 컨테이너와 함께 여기서 문서화합니다.

- 이름을 공유하는 것이 함정입니다. [HkTabs](./tabs.md)와 그 Rust 미러 `SegmentedTabs`가 현재의 한 쌍입니다(`tablist` / `tabpanel` 의미, 미끄러지는 필 표시자, 방향키 탐색). 이 `Tabs`는 무관한, 더 오래된 Rust 컴포넌트이며 **Vue에서 그것을 미러하는 것은 아무것도 없습니다**. 이 모양을 렌더링하는 `HkTabs` 변형은 없습니다.
- 선언만 되고 비어 있는 `TabPosition` 변형(`Right` / `Bottom` / `Left`)은 클래스 이름만 바꾸고 `on_change`는 결코 호출되지 않습니다. 이 표면은 동작하는 스위치가 아니라 정적 컨테이너입니다. 둘 중 어느 것에든 기대기 전에 두 번째와 세 번째 절을 읽으십시오.
- 이미 이 모양을 렌더링하는 Rust 페이지를 옮기는 동안에는 이것을 쓰고, 새 쌍은 Vue 쪽의 [HkTabs](./tabs.md)이며 그 Rust 미러 `SegmentedTabs`는 segmented 변형만 다룹니다.

## 임포트

```rust
use hikari_components::*;          // Tabs, TabPane, TabPosition
use hikari_components::prelude::*; // TabsProps, TabPaneProps, rsx!, VNode
```

둘 다 일반 함수입니다: `Tabs(TabsProps { … })`와 `TabPane(TabPaneProps { … })`. `TabsProps`와 `TabPaneProps`는 프렐류드에 있고 `TabPosition`은 없습니다. `rsx!` 안에서는 모든 prop을 생략할 수 있습니다. `default_active`는 `""`, `tab_position`은 `TabPosition::Top`, `animated`는 `true`, `class` / `children`은 빈 문자열 / 빈 vnode로 기본값이 잡힙니다. 두 엘리먼트 슬롯은 실제로는 필수입니다. `Tabs`는 `children`에 `#[default]`가 없으므로 `rsx!` 자식 블록을 주어야 하며, `Some(…)`으로 감싸지 말고 **그대로** 써야 합니다(`children: rsx! { … }`).

**이 컴포넌트의 Rust 예제는 문서 게이트를 통과할 수 없습니다.** `Tabs`는 `props.children`을 **두 번** 렌더링하고(`.hk-tabs-nav-list` 안에 한 번, `.hk-tabs-content` 안에 한 번), 각 `TabPane`은 `Tabs`가 제공하는 컨텍스트에서 활성 플래그를 읽습니다. 펜스는 하나의 컴포넌트 본문과 그 뒤의 단일 `render_to_html()`로 감싸지는데, 펜스가 만드는 `TabPane`은 `Tabs`가 컨텍스트를 제공하기 전에 이미 생성됩니다(`#[component]`는 VNode를 만들 때 본문을 실행합니다). 그래서 거기서 패닉이 납니다:

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```
그 보고에서 `:134:54`는 rustc 자체의 출력입니다. 열 번호는 메시지 문자열이 아니라 `expect(` 호출의 시작을 가리킵니다.


두 반쪽은 각각 렌더링됩니다(`children`을 비운 `Tabs`, `provide_context(Signal::new(…))`를 준 `TabPane`). 하지만 펜스에서 둘을 중첩하려면 자식을 만들기 전에 signal을 손으로 시드해야 하고, 그것은 이 컴포넌트의 자연스러운 흐름이 결코 만들지 않는 형태입니다. 그래서 이 페이지에는 크레이트 고유 컴포넌트를 위한 **펜스가 없습니다**. 호출 모양과 생성되는 마크업은 아래의 산문과 인라인 코드로 설명합니다.

## 컨테이너가 렌더링하는 것

`Tabs`는 루트에 클래스 목록 하나를 씁니다. `hk-tabs`, 위치 클래스(`hk-tabs-top` / `hk-tabs-right` / `hk-tabs-bottom` / `hk-tabs-left`), `animated`가 참이면 `hk-tabs-animated`, 그다음 `class`이며, prop에서 파생되는 다른 것은 없습니다.

그 안에는 고정된 순서의 자식 둘이 있습니다:

- `.hk-tabs-nav`가 `.hk-tabs-nav-list[role="tablist"]`를 담는데 그 자식이 **다시 한 번** `props.children`이며, `.hk-tabs-ink-bar`도 담습니다. 잉크 바는 리터럴 `transform: translateX(...)`를 나릅니다. 플레이스홀더 문자열이 그대로 전달되므로 아무것도 배치하지 않습니다. Rust에는 측정 단계가 없습니다.
- `.hk-tabs-content`는 `role="tabpanel"`과 다시 한 번 `props.children`을 나릅니다.

콘텐츠 영역이 내비게이션과 같은 자식 리스트이므로, pane이 `TabPane`인 `Tabs`는 모든 pane의 트리거 쌍과 모든 pane의 본문을 **두 영역 모두에** 갖습니다. 컨테이너 안에는 pane별 가시성 규칙이 없습니다. pane의 열림 상태를 결정하는 것은 `TabPane` 자신의 `aria-hidden` / 활성 클래스뿐이고, 콘텐츠 영역은 `children`이 만들어 낸 것을 무엇이든 렌더링합니다. 패널 하나만 보이게 하려면 두 영역을 직접 레이아웃하십시오.

## `TabPane`과 그것이 필요로 하는 컨텍스트

`TabPane`은 자급자족이 아닙니다. `use_context::<Signal<String>>()`를 호출하고, 제공한 것이 없으면 **패닉**합니다:

```
thread 'main' panicked at packages/components/src/navigation/tabs.rs:134:54:
TabsContext not found
```

그 컨텍스트를 제공하는 것은 `Tabs`뿐이고, 그것도 `Tabs` 자체가 렌더링하는 동안에만입니다. 따라서 의도된 호출 모양은 렌더링 중인 `Tabs`의 직계 자식으로서의 `TabPane`이며, 결코 혼자 있는 `TabPane`도, 컨테이너 자체 렌더보다 먼저 평가되는 `TabPane`도 아닙니다. `Tabs`는 `default_active`로 시그널을 시드하고 다시는 쓰지 않으므로 활성 pane은 **마운트 시점의 상수**입니다. 바깥에서 보이는 탭을 바꿀 방법이 없고, 변경을 보고하는 이벤트도 없습니다.

pane은 두 노드를 하나의 프래그먼트로 렌더링합니다:

- `div.hk-tabs-tab[role="tab"]`로 `data-key` = `item_key`, `aria-selected` = active, `aria-disabled` = `disabled`, 상황에 맞는 `hk-tab-active` / `hk-tab-disabled` 클래스, 선택적인 `icon` 주위의 `span.hk-tabs-tab-icon`, 그리고 `tab`을 담는 `span.hk-tabs-tab-label`을 가집니다.
- `div.hk-tabs-tabpane[role="tabpanel"]`로 `data-key`, 활성이 아닐 때 `aria-hidden` = `"true"`, `hk-tabpane-active` / `hk-tabpane-inactive` 클래스, 그리고 **활성인 동안에만** 렌더링되는 `children`을 가집니다(비활성 pane의 본문은 엘리먼트 안의 빈 vnode입니다).

`item_key`는 컨테이너의 `default_active`와 평범한 문자열로 비교되며, pane의 유일한 정체성이기도 합니다. 키를 공유하는 두 pane은 둘 다 동시에 활성입니다.

의도된 호출 모양은 컨테이너에 그 prop들(`default_active`, `tab_position`, `animated`, `class`, `on_change`)을 주고 pane들을 담은 **그대로의** `children` 블록 하나를 주는 것입니다. 각 pane은 `item_key`, `tab`, `disabled`, `icon`, 그대로의 `children` 블록, `class`를 나릅니다.

## 움직이지 않는 prop

`TabPosition::Right` / `Bottom` / `Left`는 루트의 위치 클래스만 바꿉니다. 내비게이션은 스타일시트가 위치 클래스로 만드는 것이 전부이고, 잉크 바는 항상 비어 있으며, 콘텐츠 영역은 항상 내비게이션을 따릅니다. 따라서 세 변형은 레이아웃이 아니라 클래스 이름에서 다릅니다.

`animated`도 마찬가지로 `hk-tabs-animated`를 더하거나 뺄 뿐입니다. 여기서 잉크 바를 읽거나 pane을 측정하는 Rust 코드는 없습니다. `on_change`는 선언되고 결코 호출되지 않습니다. 두 컴포넌트 어느 쪽도 그것을 어디에도 배선하지 않고, 어차피 선택은 바뀔 수 없습니다(위를 보십시오).

`TabPane::icon`은 자유 형식의 `Element`로, 주어진 그대로 16px 정도의 아이콘 셀에 감싸집니다. 원하는 크기로 글리프를 렌더링하십시오. `disabled`는 `aria-disabled`와 클래스에 도달하지만 실제 `disabled` 속성에는 도달하지 않습니다. 트리거가 `div`라서 포커스를 받을 수 있고 클릭 가능해 보이는 채로 남으며, 누름을 막는 것은 아무것도 없습니다.

<!-- api:start -->
## API

### Rust

**속성** — `Tabs`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `tab_position` | `TabPosition` | `TabPosition::Top` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |


**속성** — `TabPane`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `tab` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 접근성

- 두 역할은 이 표면의 좋은 부분입니다. 내비게이션이 `role="tablist"`를 나르고, 각 `TabPane`이 `data-key`와 `aria-selected`를 가진 `role="tab"`을 기여하며, 그 본문은 비활성 동안 `aria-hidden`을 가진 `role="tabpanel"`입니다. 따라서 시각적 상태가 컨테이너로 구동되지 않더라도 스크린 리더는 그 패턴을 얻습니다.
- **이름이 없습니다.** tablist에는 `aria-label`이 없고 각 탭에는 `id` / `aria-controls`가 없으며, 패널에는 `aria-labelledby`가 없습니다. 어느 쪽도 탭을 자기 패널에 연결하지 않으므로 보조 기술이 패턴의 두 절반을 이을 수 없고, 여러 스트립이 있는 페이지는 이름 없는 `tablist` 여러 개를 만듭니다.
- **비활성화가 진짜 비활성화가 아닙니다.** `disabled`는 `div[role="tab"]`에 `aria-disabled`를 씁니다. 네이티브 `disabled`도, `tabindex` 관리도, 핸들러도 없으므로 상태는 알려지지만 강제되지는 않습니다.
- **키보드로 조작할 수 있는 것이 없습니다.** 역할이 붙은 `div`는 네이티브 활성화를 나르지 않으므로 방향키 걷기도, 로빙 `tabindex`도, 포커스 관리도 없습니다. 호스트가 동작을 더하지 않는 한 이 스트립은 무효이며, 호스트는 동작하는 선택 모델 없이는 그것을 더할 수 없는데 이 컴포넌트에는 그런 모델이 없습니다.
- **중복 콘텐츠.** 같은 자식이 두 영역 모두에 그려지므로, 컨테이너를 설계대로 쓸 때 패널이 문서에 두 번 존재합니다. 이 컴포넌트로 만든 페이지를 배포하기 전에 DOM에서 탭과 패널을 세어 보십시오.

## 관련 컴포넌트

- [HkTabs](./tabs.md) — Vue 쪽의 현재 스트립과, segmented 변형을 위한 그 Rust 미러 `SegmentedTabs`입니다.
- [Menu (Rust)](./menu-rust.md) — 같은 가족의 형제 크레이트 고유 컨테이너로, 같은 시대에 만들어졌고 Vue 별명에서 같은 방식으로 벗어나 있습니다.
- [AdaptiveTabs](./adaptive-tabs.md) — 좁은 화면에서도 옵션에 닿을 수 있게 유지해야 하는 탭 바의 현재 답입니다.
