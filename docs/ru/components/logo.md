---
title: Logo Логотип
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo Логотип

`HkLogo` — брендовый знак: квадратный слот со скруглением, показывающий либо изображение (`src`), либо лицо-плейсхолдер — инициал из `alt` или плитку, залитую тоном и несущую глиф слоёв крейта, когда `alt` пуст. Его размер — именованная ступень (`xs` … `xl`), никогда число пикселей, поэтому шапка, заставка и подвал могут делить один знак в трёх масштабах без трёх файлов изображений.

- Пятый глиф на панели инструментов или в меню — это [HkIcon](./icon.md); логотип — единственный знак, представляющий сам продукт.
- Логотип, ведущий на главную, — это `href`: корень становится `<a>` и сохраняет тот же блок.
- На страницах Rust есть **два** компонента с именем `Logo`. Эта страница — зеркало знака Vue, достижимый как `theme::logo::Logo`; образец ниже называет это явным импортом. `Logo` в корне крейта — более старый, не связанный с ним компонент-изображение, документированный на [Logo (legacy)](./logo-legacy.md); они **не** являются зеркалами друг друга.

## Импорт

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```
Зеркало Rust — `theme::logo::Logo`, и чтобы добраться до него из обёртки документации, нужен один именованный импорт. Причина: обёртка глобально импортирует корень крейта *и* prelude, и оба несут `LogoProps` — корень крейта свою, принадлежащую [Logo (legacy)](./logo-legacy.md) (`basic::image`), prelude — зеркалу. Поэтому голый `Logo { … }` поверх этих глобов сообщает `` error[E0659]: `LogoProps` is ambiguous ``; `theme::Logo { … }` внутри rsx падает иначе, потому что макрос принимает только голый идентификатор.

Выход — именованный импорт, который снимает неоднозначность и удовлетворяет макрос (он собирает `<Tag>Props` из написания тега — `Logo` → `LogoProps` — и находит именованную):

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```
Каждый пример Rust ниже открывается этой строкой. Приложение, импортирующее имена вместо глобов, эту коллизию никогда не увидит.

Для приложения, которое не импортирует корень крейта глобально, компонент таков:

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```
Rust-форма — обычная функция, `Logo(LogoProps { … })`; `LogoSize` несёт пять ступеней и в prelude не входит.

## Размеры

Пять ступеней отображаются на запись `sizeMap`: `xs` = 1.25rem, `sm` = 1.625rem, `md` = 2rem (по умолчанию), `lg` = 3.5rem и `xl` = 5rem. Ступень задаёт ширину *и* высоту внутреннего блока; плейсхолдер сохраняет тот же квадрат, поэтому шаблон, меняющий изображение на лицо с инициалами, никогда не перекомпоновывается.

Шаг разрешения во Vue — `sizeMap[size] ?? sizeMap.md`, поэтому неизвестный токен (включая пустую строку) разрешается в `md`, а не в отсутствующую длину. Зеркало Rust несёт ту же запись как `LOGO_SIZE_MAP` и ту же защиту `??` в `logo_size_from_str`, плюс типизированное перечисление `LogoSize` (`Xs`, `Sm`, `Md`, `Lg`, `Xl`) для вызывающих, предпочитающих форму времени компиляции.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```
## Изображение или плейсхолдер

С `src` знак — это `<img class="hk-logo-img">`, размером из `size`, с `alt`, записанным дословно. Без него — и пустой `src` считается отсутствием, ровно как проверка истинности во Vue — знак — это `<div class="hk-logo-placeholder">`, залитый основным цветом палитры: он показывает первый символ `alt` в верхнем регистре или глиф слоёв, когда `alt` нет.

Зеркало Rust воспроизводит эту ветку байт в байт (`has_src` — это непустой `src`, поэтому и `None`, и `Some("")` берут лицо-плейсхолдер), включая встроенный глиф JSX, который оно выдаёт через `dangerous_inner_html` на хосте с `display:contents`, чтобы SVG не получил лишнего блока.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```
Образец использует встроенное изображение `data:`, поэтому странице не нужен внешний ресурс. Последние два показывают ветку, несущую имя: инициал — первый символ в верхнем регистре (`"celestia"` → `C`), а при полном отсутствии `alt` плейсхолдер откатывается к локализованному слову «Logo» как своему доступному имени.

## Ссылка

`href` делает внешний элемент `<a class="hk-logo">` вместо `<div class="hk-logo">`; блок, знак и событие щелчка идентичны в обоих случаях, что делает логотип шапки, ведущий на главную, изменением в одну строку. `href` проходит через тот же список разрешённых схем, что и остальная библиотека (`safeHref`): `http(s)`, `mailto`, `tel`, путь от корня, фрагмент и `./` / `../` проходят без изменений, а всё остальное — особенно `javascript:` — нейтрализуется в `#`, так что якорь остаётся кликабельным, но инертным. Зеркало Rust переиспользует проверенный порт того же списка (`layout::nav_item::safe_href`), а не вторую копию правил.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```
## Взаимодействие

