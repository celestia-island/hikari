---
title: 정보 본문
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody 정보 본문

`HkAboutBody`는 [AboutModal](./about-modal.md) 안의 브랜딩 카드입니다. 로고 마크, 앱 이름과 버전 줄, 크레딧 문장, 컴포넌트 버전 행, 라이선스와 링크 그룹, 법정 표시와 저작권 푸터로 이루어집니다. 이 컴포넌트가 따로 내보내지는 이유는, 이미 프레임을 가진 호스트 — 늘 쓰이는 예가 데스크톱 설정 패널입니다 — 가 창을 열지 않고 이 본문을 직접 마운트하기 때문입니다. 그러면 모달과 패널이 서로 어긋나며 갈라지는 두 구현이 아니라 하나의 구현을 렌더링합니다.

- 표면이 이미 패널, 서랍 또는 키오스크 오버레이이고 *내용*만 필요할 때 마운트하십시오. 호스트가 가운데 정렬된 창과 그 닫기 장치까지 필요하면 [AboutModal](./about-modal.md)을 마운트하십시오.
- 본문은 열림 상태를 갖지 않습니다. 주어진 그대로를 그리고, 어디에 둘지와 언제 사라질지는 호출 지점이 결정할 일입니다.
- 단순히 대화 상자를 여는 버전 칩은 [StatusBar](./status-bar.md)의 `footer` 밴드를 참고하십시오. 이 페이지는 카드 그 자체입니다.

## 임포트

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody`는 Vue 배럴에서 그 이름과 `HAboutBody`로, 그리고 배열이 받는 `HAbout*` 인터페이스와 함께 제공됩니다. Rust 쪽에서 `AboutBody`는 **`theme::` 멤버**이며, 그 위치가 임포트 이야기의 전부입니다. prelude는 props 타입만, 그것도 정확히 props 타입만 공개합니다. 이 트리에서 그럴듯한 표기들을 컴파일해 보면 다음과 같습니다:

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`이고, 컴파일러는 가장 가까운 이름으로 `AboutModalProps`를 가리킵니다. `rsx!` 블록은 prelude를 통해 해석되는데 prelude에는 `AboutBodyProps`만 있기 때문입니다.
- `rsx! { theme::AboutBody { … } }` 및 `use hikari_components::theme as th;` + `th::AboutBody` → `::`에서 `error: unexpected token`입니다. 컴포넌트 블록은 베어 식별자를 받고 경로는 받지 않습니다.
- 포괄 `use hikari_components::*;` 뒤에 쓴 `use`는 가려지므로, 늦은 임포트로는 두 표기 모두 구제되지 않습니다.

컴파일되고 이 문서의 모든 코드 예시가 쓰는 것은 **완전 경로를 쓴 함수 호출**입니다. `VNode`를 반환하는 헬퍼 안의 `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })`이고, 그 헬퍼를 `tairitsu_vdom::VElement`로 만든 실제 요소의 `{expr}` 자식으로 넣습니다. `AboutBodyProps` 타입 자체는 prelude에 있으므로, 타입만 이름 붙이는 호스트에는 경로가 필요하지 않습니다.

## 아이덴티티 블록

카드는 언제나 헤더로 시작합니다. 로고 마크가 먼저 오는데, `logoSrc`가 있으면 `src`와 `alt=""`를 가진 `img`를 렌더링하고, 없으면 `app_name`의 첫 글자를 대문자로 바꾼 타일을 쓰며, 이름이 비어 있으면 타일을 비워 둡니다. 이어서 앱 이름을 `h2`로, 그다음 버전 줄을 렌더링합니다. 버전 줄은 현지화된 "Version" 단어와 `version`이며, `tagline`이 설정되어 있고 비어 있지 않으면 `aria-hidden` `·` 뒤에 붙습니다.

Vue가 둘 다 필수로 표시하는데도 미러에서는 `app_name`과 `version` 모두 기본값이 빈 문자열이라, 이를 빠뜨린 Rust 호스트는 컴파일 오류 대신 빈 제목을 얻게 됩니다. 둘 다 전달하십시오. `description`은 크레딧 블록 아래의 두 번째 중앙 정렬 줄이며 헤더와 독립적입니다.

