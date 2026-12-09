---
title: Диалог «О программе»
icon: info
component:
  layer: layer3
  group: onboarding-system
  order: 670
  vue: HkAboutModal
  rust: AboutModal
---

# AboutModal Диалог «О программе»

`HkAboutModal` — это окно версии / «Об этой сборке» в библиотеке: центрированный диалог шириной 30rem, всё содержимое которого — брендовая карточка: плитка или изображение логотипа, название приложения и версия, фраза благодарностей, карточка спецификации с версиями компонентов, строки лицензий и ссылок на сайт, юридические сведения и строка копирайта. Эта карточка — `AboutBody`, а диалог — не что иное, как [Modal](./modal.md), который её монтирует, поэтому диалог «О программе» и панель настроек в десктопном приложении отрисовывают одно содержимое, а не две расходящиеся копии.

- Обращайся к нему из строки «About» в меню, из чипа версии в подвале или из кнопки справки, которую рано или поздно обзаводится любая консоль. Поверхность только для чтения: формы нет, выход один.
- Компонуй `AboutBody` напрямую, когда у хоста уже есть своя рамка — панель настроек, оверлей киоска, выдвижная панель. Оформление окна, пути закрытия и ширина — всё это принадлежит [Modal](./modal.md); на этой странице описаны собственные props диалога и контракт карточки.
- Чип версии, который открывает это окно, — не этот компонент: это кнопка в заголовке или в полосе, например ячейка версии в [StatusBar](./status-bar.md).

## Импорт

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

`HkAboutModal` есть в Vue-бареле под полным именем и под псевдонимом `HAboutModal`. Rust-зеркало — член `theme::`: его нет ни в корне крейта, ни в prelude, и проверяющий фенсов достаточно жёстко это фиксирует, так что стоит выписать. Компиляция трёх очевидных вариантов записи в этом дереве:

- `use hikari_components::theme::AboutModal;` + `rsx! { AboutModal { … } }` → `error: could not find AboutModal in this scope`, причём с примечанием, что ближайшее имя — `AboutModalProps`. `rsx!` разрешает блоки компонентов через набор props в prelude, а в prelude есть только тип `*Props`.
- `rsx! { theme::AboutModal { … } }` и `use hikari_components::theme as th;` + `th::AboutModal` → `error: unexpected token` с указанием на `::`. Блок компонента принимает голый **идентификатор**, никогда не путь.
- Поздний `use hikari_components::theme::AboutBody;` (или `AboutModal`) тоже не может прогнать prelude: каждый пример начинается с глобального `use hikari_components::*;`, макрос `rsx!` по-прежнему обращается к набору props в prelude, а второй `use` с тем же конечным именем затеняется им.

Поэтому в примерах используется вызов функции с полным путём — `hikari_components::theme::AboutModal(hikari_components::theme::AboutModalProps { … })` — внутри вспомогательной функции, возвращающей `VNode`, причём любой обёрточный элемент строится через `tairitsu_vdom::VElement`, а вспомогательная функция встраивается как дочерний `{expr}` реального элемента. Сам `AboutModalProps` *есть* в prelude, поэтому простая форма `AboutModalProps { … }` доступна; путь нужен именно для того, чтобы назвать компонент.

## Закрыт по умолчанию, и что означает закрытие

`open` — управляемый флаг, по умолчанию `false`, а закрытый диалог возвращает пустой vnode — хост монтирует его один раз и переключает флаг. Ничто внутри не управляет собственной видимостью, и императивного `show()` нет.

Единственный канал выхода — `on_open_change`: ✕ в строке заголовка и нажатие на оверлей вызывают его со значением `false`, а хост записывает `open` обратно. Ничто в содержимом не эмитит событий, и каждая ссылка в карточке открывается в новой вкладке (`target="_blank"`, `rel="noopener noreferrer"`), а не навигирует окно — так что чтение ссылки никогда не закрывает карточку случайно. Escape и нажатие на оверлей принадлежат зеркалируемому `Modal`; полный контракт закрытия и фокуса см. в [Modal](./modal.md).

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

Карточка выше — это состояние покоя: `open` не задан, поэтому фрагмент пуст и на экране только эта страница. Следующая за ней Rust-карточка передаёт `open: true` и показывает, что хост отрисовывает после того, как запишет флаг обратно.

## Идентичность, благодарности и карточка спецификации

Заголовок фиксирован и упорядочен: логотип (`logoSrc` как `img` с `alt=""`, иначе плитка с первой буквой названия приложения в верхнем регистре), название приложения в виде `h2`, затем строка версии, собранная из локализованного слова «Version» плюс `version`. `tagline` присоединяется к этой строке после разделителя `aria-hidden` `·`.

Блок благодарностей открывается, когда `credits` непуст или `description` непуст, а иначе закрывается. Благодарность — это либо литеральный фрагмент `text`, либо `name`; `name` с `href` — настоящая ссылка, без него — простой span `.s-about-modal-credit-name`, а часть без того и другого отбрасывается. Карточка спецификации — это одна строка подписи и значения на компонент: `value` отрисовывается в моноширинной ячейке, `meta` — отдельный бейдж тона, а **пустой `value` убирает моноширинную ячейку целиком** — так компонент, которому нечего сообщить, читается как красная подпись `danger`, а не как строка версии `unknown`.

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