Знак порождает `click` при нажатии в любом месте блока, связывает он или нет. С `href` нажатие ещё и следует за якорем, поэтому хост, перехватывающий его, должен вызвать `preventDefault` на событии, которое порождает. Зеркало Rust сообщает о том же нажатии через `onclick` и не хранит собственного состояния.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```
Образец подавляет переход, чтобы счёт оставался на странице: нажатие на знак увеличивает его, вместо того чтобы покидать документ. В этом разделе по замыслу нет блока Rust — счётчик это взаимодействие, а статический снимок не может его запустить.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Свойства** — `Logo`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->
**Дельта между двумя формами.** Прочитайте это, прежде чем доверять таблице Rust выше. `Logo` — единственное имя в крейте, которое общее, и `component_api` разрешает `component.rust: Logo` страницы в компонент из корня крейта в `basic/image.rs` — более старый [Logo (legacy)](./logo-legacy.md). Поэтому таблица перечисляет поля того компонента (`src: String`, `alt`, `height`, `max_width`, `class`), а не зеркала.

Зеркало `theme::logo`, которое документирует эта страница, берёт другую структуру:

| Prop | Type | Default |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` или пустая строка рендерит лицо-плейсхолдер |
| `alt` | `String` | `""` — `alt` изображения, подпись плейсхолдера и источник инициала |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs`, `Sm`, `Md`, `Lg`, `Xl` |
| `href` | `Option<String>` | `None` — проходит через `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — заново порождает нажатие хоста |

Эти пять полей — те, что документирует собственная шапка зеркала и из которых строятся его модульные тесты; блоки этой страницы не могут их упражнять (см. [Импорт](#import)), поэтому таблица процитирована из `packages/components/src/theme/logo.rs`, а не сгенерирована. [Logo (legacy)](./logo-legacy.md) — страница, владеющая сгенерированным списком полей выше.

## Доступность

- С изображением имя знака — это его `alt`. Держите его коротким — продукт или название сайта, а не предложение, — потому что якорь вокруг наследует этот текст как своё имя ссылки.
- Без изображения плейсхолдер несёт `role="img"` и `aria-label`, который равен `alt`, когда он задан, и локализованному откату «Logo» иначе. Поэтому пустой `alt` всё равно называет знак; он не делает его декоративным. Чтобы скрыть шаблонный знак от дерева доступности, не рендерите логотип вовсе.
- Лицо-инициал показывает один символ в верхнем регистре, тогда как имя остаётся целым `alt` — скринридер читает «Celestia», а никогда «C».
- Ссылочная форма — это `<a>`, поэтому она в порядке Tab, и таблица стилей даёт ей контур `:focus-visible` из двух колец. Форма `<div>` не фокусируется; неведущий логотип не должен быть кликабельной мебелью, поэтому не вешайте на него обработчик `click`, как будто это кнопка. Если знак обязан быть кнопкой, оберните его в настоящий `<button>` и подпишите эту кнопку.
- Значение `href` отказывает в безопасную сторону — к `#`: враждебная или набранная с ошибкой схема превращает знак в инертный якорь, ведущий в никуда, что и есть задуманный отказ для значения, которому компонент не может доверять.

## Связанные компоненты

- [Logo (legacy)](./logo-legacy.md) — `Logo` в корне крейта: более старый компонент-изображение, который делит с этой страницей имя на Rust и не является её зеркалом.
- [HkIcon](./icon.md) — примитив глифа для каждого знака, который не бренд.
- [HkAvatar](./avatar.md) — изображение идентичности с той же идеей плейсхолдера, размером под человека.
- [EmptyState](./empty-state.md) — где знак обычно сидит над приглашением.
