---
title: Содержимое «О программе»
icon: notebook-text
component:
  layer: layer3
  group: onboarding-system
  order: 671
  parent: about-modal
  vue: HkAboutBody
  rust: AboutBody
---

# AboutBody Содержимое «О программе»

`HkAboutBody` — это брендовая карточка внутри [AboutModal](./about-modal.md): логотип, название приложения и строка версии, фраза со списком благодарностей, строки с версиями компонентов, группы лицензий и ссылок, юридические сведения и подвал с копирайтом. Он экспортируется отдельно, потому что хост, у которого уже есть своя рамка — постоянный пример тому — панель настроек в десктопном приложении, — монтирует это содержимое напрямую, а не открывает окно; тогда диалог и панель отрисовывают одну реализацию, а не две, которые расходятся.

- Монтируй его, когда поверхность уже является панелью, выдвижной панелью или оверлеем киоска и нужен только *контент*. Монтируй [AboutModal](./about-modal.md), когда хосту нужно ещё и центрированное окно с его механизмом закрытия.
- Содержимое не несёт состояния открытия: оно рисует то, что ему дали, а решать, где оно живёт и когда исчезает, — задача вызывающей стороны.
- О чипе версии, который всего лишь открывает этот диалог, см. полосу `footer` в [StatusBar](./status-bar.md) — эта страница описывает саму карточку.

## Импорт

```tsx
import { HkAboutBody, type HAboutComponentVersion, type HAboutCredit, type HAboutLink } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // AboutBodyProps, AboutLink, AboutCredit, AboutComponentVersion, AboutMetaTone…
use tairitsu_vdom::{VElement, VNode, VText}; // the wrapper and the vnode plumbing
```

`HkAboutBody` поставляется в Vue-бареле под этим именем и как `HAboutBody`, вместе с интерфейсами `HAbout*`, которые принимают его массивы. На стороне Rust `AboutBody` — **член `theme::`**, и это расположение определяет весь рассказ об импорте: prelude публикует тип props, и только тип props. Компиляция правдоподобных вариантов записи в этом дереве:

- `use hikari_components::theme::AboutBody;` + `rsx! { AboutBody { … } }` → `error: could not find AboutBody in this scope`, причём компилятор указывает на `AboutModalProps` как на ближайшее имя, потому что блок `rsx!` разрешается через prelude, а в prelude есть только `AboutBodyProps`.
- `rsx! { theme::AboutBody { … } }` и `use hikari_components::theme as th;` + `th::AboutBody` → `error: unexpected token` на `::`: блок компонента принимает голый идентификатор, а не путь.
- `use`, написанный после глобального `use hikari_components::*;`, затеняется, поэтому ни один поздний импорт не спасает ни один из вариантов.

Что компилируется и что используется в каждом примере на этой странице — это **вызов функции с полным путём**: `hikari_components::theme::AboutBody(hikari_components::theme::AboutBodyProps { … })` внутри вспомогательной функции, возвращающей `VNode`, причём эта вспомогательная функция встраивается как дочерний `{expr}` реального элемента, созданного через `tairitsu_vdom::VElement`. Сам тип `AboutBodyProps` находится в prelude, поэтому хосту, который называет только тип, путь не нужен.

## Блок идентичности

Карточка всегда начинается с заголовка: логотип — `logoSrc` отрисовывает `img` с `src` и `alt=""`, иначе плитку с первым символом `app_name` в верхнем регистре, а при пустом названии плитка остаётся пустой, — затем название приложения в виде `h2` и строка версии. Строка версии — это локализованное слово «Version» плюс `version`, а `tagline`, если задан и не пуст, присоединяется к ней через `aria-hidden` `·`.

`app_name` и `version` в зеркале по умолчанию равны пустой строке, хотя в Vue они помечены как обязательные, поэтому забывчивый Rust-хост получит пустой заголовок вместо ошибки компиляции — передавай оба. `description` — вторая, центрированная строка под блоком благодарностей, независимая от заголовка.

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

Один только `description` тоже открывает блок благодарностей, даже если благодарностей нет совсем — условие `credits.len() > 0 || description is non-empty`, так что пустое description не вносит ничего, а непустая отрисовывает блок сама по себе.

## Благодарности, строки спецификации и ссылки

Строка благодарностей — это предложение, собранное из частей, чтобы хост мог сформулировать и упорядочить его под конкретную локаль: часть — это либо литеральный фрагмент `text`, либо `name`, причём `name` с `href` становится настоящей ссылкой с собственным `face` этой части, а имя без оного отрисовывается как простой текст `.s-about-modal-credit-name`. Части, у которых нет ни того ни другого поля, отбрасываются до сборки строки, а строка, в которой не осталось ни одной части, не отрисовывается вовсе.