```hikari tsx
import { HkAboutBody } from "@celestia-island/hikari";

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    tagline="The island console"
    description="A general-purpose host for the island's services."
  />
);
```

```hikari rust
fn identity_card() -> VNode {
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        tagline: Some("The island console".to_string()),
        description: Some("A general-purpose host for the island's services.".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identity_card()} } }
```

`description`만으로도 크레딧 블록이 열립니다. 크레딧이 하나도 없어도 마찬가지인데, 조건이 `credits.len() > 0 || description is non-empty`이기 때문입니다. 따라서 빈 description 문자열은 아무것도 보태지 않지만, 비어 있지 않은 description은 혼자서 블록을 렌더링합니다.

## 크레딧, 스펙 행과 링크

크레딧 줄은 호스트가 로케일마다 문구와 순서를 정할 수 있도록 조각으로 조립한 문장입니다. 조각은 리터럴 `text` 런이거나 `name`이며, `href`가 있는 `name`은 조각 자체의 `face`를 가진 실제 링크가 되고, `href`가 없는 이름은 `.s-about-modal-credit-name` 일반 텍스트로 렌더링됩니다. 두 필드가 모두 없는 조각은 줄을 만들기 전에 버려지고, 살아남은 조각이 없는 줄은 아예 렌더링되지 않습니다.

스펙 카드는 `component_versions`입니다. 컴포넌트마다 행 하나이고, 레이블과 값 셀로 이루어집니다. 값 셀은 모노 `value`를 담고, 설정되어 있으면 `meta` 톤 필도 담습니다. **`value`가 비어 있으면 모노 셀이 사라지며**, 이는 보고할 버전이 없는 컴포넌트를 위한 의도된 형태입니다. 그러면 행은 톤 필 레이블만 있는 것처럼 읽힙니다. `meta_tone`은 `neutral`(기본값), `positive`, `caution`, `danger` 중 하나이고 텍스트에서 추론되는 일은 없습니다.

```hikari tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit } from "@celestia-island/hikari";

const credits: HAboutCredit[] = [
  { text: "Built by " },
  { name: "Celestia Island", href: "https://example.com", face: "plain" },
  { text: ", maintained by " },
  { name: "the island team" },
];
const versions: HAboutComponentVersion[] = [
  { label: "WebUI", value: "0.12.3", meta: "production", metaTone: "positive" },
  { label: "Gateway", value: "control-7c1e2a4", meta: "staging", metaTone: "caution" },
  { label: "Node engine", value: "", meta: "not wired up", metaTone: "danger" },
];

export default () => (
  <HkAboutBody appName="Celestia Island" version="0.12.3" credits={credits} componentVersions={versions} />
);
```

```hikari rust
fn credits_card() -> VNode {
    let credits = vec![
        hikari_components::theme::AboutCredit {
            text: Some("Built by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("Celestia Island".to_string()),
            href: Some("https://example.com".to_string()),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            text: Some(", maintained by ".to_string()),
            ..Default::default()
        },
        hikari_components::theme::AboutCredit {
            name: Some("the island team".to_string()),
            ..Default::default()
        },
    ];
    let versions = vec![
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
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        credits,
        component_versions: versions,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {credits_card()} } }
```

두 카드는 같은 조각으로 같은 문장을 만듭니다. 눈에 띄는 차이는 미러의 것으로, 아이콘만 있는 링크는 브랜드 이름을 텍스트로 출력합니다(아래 델타 참고). 위의 크레딧 이름이 `face`가 요청하지 않는 한 칩이 아니라 일반 텍스트인 것도 같은 이유입니다.

## 링크, 법정 표시, 배경과 미러의 델타

`licenses`와 `links`는 각각 원시 목록이 비어 있지 않을 때 칩 그룹으로 렌더링되며, 가시성 필터는 각 그룹 안에서 적용됩니다. `label`도 `icon`도 없는 항목은 버려지므로, 이름이 원시 URL인 보이지 않지만 포커스 가능한 앵커가 배포되는 일은 없습니다. `face`는 표현 방식으로 `chip`(기본값, 고스트 태그), `plain`(맨 텍스트), `accent`(기본 색의 맨 텍스트) 중 하나이고, 접근 가능한 이름은 `aria_label`, 레이블, 아이콘의 브랜드 이름, 원시 `href` 순서로 정해집니다.

