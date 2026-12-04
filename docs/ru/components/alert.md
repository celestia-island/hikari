---
title: Alert Оповещение
icon: triangle-alert
component:
  layer: layer1
  group: feedback
  order: 10
  vue: HkAlert
  rust: Alert
---

# Alert Оповещение

`HkAlert` — это статичная полоса сообщения: один глиф, необязательный жирный заголовок и строка основного текста, окрашенные в «чернила» одного из четырёх смысловых вариантов. Она живёт в потоке страницы, карточки или формы — она не всплывает, не истекает по времени и не забирает фокус.

- Всё, что появляется само, въезжает из угла и исчезает самостоятельно, — это преходящее уведомление, а не оповещение.
- Действие, которое требует решения, прежде чем страница может продолжиться, относится в [HkConfirmDialog](./confirm-dialog.md) или [HkModal](./modal.md), а не в полосу сообщения.

## Импорт

```tsx
import { HkAlert, type AlertVariant, type AlertSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Alert, AlertVariant, AlertSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Варианты

`variant` задаёт одновременно «чернила» и тон объявления: `error` (по умолчанию), `warning`, `info` и `success`. Каждый вариант ещё и выбирает свой глиф — треугольник для `error` и `warning`, знак информации для `info`, галочку для `success` — так что сообщение читается правильно ещё до того, как цвет зарегистрирован.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert variant="error" message="The card was declined by the bank." />
    <HkAlert variant="warning" message="Your session expires in 5 minutes." />
    <HkAlert variant="info" message="Nightly backups run at 02:00 UTC." />
    <HkAlert variant="success" message="Your changes have been saved." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert { variant: AlertVariant::Error, message: "The card was declined by the bank.".to_string() }
        Alert { variant: AlertVariant::Warning, message: "Your session expires in 5 minutes.".to_string() }
        Alert { variant: AlertVariant::Info, message: "Nightly backups run at 02:00 UTC.".to_string() }
        Alert { variant: AlertVariant::Success, message: "Your changes have been saved.".to_string() }
    }
}
```

## Заголовок, размеры и баннер

