---
title: 정보 모달
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal 정보 모달

`HkAboutModal`은 라이브러리의 버전 / "About this build" 창입니다. 전체 내용이 브랜딩 카드인 30rem 중앙 정렬 대화 상자로, 로고 타일 또는 이미지, 앱 이름과 버전, 크레딧 문장, 컴포넌트 버전 스펙 카드, 라이선스와 사이트 링크 행, 법정 표시, 저작권 줄로 이루어집니다. 그 카드가 `AboutBody`이고, 대화 상자는 이를 마운트하는 [Modal](./modal.md) 그 이상도 그 이하도 아니므로, About 대화 상자와 데스크톱 설정 패널은 갈라지는 두 사본 대신 하나의 본문을 렌더링합니다.

- 메뉴의 "About" 행, 푸터 버전 칩, 또는 모든 콘솔이 결국에는 갖게 되는 도움말 버튼에서 쓰십시오. 표면은 읽기 전용이고 폼이 없으며 나가는 길이 하나뿐입니다.
- 호스트가 이미 프레임을 소유하고 있으면 — 설정 패널, 키오스크 오버레이, 서랍 — `AboutBody`를 직접 조합하십시오. 창 크롬, 닫는 경로, 폭은 모두 [Modal](./modal.md)의 것이며, 이 페이지는 대화 상자 자체의 props와 카드의 계약을 문서화합니다.
- 이 창을 여는 버전 칩은 이 컴포넌트가 아닙니다. 헤더나 밴드의 버튼, 예를 들어 [StatusBar](./status-bar.md)의 버전 셀입니다.

## 임포트

```tsx
import {
  HkAboutModal,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // AboutModalProps, VNode, VText
use tairitsu_vdom::VElement;
```