`footer_links`는 법정 표시로 두 가지 형태가 있습니다. `filings_as_chips`는 이를 자체 `data-slot="filings"` 칩 그룹으로 렌더링하고(데스크톱 방향), 기본값은 맨 `.s-about-modal-footer-links` 텍스트 행을 렌더링합니다(모달 방향). 저작권은 조건 없이 렌더링되며, `© {year} {holder}`를 읽는 음소거된 `Badge`이고, holder는 `copyright`이거나 없으면 `app_name`입니다.

**[D]** 미러가 Vue와 갈라지는 지점으로, 모두 의도된 것입니다. **브랜드 글리프가 없습니다.** 팩된 lucide 세트에는 GitHub 마크가 없어서, 아이콘만 있는 링크는 마크 대신 "GitHub"를 텍스트로 표시합니다. `backdrop`은 `Element`이고(Vue는 팩터리를 받습니다) `aria-hidden`인, 잘리고 포인터가 무력한 형제 레이어를 탑니다. 연도는 `new Date().getFullYear()` 대신 `platform::now_timestamp()`에서 순수 달력 변환기를 거쳐 계산합니다. 그리고 가시성/aria/톤 규칙은 순수 함수(`about_visible_links`, `about_link_aria_label`, `about_meta_tone`, …)로 내보내므로 호스트가 같은 결정을 미리 계산할 수 있습니다. 한 가지 비대칭도 분명히 적어 둘 가치가 있습니다. `children`(호스트 꼬리 콘텐츠, Vue의 기본 슬롯)은 미러에서 `Option<Element>`이고, 저작권 푸터 뒤에 덧붙습니다.

```hikari tsx
import { HkAboutBody, type HAboutLink } from "@celestia-island/hikari";

const licenses: HAboutLink[] = [
  { label: "SySL-1.0", href: "https://example.com/license" },
  { label: "BUSL-1.1", href: "https://example.com/busl", face: "plain" },
];
const links: HAboutLink[] = [
  { label: "celestia.example", href: "https://example.com", face: "accent" },
  { href: "https://example.com/home", icon: "github", ariaLabel: "Project home" },
];
const filings: HAboutLink[] = [{ label: "Privacy", href: "https://example.com/privacy", face: "accent" }];

export default () => (
  <HkAboutBody
    appName="Celestia Island"
    version="0.12.3"
    copyright="Celestia Island contributors"
    licenses={licenses}
    links={links}
    footerLinks={filings}
    filingsAsChips
  />
);
```

```hikari rust
fn links_card() -> VNode {
    let licenses = vec![
        hikari_components::theme::AboutLink {
            label: Some("SySL-1.0".to_string()),
            href: "https://example.com/license".to_string(),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: Some("BUSL-1.1".to_string()),
            href: "https://example.com/busl".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Plain),
            ..Default::default()
        },
    ];
    let links = vec![
        hikari_components::theme::AboutLink {
            label: Some("celestia.example".to_string()),
            href: "https://example.com".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        },
        hikari_components::theme::AboutLink {
            label: None,
            href: "https://example.com/home".to_string(),
            icon: Some(hikari_components::theme::AboutLinkIcon::Github),
            aria_label: Some("Project home".to_string()),
            ..Default::default()
        },
    ];
    let card = hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps {
        app_name: "Celestia Island".to_string(),
        version: "0.12.3".to_string(),
        copyright: Some("Celestia Island contributors".to_string()),
        licenses,
        links,
        footer_links: vec![hikari_components::theme::AboutLink {
            label: Some("Privacy".to_string()),
            href: "https://example.com/privacy".to_string(),
            face: Some(hikari_components::theme::AboutLinkFace::Accent),
            ..Default::default()
        }],
        filings_as_chips: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {links_card()} } }
```