`title` добавляет жирный заголовок над основным текстом. `size` переводит кегль от `sm` через `md` (по умолчанию) к `lg`, а `banner` превращает полосу в презентацию на всю ширину, которая примыкает вплотную под заголовком страницы. `padding` переопределяет собственные отступы блока одним из общих шагов контейнера — `none`, `xs`, `sm`, `md`, `lg` — записанных в то же пользовательское свойство `--hk-pad`, которое потребляет каждый контейнер, поэтому одна таблица стилей обслуживает оба рендерера. Пример на Rust ниже показывает только шаг размера: поле `padding` есть в зеркале (`Option<HkPad>`), но тип `HkPad` недостижим через документированные импорты `use hikari_components::*` вместе с prelude, поэтому пример не может его записать — этот пробел в реэкспорте стоит исправить в upstream, а не на этих страницах.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="error"
      title="We could not reach the server"
      message="Your draft is kept locally. Retry once the network is back."
    />
    <HkAlert variant="info" message="Compact step" size="sm" padding="xs" />
    <HkAlert variant="warning" message="The database is read-only for maintenance." banner />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Error,
            title: Some("We could not reach the server".to_string()),
            message: "Your draft is kept locally. Retry once the network is back.".to_string(),
        }
        Alert {
            variant: AlertVariant::Info,
            message: "Compact step".to_string(),
            size: AlertSize::Sm,
        }
        Alert {
            variant: AlertVariant::Warning,
            message: "The database is read-only for maintenance.".to_string(),
            banner: true,
        }
    }
}
```

## Закрытие и пользовательское содержимое

С `closable` полоса несёт ✕ на своём конечном краю, который испускает `close`. Vue при нажатии закрывает сам экземпляр — `v-model` нет, поэтому показать его снова означает смонтировать его заново в месте вызова. У Rust-зеркала нет локального состояния, за которым можно спрятаться: оно продолжает рендерить, пока `visible` равно `true`, испускает `on_close`, а хост переключает `visible` (или размонтирует оповещение) — именно это показывает второй этап ниже.

Слот `icon` (в Rust — элемент-свойство `icon`) заменяет глиф варианта, а слот по умолчанию (в Rust — `body`) заменяет текст `message`.

```hikari tsx
import { HkAlert } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAlert
      variant="info"
      closable
      message="A new version is available."
      onClose={() => {}}
      v-slots={{ icon: () => <HkIcon name="Package" size={20} /> }}
    />
    <HkAlert variant="success" title="Import finished" message="312 rows added, 4 skipped." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Alert {
            variant: AlertVariant::Info,
            message: "A new version is available.".to_string(),
            closable: true,
            icon: Some(rsx! { Icon { icon: MdiIcon::Package, size: 18 } }),
        }
        Alert {
            variant: AlertVariant::Success,
            title: Some("Import finished".to_string()),
            message: String::new(),
            body: Some(rsx! { span { "312 rows added, 4 skipped." } }),
        }
    }
}
```

## Доступность

- Корень несёт живой регион, если только не отказаться от него явно: `error` и `warning` публикуют `role="alert"` с `aria-live="assertive"`, `info` и `success` публикуют `role="status"` с `aria-live="polite"`. Поскольку вся полоса — один регион, заголовок и основной текст объявляются вместе.
- Живой регион объявляет только содержимое, вставленное или изменённое после его регистрации; оповещение, уже присутствующее при монтировании, читается в порядке документа как статичный текст. Монтируй оповещение тогда, когда появляется условие, — именно так его используют и потребители внутри репозитория.
- `ownsLiveRegion={false}` убирает пару `role` / `aria-live`, сохраняя визуал — для оповещения, вложенного в контейнер, который уже владеет регионом. Без этого отказа вложенное оповещение объявлялось бы дважды.
- Никогда не полагайся только на цвет: глиф варианта несёт то же значение, что и «чернила».
- ✕ — это стандартная кнопка со значком с доступным именем (`hikari::alert.close`, с запасным вариантом "Close"), и это единственная фокусируемая часть полосы.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `variant` | `String as PropType<AlertVariant>` | `"error"` | — |
| `message` | `String` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `false` | — |
| `banner` | `Boolean` | `false` | — |
| `size` | `String as PropType<AlertSize>` | `"md"` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `ownsLiveRegion` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `close` | — |

### Rust

**Свойства** — `Alert`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `AlertVariant` | `AlertVariant::Error` | Semantic variant; also picks the default icon and the ink color. |
| `message` | `String` | `""` | Body text (Vue: `message`, required). |
| `title` | `Option<String>` | `None` | Optional bold heading above the body (`hk-alert-title`). |
| `closable` | `bool` | `false` | Render the ✕ button; clicking hides this instance and fires `AlertProps::on_close`. |
| `banner` | `bool` | `false` | Full-width banner presentation (`hk-alert-banner`). |
| `size` | `AlertSize` | `AlertSize::Md` | Size step (`hk-alert-{size}`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `owns_live_region` | `bool` | `true` | Mirror of the Vue `ownsLiveRegion` prop (default `true`): `false` drops the root's `role`/`aria-live` pair while keeping the visuals, for an alert nested inside a container that already owns the live region (the failed `HkAuthHandoff` card). |
| `icon` | `Option<Element>` | `None` | Icon slot: replaces the per-variant default icon. |
| `body` | `Option<Element>` | `None` | Body slot (Vue: the default slot). |
| `visible` | `bool` | `true` | Keep rendering the alert (Vue: the uncontrolled local dismissal flag; see the file-header delta — the host owns this on the Rust side). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ button is clicked; the host flips `visible`. |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Связанные компоненты

- [HkSpinner](./spinner.md) — встроенный индикатор занятости, без сообщения.
- [HkEmptyState](./empty-state.md) — заглушка для региона, у которого ещё нет содержимого, включая его вариант загрузки.
- [HkLoadingVeil](./loading-veil.md) — блокирующий оверлей для ожидания на время перехода.
- [Button](./button.md) — текстовая кнопка, на которую оповещение часто указывает.
- [HkConfirmDialog](./confirm-dialog.md) — запрос подтверждения перед необратимым шагом.