`HkAboutModal`은 Vue 배럴에 전체 이름과 `HAboutModal` 별칭으로 들어 있습니다. Rust 미러는 `theme::` 멤버로, 크레이트 루트에도 prelude에도 없으며, 코드 예시 검사기가 이를 충분히 강하게 못 박고 있어 적어 둘 가치가 있습니다. 이 트리에서 세 가지 뻔한 표기를 컴파일하면:

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`이고, 가장 가까운 이름이 `AboutModalProps`라는 노트가 붙습니다. `rsx!`는 컴포넌트 블록을 prelude의 props 집합으로 해석하는데, prelude에는 `*Props` 타입만 있습니다.
- `rsx! { theme::AboutModal { … } }`, 그리고 `use hikari_components::theme as th;` + `th::AboutModal` → `::`를 가리키는 `error: unexpected token`입니다. 컴포넌트 블록은 베어 **식별자**를 받으며 경로는 받지 않습니다.
- 나중에 쓴 `use hikari_components::theme::AboutBody;`(또는 `AboutModal`)도 prelude를 쫓아낼 수 없습니다. 모든 예제는 포괄 `use hikari_components::*;`로 시작하고, `rsx!` 매크로는 여전히 prelude의 props 집합을 참조하며, 같은 말단 이름의 두 번째 `use`는 그에 의해 가려집니다.

그래서 코드 예시의 표기는 완전 경로를 쓴 함수 호출입니다. `VNode`를 반환하는 헬퍼 안의 `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })`이고, 래퍼는 `tairitsu_vdom::VElement`로 만들며 헬퍼를 실제 요소의 `{expr}` 자식으로 넣습니다. `AboutModalProps` 자체는 prelude에 *있으므로* 평범한 `AboutModalProps { … }` 형태도 쓸 수 있습니다. 경로가 필요한 것은 컴포넌트를 이름 붙일 때입니다.

## 기본값은 닫힘, 그리고 닫기의 의미

`open`은 기본값이 `false`인 제어 플래그이고, 닫힌 대화 상자는 빈 vnode를 반환합니다. 호스트는 한 번 마운트하고 플래그를 뒤집으면 됩니다. 내부에서 스스로 가시성을 관리하는 것도 없고 명령형 `show()`도 없습니다.

나가는 통로는 `on_open_change` 하나뿐입니다. 제목 표시줄의 ✕와 오버레이 누름이 모두 `false`로 이것을 호출하고, 호스트가 `open`을 다시 씁니다. 본문에서는 아무것도 발생시키지 않으며, 카드의 모든 링크는 창을 이동시키지 않고 새 탭에서 열리므로(`target="_blank"`, `rel="noopener noreferrer"`) 링크를 읽다가 카드가 실수로 닫히는 일이 없습니다. Escape와 오버레이 누름은 미러링된 `Modal`의 것이며, 닫기와 포커스 계약의 전체 내용은 [Modal](./modal.md)을 보십시오.

```hikari rust
fn closed_by_default() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {closed_by_default()} } }
```

위 카드는 정지 상태입니다. `open`이 설정되지 않아 프래그먼트가 비어 있고 화면에는 페이지밖에 없습니다. 뒤따르는 Rust 카드는 `open: true`를 넘기고, 호스트가 플래그를 다시 쓴 뒤 렌더링하는 모습을 보여 줍니다.

## 아이덴티티, 크레딧과 스펙 카드

헤더는 고정되고 순서가 있습니다. 로고 마크(`logoSrc`가 있으면 `alt=""`를 가진 `img`, 없으면 앱 이름의 첫 글자를 대문자로 바꾼 타일), 앱 이름을 담은 `h2`, 그리고 현지화된 "Version" 단어와 `version`으로 만든 버전 줄이 차례로 옵니다. `tagline`은 `aria-hidden` `·` 구분자 뒤에 그 줄에 합류합니다.

크레딧 블록은 `credits`가 비어 있지 않거나 `description`이 비어 있지 않으면 열리고, 그렇지 않으면 닫힙니다. 크레딧은 리터럴 `text` 런이거나 `name`이며, `href`가 있는 이름은 실제 링크, 없는 이름은 `.s-about-modal-credit-name` 일반 스팬이고, 둘 다 없는 조각은 버려집니다. 스펙 카드는 컴포넌트마다 레이블/값 행 하나입니다. `value`는 모노 셀에 렌더링되고 `meta`는 별도의 톤 필이며, **빈 `value`는 모노 셀을 완전히 없앱니다**. 보고할 것이 없는 컴포넌트가 `unknown` 버전 문자열 대신 빨간 `danger` 레이블 하나로 읽히는 방식이 바로 이것입니다.

```hikari rust
fn with_versions() -> VNode {
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        component_versions: vec![
            hikari_components::theme::AboutComponentVersion {
                label: "WebUI".to_string(),
                value: "0.12.3".to_string(),
                meta: Some("production".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Positive),
            },
            hikari_components::theme::AboutComponentVersion {
                label: "Node engine".to_string(),
                value: String::new(),
                meta: Some("not wired up".to_string()),
                meta_tone: Some(hikari_components::theme::AboutMetaTone::Danger),
            },
        ],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {with_versions()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutComponentVersion } from "@celestia-island/hikari";

const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    componentVersions={versions}
    onUpdate:modelValue={() => {}}
  />
);
```
행 계약의 두 가지 갈래가 거기서 모두 보입니다. 긍정적인 환경 필이 붙은 버전과, 값이 비어 모노 셀이 사라진 연결되지 않은 엔진입니다. 톤은 제어된 값(`meta_tone`)이며 텍스트에서 추론되지 않습니다. `"unknown"`이라는 단어를 넘긴 호스트는 레이블만 있는 형태가 아니라 모노 폰트의 그 단어를 얻습니다.

## 링크, 법정 표시와 프레임의 델타

라이선스와 외부 링크는 하나의 렌더러를 공유합니다. 비어 있지 않은 목록은 각각 칩 그룹(`data-slot="licenses"` / `"links"`)이 되고, `label`도 `icon`도 없는 항목은 걸러집니다. 이 필터는 이름이 원시 URL뿐인, 보이지 않지만 포커스 가능한 앵커가 배포되지 않도록 정확히 그 목적으로 존재합니다. `face`가 표현 방식을 고릅니다. `chip`(기본 고스트 태그), `plain`(맨 텍스트), `accent`(기본 색의 맨 텍스트)입니다. 접근 가능한 이름은 한 가지 순서로 정해집니다. 명시적 `aria_label`, 그다음 레이블, 그다음 아이콘만 있는 항목의 브랜드 이름, 마지막으로 원시 `href`입니다.

`filings_as_chips`는 법정 링크(`footer_links`)를 맨 푸터 텍스트 행에서 꺼내 자체 `data-slot="filings"` 칩 그룹으로 옮깁니다. 데스크톱 표면의 상시 방향은 칩이고, 모달의 기본값은 일반 행입니다. 저작권 푸터는 언제나 `© {year} {holder}`를 읽는 음소거된 `Badge`로 렌더링되며, holder는 앱 이름으로 대체됩니다.

**[D]** Vue 대화 상자와 Rust 미러 사이의 네 가지 차이로, 모두 의도된 것입니다:

- **브랜드 글리프가 없습니다.** 팩된 lucide 세트에는 GitHub 마크가 없어서 선행 아이콘이 렌더링되는 일이 없고 `s-about-modal-link-has-icon`도 결코 출력되지 않습니다. 그러면 아이콘만 있는 링크는 보이지 않지만 포커스 가능해지므로, 미러는 브랜드 *이름*("GitHub")을 보이는 텍스트로 출력합니다. Vue가 접근 가능한 이름으로 쓰는 것과 같은 문자열입니다.
- **`backdrop`은 팩터리가 아니라 `Element`입니다.** Vue는 레이어가 살아 있는 서브트리를 다시 만들 수 있도록 `() => unknown`을 받지만, 미러는 서브트리 자체를 받고 여전히 잘라내기와 포인터 무력화만 맡습니다.
- **연도는 시계 변환으로 구합니다.** Vue는 `new Date().getFullYear()`를 읽지만, 미러는 `platform::now_timestamp()`를 순수 민력 달력 변환기에 통과시킵니다. 따라서 값은 테스트에서 결정적이고 브라우저에서는 여전히 실시간입니다.
- **제목 대체값은 i18n 번들에서 옵니다.** 미러는 Vue의 컨텍스트 대신 `hikari-i18n`을 통해 `components.hk.aboutModal.title`을 읽습니다. 프레임 자체는 미러링된 `Modal`이며, 그래서 `content_class`, 헤더 슬롯, 창 수준 머티리얼 슬롯이 여기에 없습니다.

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
fn fully_furnished() -> VNode {
    let link = hikari_components::theme::AboutLink {
        label: Some("SySL-1.0".to_string()),
        href: "https://example.com/license".to_string(),
        face: Some(hikari_components::theme::AboutLinkFace::Chip),
        ..Default::default()
    };
    let home = hikari_components::theme::AboutLink {
        label: None,
        href: "https://example.com/home".to_string(),
        icon: Some(hikari_components::theme::AboutLinkIcon::Github),
        aria_label: Some("Project home".to_string()),
        ..Default::default()
    };
    let about = hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps {
        open: true,
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits: vec![hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        }],
        licenses: vec![link],
        links: vec![home],
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![about])
}
rsx! { div { {fully_furnished()} } }
```