미러의 아이콘만 있는 항목은 Vue가 마크를 그릴 자리에 "GitHub"를 출력합니다. 나머지 — 두 칩 face, filings의 칩 그룹, 저작권 holder 재정의 — 는 똑같이 렌더링됩니다. `backdrop`은 두 카드 모두에서 의도적으로 빠졌습니다. 장식용 서브트리이고 정적 스냅샷에서는 그 무엇도 보이지 않기 때문입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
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

### Rust

**속성** — `AboutBody`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `app_name` | `String` | `""` | Application display name (Vue: required). |
| `version` | `String` | `""` | Application version (e.g. "0.1.4"; Vue: required). |
| `logo_src` | `Option<String>` | `None` | Optional logo image URL — replaces the first-letter tile. |
| `tagline` | `Option<String>` | `None` | Optional one-liner beside the version (the app tagline). |
| `description` | `Option<String>` | `None` | Optional centered small line under the credits (organization blurb). |
| `credits` | `Vec<AboutCredit>` | `[]` | Credits sentence: text runs and linked names. |
| `licenses` | `Vec<AboutLink>` | `[]` | License links (e.g. SySL-1.0 / BUSL-1.1), rendered centered. |
| `component_versions` | `Vec<AboutComponentVersion>` | `[]` | Software-component version rows (WebUI / engines). |
| `copyright` | `Option<String>` | `None` | Copyright holder in the footer (defaults to the app name). |
| `links` | `Vec<AboutLink>` | `[]` | External links (site domains, the project's GitHub home). |
| `footer_links` | `Vec<AboutLink>` | `[]` | Legal links above the copyright (ICP filings). |
| `filings_as_chips` | `bool` | `false` | Render the legal filings as a chip group instead of the bare footer-text row (the desktop surface's standing direction). |
| `backdrop` | `Option<Element>` | `None` | Decorative backdrop subtree, rendered behind the content inside a clipped, pointer-inert layer (Vue: a factory; see the header delta). |
| `children` | `Option<Element>` | `None` | Host tail content, appended after the copyright footer (Vue: the default slot). |

<!-- api:end -->

## 접근성

- 카드는 앱 이름을 담은 `h2`로 시작하고 저작권 배지를 담은 `footer` 요소로 끝나며, 버전 줄은 `p`입니다. 리더가 크레딧 산문을 먼저 들어야 하는 대신 제목으로 아이덴티티까지 이동할 수 있습니다.
- 모든 링크는 `target="_blank"`와 `rel="noopener noreferrer"`를 가진 실제 `<a href>`입니다. 레이블이 있는 링크는 그 레이블을 이름으로 쓰고, 아이콘만 있는 링크는 명시적 `aria_label`을, 없으면 아이콘의 브랜드 이름을 씁니다. 레이블도 아이콘도 없는 항목은 걸러지므로, 이름이 원시 URL뿐인 포커스 가능한 대상은 없습니다.
- tagline 앞의 `·`는 `aria-hidden`이라 버전 줄은 "Version 0.12.3, The island console"처럼 읽힙니다. 로고 `img`는 `alt=""`를 가지며, 글자 타일은 장식 텍스트입니다.
- 스펙 카드는 `div` 행 안의 `span` 마크업입니다. 표도 정의 목록도 아니므로 집합으로 낭독되는 일이 없습니다. 버전 행을 그룹으로 소개해야 하는 호스트는 행에 기대지 말고 카드 위에 자체 레이블이 붙은 제목을 두어야 합니다.
- `backdrop`이 설정되면 잘리고 포인터가 무력한 레이어 안에서 `aria-hidden="true"`로 렌더링되므로, 장식 아트워크가 접근성 트리나 탭 순서에 들어오는 일이 없습니다.
- 본문 자체는 랜드마크도 role도 이름도 갖지 않습니다. 본문은 콘텐츠이며, 이를 감싸는 것(대화 상자, 설정 패널)이 랜드마크와 접근 가능한 이름을 소유합니다.

## 관련 컴포넌트

- [AboutModal](./about-modal.md) — 이 본문을 마운트하는 가운데 정렬 창입니다. 제목, ✕, 오버레이 누름과 폭을 소유합니다.