Там видны обе ветви контракта строки: версия с положительным бейджем окружения и неподключённый движок, пустое значение которого убирает моноширинную ячейку. Тон — управляемое значение (`meta_tone`), никогда не выводимое из текста — хост, передающий слово `"unknown"`, получает это слово моноширинным шрифтом вместо формы с одной подписью.

## Ссылки, юридические сведения и отличия рамки

Лицензии и внешние ссылки используют один отрисовщик. Каждый непустой список становится группой чипов (`data-slot="licenses"` / `"links"`), запись без `label` и без `icon` отфильтровывается — фильтр существует именно для того, чтобы невидимая, но фокусируемая ссылка, единственное имя которой — сырой URL, не попала в поставку, — а `face` выбирает вид: `chip` (призрачный тег по умолчанию), `plain` (голый текст) или `accent` (голый текст основным цветом). Доступное имя определяется в одном порядке: явный `aria_label`, затем подпись, затем название бренда для записи только со значком, затем сырой `href`.

`filings_as_chips` переносит юридические ссылки (`footer_links`) из голой строки текста подвала в их собственную группу чипов с `data-slot="filings"`; для десктопной поверхности принятое направление — чипы, для диалога по умолчанию — простая строка. Подвал с копирайтом отрисовывается всегда как приглушённый `Badge` с текстом `© {year} {holder}`, где holder при отсутствии берётся из названия приложения.

**[D]** Четыре различия между диалогом Vue и Rust-зеркалом, все намеренные:

- **Брендового глифа нет.** В упакованном наборе lucide нет знака GitHub, поэтому вводный значок никогда не отрисовывается и `s-about-modal-link-has-icon` никогда не выдаётся. Тогда ссылка только со значком была бы невидимой, но фокусируемой, поэтому зеркало выводит *название* бренда ("GitHub") как видимый текст — ту же строку, которую Vue использует как доступное имя.
- **`backdrop` — это `Element`, а не фабрика.** Vue принимает `() => unknown`, чтобы слой мог пересобрать живое поддерево; зеркало принимает само поддерево и по-прежнему отвечает только за обрезку и инертность к указателю.
- **Год получается преобразованием часов.** Vue читает `new Date().getFullYear()`; зеркало прогоняет `platform::now_timestamp()` через чистый преобразователь гражданского календаря, поэтому значение детерминировано в тестах и по-прежнему живое в браузере.
- **Запасной заголовок берётся из пакета i18n.** Зеркало читает `components.hk.aboutModal.title` через `hikari-i18n`, а не из контекста Vue; сама рамка — зеркалируемый `Modal`, поэтому здесь отсутствуют `content_class`, слоты заголовка и слот материала уровня окна.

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

Запись только со значком выводит "GitHub" как текст ссылки (отличие зеркала выше), неся при этом `aria-label="Project home"`; записи с подписью сохраняют собственный текст как доступное имя — ровно так, как их разрешает Vue. Юридические сведения появляются как группа чипов `filings`, потому что задан `filings_as_chips`, а строка благодарностей читается как одно предложение, потому что фрагмент `text` и имена конкатенируются.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Свойства** — `AboutModal`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- Окно — это зеркалируемый `Modal`: `role="dialog"`, `aria-modal="true"` и `aria-label`, взятый из заголовка (`title` или локализованный запасной «About»). Поэтому диалог без заголовка не имеет доступного имени — сохраняй запасной вариант или передавай свой.
- Карточка начинается с `h2`, несущего название приложения, а копирайт закрывает её в элементе `footer`, содержащем бейдж. Скринридер может перейти к заголовку, вместо того чтобы проходить прозу благодарностей.
- Каждая ссылка — настоящий `<a href>` с `target="_blank"` и `rel="noopener noreferrer"`. Ссылка с подписью именуется по подписи; ссылка только со значком берёт явный `aria_label`, а иначе название бренда; запись без подписи и без значка удаляется до отрисовки, поэтому фокусируемой анонимной цели не бывает никогда.
- Карточка спецификации — это разметка строк (`span`), а не таблица и не список определений, поэтому ничего не объявляет её группой. Хосту, которому нужно, чтобы версии были представлены как набор, следует поместить собственный заголовок с подписью над содержимым окна.
- Разделитель `tagline` — это `aria-hidden`, поэтому строка версии читается как "Version 0.12.3, The island console", а не проговаривает точку; логотип `img` несёт `alt=""`, а запасная буква — это неразмеченный обычный текст.
- Зеркалируемая рамка поставляет `role`, `aria-modal` и `tabindex="-1"`, но **ни ловушки фокуса, ни восстановления фокуса**: Rust-хост устанавливает фокус при открытии окна и возвращает его инициатору, когда срабатывает `on_open_change(false)`.

## Связанные компоненты

- [Modal](./modal.md) — окно, которое оборачивает этот диалог, и владелец ширины, ✕, нажатия на оверлей, Escape и механизма фокуса, которым диалог делегирует.