```hikari tsx
import { HkAboutModal, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
];
const licenses: HAboutLink[] = [{ label: "SySL-1.0", href: "https://example.com/license" }];
const links: HAboutLink[] = [{ href: "https://example.com/home", icon: "github", ariaLabel: "Project home" }];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutModal
    modelValue
    appName="Celestia Island"
    version="0.12.3"
    credits={credits}
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
    onUpdate:modelValue={() => {}}
  />
);
```

아이콘만 있는 항목은 `aria-label="Project home"`을 가지면서 링크 텍스트로 "GitHub"를 출력합니다(위의 미러 델타). 레이블이 있는 항목은 Vue가 해석하는 그대로 자기 텍스트를 접근 가능한 이름으로 유지합니다. `filings_as_chips`가 설정되어 있어 법정 표시는 `filings` 칩 그룹으로 나타나고, `text` 런과 이름들이 이어져 크레딧 줄은 한 문장처럼 읽힙니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `appName` | `String` | — | ✓ |
| `version` | `String` | — | ✓ |
| `logoSrc` | `String` | `undefined` | — |
| `tagline` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `credits` | `Array as PropType<HAboutCredit[]>` | `() => []` | — |
| `licenses` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `componentVersions` | `Array as PropType<HAboutComponentVersion[]>` | `() => []` | — |
| `copyright` | `String` | `undefined` | — |
| `links` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `footerLinks` | `Array as PropType<HAboutLink[]>` | `() => []` | — |
| `filingsAsChips` | `Boolean` | `false` | — |
| `backdrop` | `Function as PropType<() => unknown>` | `undefined` | — |
| `title` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**속성** — `AboutModal`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Modal title override (Vue: `title`, defaulting to "About"). |
| `app_name` | `String` | `""` | Every `HkAboutBody` branding prop, passed through verbatim. |
| `version` | `String` | `""` | — |
| `logo_src` | `Option<String>` | `None` | — |
| `tagline` | `Option<String>` | `None` | — |
| `description` | `Option<String>` | `None` | — |
| `credits` | `Vec<AboutCredit>` | `[]` | — |
| `licenses` | `Vec<AboutLink>` | `[]` | — |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | — |
| `copyright` | `Option<String>` | `None` | — |
| `links` | `Vec<AboutLink>` | `[]` | — |
| `footer_links` | `Vec<AboutLink>` | `[]` | — |
| `filings_as_chips` | `bool` | `false` | — |
| `backdrop` | `Option<Element>` | `None` | — |
| `children` | `Option<Element>` | `None` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired when the user asks to close (Vue: `update:modelValue`); the shell only ever requests `false`. |