Карточка спецификации — это `component_versions`: одна строка на компонент, подпись плюс ячейка значения. В ячейке значения лежат моноширинный `value` и, если задан, тематический бейдж `meta`; **пустой `value` убирает моноширинную ячейку**, и это намеренная форма для компонента, у которого нет версии для отчёта — тогда строка читается как одна только подпись бейджа тона. `meta_tone` — это `neutral` (по умолчанию), `positive`, `caution` или `danger`, и он никогда не выводится из текста.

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

Обе карточки строят одинаковые предложения из одинаковых частей. Единственное видимое различие вносит зеркало: ссылка только со значком выводит название бренда текстом (см. отличия ниже), и именно поэтому имена в благодарностях выше — простой текст, а не чипы, если только `face` не требует иного.

## Ссылки, юридические сведения, фон и отличия зеркала

`licenses` и `links` отрисовываются как группа чипов, когда их исходный список не пуст, причём фильтр видимости применяется внутри каждой группы: запись, у которой нет ни `label`, ни `icon`, отбрасывается, так что невидимая, но фокусируемая ссылка с сырым URL в качестве имени попасть в поставку не может. `face` определяет вид — `chip` (по умолчанию, призрачный тег), `plain` (голый текст) или `accent` (голый текст основным цветом), — а доступное имя определяется как `aria_label`, затем подпись, затем название бренда из значка, затем сырой `href`.

`footer_links` — это юридические сведения, и у них две формы: `filings_as_chips` отрисовывает их как отдельную группу чипов с `data-slot="filings"` (направление для десктопа), а по умолчанию они отрисовываются голой текстовой строкой `.s-about-modal-footer-links` (направление для диалога). Копирайт выводится безусловно: приглушённый `Badge` с текстом `© {year} {holder}`, где holder берётся из `copyright`, а иначе из `app_name`.

**[D]** Где зеркало намеренно отходит от Vue: **брендового глифа нет** — в упакованном наборе lucide нет знака GitHub, поэтому ссылка только со значком показывает "GitHub" текстом вместо знака; `backdrop` — это `Element` (Vue принимает фабрику) и он едет на обрезанном, инертном к указателю соседнем слое с `aria-hidden`; год вычисляется из `platform::now_timestamp()` через чистый календарный преобразователь вместо `new Date().getFullYear()`; а правила видимости, aria и тона экспортируются как чистые функции (`about_visible_links`, `about_link_aria_label`, `about_meta_tone`, …), чтобы хост мог заранее вычислить те же решения. Ещё одна асимметрия требует прямого упоминания: `children` (хвостовой контент хоста, слот по умолчанию в Vue) в зеркале — это `Option<Element>`, добавляемый после подвала с копирайтом.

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

Запись зеркала только со значком выводит "GitHub" там, где Vue нарисовал бы знак; всё остальное — оба вида чипов, группа чипов юридических сведений, переопределение владельца копирайта — отрисовывается одинаково. `backdrop` намеренно исключён из обеих карточек: это декоративное поддерево, и в статическом снимке в нём ничего не видно.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**Свойства** — `AboutBody`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Карточка начинается с `h2`, содержащего название приложения, и заканчивается элементом `footer` с бейджем копирайта; строка версии — это `p`. Пользователь может перейти по заголовку к идентичности, вместо того чтобы сначала прослушать прозу благодарностей.
- Каждая ссылка — настоящий `<a href>` с `target="_blank"` и `rel="noopener noreferrer"`. Ссылка с подписью берёт имя из подписи; ссылка только со значком берёт явный `aria_label`, а иначе название бренда из значка; запись без подписи и без значка отфильтровывается, поэтому фокусируемой цели, имя которой — только сырой URL, не существует.
- `·` перед tagline — это `aria-hidden`, поэтому строка версии читается как "Version 0.12.3, The island console". Логотип `img` несёт `alt=""`, а плитка с буквой — декоративный текст.
- Карточка спецификации — это разметка `span` внутри строк `div`, а не таблица и не список описаний, поэтому ничего не объявляет её набором. Хосту, которому нужно, чтобы строки версий были представлены как группа, следует поместить собственный заголовок с подписью над карточкой, а не полагаться на строки.
- Когда `backdrop` задан, он отрисовывается с `aria-hidden="true"` внутри обрезанного, инертного к указателю слоя, поэтому декоративная графика никогда не попадает в дерево доступности или порядок табуляции.
- Само содержимое не несёт ни ориентира (landmark), ни роли, ни имени: это контент, а всё то, что его оборачивает (диалог, панель настроек), владеет ориентиром и доступным именем.

## Связанные компоненты

- [AboutModal](./about-modal.md) — центрированное окно, которое монтирует это содержимое; ему принадлежат заголовок, ✕, нажатие на оверлей и ширина.
