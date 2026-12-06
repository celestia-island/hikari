---
title: Карточка ошибки
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding Карточка ошибки

`HkErrorLanding` — единственная карточка ошибки в семействе. Он рисует значок тона, код ошибки канала связи и/или HTTP-статус в виде чипов, крупный заголовок, описание, всегда раскрытую панель сырых деталей и строку действий — либо как страницу на весь вьюпорт (`variant="page"`, по умолчанию), либо как карточку в потоке, заполняющую регион, который её захватил (`variant="inline"`).

- Берите `page` для отдельной страницы ошибки или перехвата на уровне маршрута; берите `inline`, когда карточка живёт внутри панели — [ErrorBoundary](./error-boundary.md) встроенный потребитель.
- Карточка только отображает и не зависит от маршрутов: она никогда не обращается к роутеру, поэтому её могут монтировать и оверлей SPA, и модальное окно, и серверно отрисованная страница ошибки.
- Всё, что хост стал бы переводить, приходит уже переведённым (`title`, `description`), а встроенные действия получают свои формулировки тоже от хоста; компонент переводит только собственные подписи.

`ErrorLanding` — Rust-зеркало, в модуле `theme` этого крейта.

## Импорт

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

Импорт в Rust нужно указывать по имени: `pub use theme::{ … }` в корне крейта перечисляет API темы, а не эту карточку, поэтому одного `use hikari_components::*` недостаточно — `ErrorLanding` остаётся неразрешённым, а `rsx! { theme::ErrorLanding { … } }` не парсится (блок компонента в `rsx!` принимает идентификатор, а не путь). И то и другое проверено по гейту. Как и собрат, зеркало принимает структуру props, поэтому фенс отрисовывает его как `{ErrorLanding(ErrorLandingProps { … })}`.

## Страница и встроенный режим, а также постоянная рамка деталей

`variant` — это `"page"` (фон на весь вьюпорт, для отдельных страниц ошибок и оверлеев) или `"inline"` (без фона; карточка заполняет высоту своего региона-хоста, а не вьюпорта, так что одна и та же карточка центрируется внутри любой панели, которая её захватила).

`fill` имеет смысл только в режиме `inline`, и компонент это обеспечивает: класс `is-fill` добавляется, когда `fill` равен true **и** вариант inline, в соответствии с составной проверкой Vue. Fill переставляет карточку как сжимающийся регион flex-панели с заданной высотой: она растягивается в оставшееся пространство и сжимает свою рамку деталей до нижней границы, поэтому карточка выше своей панели никогда не выталкивает страницу в прокрутку. Хост обязан выполнить свою часть сделки — разложить карточку как flex-потомка с заданной высотой.

Панель деталей никогда не «дышит» вместе с содержимым: это **фиксированная постоянная рамка** (большее из 9rem и примерно 20vh), и свёртывание или развёртывание JSON-узла меняет только то, что рендерится внутри неё. Длинный стек прокручивается внутри рамки, а не растягивает карточку. Это намеренный возврат назад — рамка, подстраивающаяся под содержимое, заставляла всю карточку ошибки прыгать между состояниями свёрнутости на мобильных.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

Вариант `page` здесь намеренно обёрнут в рамку: он занимает весь вьюпорт, и необёрнутый экземпляр на сцене документа закрасил бы всю страницу.

## Тона, чипы и действие копирования

`tone` — это `"error"` (по умолчанию), `"warning"` или `"info"`. Он определяет значок (`TriangleAlert` для ошибки и предупреждения, `Info` для информации), корневой класс `is-{tone}` и — часть, которую легко пропустить — **вариант бейджа чипа кода**, поэтому чип, значок и заливка карточки всегда говорят об одной и той же серьёзности.

`code` рендерится как моноширинный бейдж `sm` с собственным классом `__code` этой карточки; `status` рендерится как моноширинный приглушённый бейдж с текстом `HTTP {status}`. Любой из них может отсутствовать; когда отсутствуют оба, строки метаданных нет вообще. Пустая строка `code` считается отсутствием — чип опускается и никогда не рендерится пустым.

