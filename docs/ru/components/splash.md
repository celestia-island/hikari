---
title: Заставка
icon: rocket
component:
  layer: layer3
  group: onboarding-system
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash Заставка

`HkSplash` — брендовая заставка на весь вьюпорт: логотип, заголовок, необязательные подзаголовок и описание, бейдж состояния, ряд действий и полоса подвала. Это поверхность, которую продукт показывает, когда сообщением является само приложение, — уведомление о техобслуживании, страница «скоро», экран офлайна, объявление о выпуске.

- Компонент — **статическая композиция**: в таблице стилей нет ни `@keyframes`, ни `transition` вовсе, поэтому ничто не анимируется и ничто не прячется за JS-таймлайном. Что вы рендерите, то и показывает снимок.
- Бейдж состояния — единственный кусок состояния: `status` — одно из `online` / `offline` / `loading` / `coming-soon` (`coming-soon` по умолчанию) — и отображается на фиксированный вариант бейджа.
- Страница ошибки с путём повтора — `HkErrorLanding`; декоративный виджет темы — [ThemeDecor](./theme-decor.md).

## Импорт

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```
`Splash` в Rust живёт в **`theme::`**, поэтому голое имя не в глобе крейта. Дерево собирали четырьмя способами, чтобы это закрепить:

| Написание | Результат |
| --- | --- |
| `rsx! { Splash { … } }` только с глобами крейта/prelude | **падает** — `E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **падает** — `error: unexpected token` |
| `use hikari_components::theme::Splash;`, затем `rsx! { Splash { … } }` | **собирается** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};`, затем голый тег | **собирается** |

`SplashProps` **есть** в prelude (структуры свойств тем реэкспортируются там), поэтому именованный импорт нужен только функции и перечислению статуса.

## Логотип, заголовок, подзаголовок и слот описания

`logo` — URL изображения; `title` — заголовок и он же `alt` логотипа. Заголовок — единственный элемент, который рендерится **всегда**: с незаданным `title` он откатывается к слоту `title`, а без того и другого это пустой `h1`, поэтому заставка без заголовка всё равно имеет правильную структуру заголовка (и пустой заголовок для заполнения).

`subtitle` — одна строка под заголовком. Всё длиннее принадлежит слоту `description`, который рендерится под подзаголовком как свободное содержимое. `logo`, `subtitle` и `title` проверяются на истинность с **обеих** сторон: пустая строка не рендерит ничего, поэтому управляемая данными заставка может передавать `""` для «нет логотипа», не ветвясь в хосте.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```
## Бейдж состояния и два канала подписи

`status` выбирает вариант бейджа по фиксированной таблице: `online` → success, `offline` → error, `loading` → warning, `coming-soon` → primary. Всё нераспознанное тоже попадает в primary, потому что таблица опрашивается с защитой `|| "primary"`: опечатка в строке `status` во Vue показывает основной бейдж, а не бросает исключение. У перечисления `SplashStatus` в Rust только четыре настоящих токена, поэтому эта защита упражняется через `splash_badge_variant(raw)`, а не через свойство.

**Видимый текст** — `statusLabel`, когда он задан, иначе сырой токен (`online`, `offline`, `loading`, `coming-soon`). Это единственное место, где API обращён к пользователю с обеих сторон: продукт, показывающий «coming-soon» через дефис вместо «Coming soon», показывает токен, а не ошибку.

`statusLabel` есть с обеих сторон; `status` — перечисление на стороне Rust (`SplashStatus::Offline`) и строковое объединение на стороне Vue.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```
Каждая из этих четырёх заставок заявляет весь вьюпорт, потому что корень — полноэкранная композиция страницы, а не блок. Поэтому складывать две из них в одном примере — форма только для документации: на настоящей странице заставка ровно одна.

## Полоса подвала и откаты заголовка

`footer` — слот, рендерящий полосу `<footer>` внизу композиции, вне центрированного `<main>`. Это место для номера сборки, юридической строки или ряда ссылок — содержимого, принадлежащего мебели страницы, а не сообщению. `actions` — ряд внутри `<main>`, под бейджем состояния, и принимает любой узел: кнопку, ссылку, небольшую форму.

`title` (свойство) побеждает слот `title`. Слот существует, чтобы хост мог отрендерить стилизованный логотип-надпись, не отказываясь от поведения `alt` свойства на логотипе; когда свойство задано, слот игнорируется целиком, с обеих сторон.

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**Свойства** — `Splash`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->
## Доступность

- Заголовок — настоящий `h1`, и это единственный элемент, который существует всегда, поэтому у страницы всегда есть заголовок верхнего уровня — пустой, когда не заполнено ни `title`, ни слот. Никогда не оставляйте его пустым на настоящей странице.
- `alt` логотипа — заголовок, с откатом к локализованному «Logo» (`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`), когда заголовка нет. Изображение логотипа, повторяющее соседний текст `h1`, объявляется дважды; передайте заголовок и пусть alt его повторит, или примите дублирование — компонент не помечает изображение декоративным.
- Бейдж состояния визуален: вариант бейджа несёт цвет, а текст — `statusLabel` или сырой токен. Ни `role="status"`, ни live region нет, поэтому смена состояния не объявляется — заставке, переходящей с «loading» на «online», нужен хост, который переведёт фокус или объявит это.
- Подвал рендерится элементом `<footer>`, который является `contentinfo`, только когда заставка — верхний уровень страницы. Вложенный в другую article или section он становится локальным подвалом.
- Ничто в композиции не берёт фокус при монтировании, а ряд действий — обычное содержимое: положите в него настоящий элемент управления, а не полагайтесь на то, что заставка сама навигируема с клавиатуры.

## Связанные компоненты

- [ThemeDecor](./theme-decor.md) — для тем, которые хотят разместить на странице декоративный виджет, а не заменить страницу сообщением.