<!-- api:end -->

## 접근성

- 창은 미러링된 `Modal`입니다. `role="dialog"`, `aria-modal="true"`, 그리고 제목(`title`, 또는 현지화된 "About" 대체값)에서 가져온 `aria-label`이 붙습니다. 따라서 제목이 없는 대화 상자는 접근 가능한 이름이 없습니다. 대체값을 유지하거나 제목을 넘기십시오.
- 카드는 앱 이름을 담은 `h2`로 시작하고, 저작권이 배지를 담은 `footer` 요소로 닫습니다. 스크린 리더 사용자는 크레딧 산문을 지나가지 않고 제목으로 건너뛸 수 있습니다.
- 모든 링크는 `target="_blank"`와 `rel="noopener noreferrer"`를 가진 실제 `<a href>`입니다. 레이블이 있는 링크는 레이블로 이름이 붙고, 아이콘만 있는 링크는 명시적 `aria_label`, 없으면 브랜드 이름을 씁니다. 레이블도 아이콘도 없는 항목은 렌더링 전에 제거되므로 이름 없는 포커스 대상이 생기는 일이 없습니다.
- 스펙 카드는 표나 정의 목록이 아닌 행 마크업(`span`들)이라 그룹으로 낭독되는 일이 없습니다. 버전을 집합으로 소개해야 하는 호스트는 창 내용 위에 자체 캡션이 붙은 제목을 두어야 합니다.
- `tagline` 구분자는 `aria-hidden`이라 버전 줄은 점을 읽지 않고 "Version 0.12.3, The island console"로 읽힙니다. 로고 `img`는 `alt=""`를 가지며, 글자 대체값은 레이블 없는 본문 텍스트입니다.
- 미러링된 프레임은 `role`, `aria-modal`, `tabindex="-1"`을 제공하지만 **포커스 트랩도 포커스 복원도 없습니다**. Rust 호스트가 창이 열릴 때 포커스를 두고, `on_open_change(false)`가 발생하면 여는 요소로 되돌려 놓습니다.

## 관련 컴포넌트

- [Modal](./modal.md) — 이 대화 상자가 감싸는 창이며, 폭, ✕, 오버레이 누름, Escape, 그리고 대화 상자가 위임하는 포커스 장치의 소유자입니다.