Встроенное действие копирования соответствует стандарту дизайна: передайте `copyText` (полную информацию об ошибке, которую хост хочет получить в буфер обмена), и карточка поставит кнопку "Copy error details" **первым** действием, левее всего, что рендерит слот `actions`. Пустой `copyText` отключает её. Vue использует общий путь буфера обмена с тостом, и текст кнопки никогда не переключается на "Copied" — единственная обратная связь это тост. `copyLabel` переопределяет формулировку.

`[D]` В Rust-зеркале нет буфера обмена: кнопка вызывает `on_copy`, хост выполняет запись и отвечает за всю обратную связь, а подпись и глиф остаются неизменными, потому что зеркалить нечего — состояния «скопировано» там нет.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## Детали, действия и контракт подписи

Слот по умолчанию **и есть** панель сырых деталей: когда хост его предоставляет, карточка рендерит постоянную рамку с подписью "Raw error details" над содержимым слота. Без слота блока деталей нет вообще. Хосты обычно рендерят там [JsonTree](./json-tree.md).

Слот `actions` рендерится после встроенной кнопки копирования, внутри строки с `aria-live="polite"`. Строка появляется, когда слот существует **или** `copyText` не пуст, поэтому карточка только с копированием тоже получает свою строку. Слот `brand` рендерится в самом верху карточки, над значком, без собственной обёртки.

Три подписи принадлежат самому компоненту и переводятся из бандла: заголовок по умолчанию ("Something went wrong", когда `title` пуст — проверка на истинность, поэтому `title: ""` откатывается к нему), подпись деталей и подпись кнопки копирования. Всё остальное — включая `description` — берётся как есть.

`[D]` Перед стилизацией стоит знать о двух отличиях зеркала: в упакованном наборе значков нет глифов lucide `Braces` и `Copy`, поэтому подпись деталей опирается на `MdiIcon::Code`, а кнопка копирования — на `MdiIcon::ContentCopy`; и оверлейный скроллбар, который карточка Vue прикрепляет к панели деталей по обеим осям, не имеет аналога в Rust — панель всё равно прокручивается (`overflow: auto` из таблицы стилей), отсутствует лишь нарисованный ползунок.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**Свойства** — `ErrorLanding`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## Доступность

- Заголовок — это `h1`. Вариант `inline` — тот, что обычно оказывается вложенным в страницу, у которой уже есть `h1`, и там он добавляет второй заголовок верхнего уровня — проверяйте структуру заголовков, когда карточка находится внутри панели.
- Значок тона находится внутри `div` с `aria-hidden="true"`, поэтому серьёзность передаётся классом `is-{tone}` и цветом чипа, а не подписью — пользователь скринридера слышит текст кода, а не "error".
- Чипы кода и статуса — это бейджи, то есть текст; моноширинный атрибут `data-mono` отвечает за отображение. На них нет `aria-live`, поэтому смена статуса на уже смонтированной карточке не объявляется.
- Строка действий — `aria-live="polite"`, именно она обеспечивает объявление подтверждения копирования или недавно добавленного действия. Учтите, что собственная подпись кнопки копирования никогда не меняется; объявление, если оно есть, — это тост хоста.
- `description`, записанный с переводами строк, рендерится таблицей стилей с `white-space: pre-line`, поэтому многострочная диагностика сохраняет переносы строк на экране; вспомогательные технологии всё равно читают его как один текстовый блок.
- Панель деталей — это область прокрутки фиксированной высоты без `tabindex`: пользователь клавиатуры добирается до её содержимого только через собственные фокусируемые элементы содержимого, а пользователь без мыши не может прокрутить стек, в котором таких элементов нет. Подпись над ней — `aria-hidden`, поэтому у самой панели нет объявляемого имени.
- Vue прикрепляет к панели оверлейный скроллбар семейства по обеим осям. В Rust карточка прокручивается без нарисованного ползунка: поведение панели при работе с клавиатурой и скринридером такое же, отсутствует только видимый индикатор.

## Связанные компоненты

- [ErrorBoundary](./error-boundary.md) — встроенная защита от падений, которая рендерит эту карточку в инлайн-варианте.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — перехват на весь вьюпорт, построенный на этой карточке.
- [JsonTree](./json-tree.md) — обычное содержимое панели сырых деталей.
- [Badge](./badge.md) — бейдж, в виде которого рендерятся код и статус.
