---
title: Блокирующий тост
icon: octagon-alert
component:
  layer: layer2
  group: popovers
  order: 190
  vue: HkBlockingToast
  rust: BlockingToast
  rust_parts: [BlockingToastCard]
---

# BlockingToast Блокирующий тост

`HkBlockingToast` рендерит запросы согласия в форме тоста, блокирующие поток: компактная карточка в том же фиксированном столбце верхнего конца, что использует стек временных тостов, с глифом тона, необязательным жирным заголовком, сообщением, кнопкой Confirm и ✕ отмены. Он никогда не закрывается сам — поток ждёт ответа пользователя или необязательного таймаута. Это рендерер для гейта `useBlockingToast` / `use_blocking_toast`; `BlockingToastCard` — та самая одна карточка (Vue: `HkBlockingToastCard`), документируется вместе с хостом, который её размещает.

- Берите его, когда ответ блокирует вызывающего — «Удалить это устройство?», «Разрешить администраторам этой группы видеть ваше использование?» — а модальное окно по центру было бы слишком тяжёлым.
- Сообщение, которое пользователь может проигнорировать, — это [Toast](./toast.md); условие, которое сохраняется какое-то время, — [PersistentToast](./persistent-toast.md).
- Запросы **складываются в стек**: каждый вызов `showBlockingToast` сразу рендерит свою карточку и завершается независимо. Второй запрос никогда не ждёт первого.

## Импорт

```tsx
import {
  HBlockingToast,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
} from "@celestia-island/hikari";
import type { BlockingToastItem, BlockingToastOptions, BlockingToastVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlockingToast, BlockingToastCard, BlockingToastItem,
                                   // BlockingToastOptions, BlockingToastVariant, BlockingToastOutcome,
                                   // BlockingToastStore, use_blocking_toast, show_blocking_toast,
                                   // resolve_blocking_toast, clear_blocking_toasts, blocking_toast_timeout_ms
use hikari_components::prelude::*; // BlockingToastProps, BlockingToastCardProps, rsx!, VNode, Callback
```

Vue-компонент экспортируется как **`HBlockingToast`** (не `HkBlockingToast`). Rust-форма — `BlockingToast(BlockingToastProps { … })` для хоста и `BlockingToastCard(BlockingToastCardProps { … })` для одной карточки.

## Задать вопрос: promise в Vue, колбэки в Rust

`showBlockingToast(message, options)` возвращает `Promise<boolean>` в Vue: `true` при Confirm, `false` при Cancel **или** при таймауте. У Rust-гейта нечего await'ить, поэтому результат приходит колбэками — `on_confirm`, `on_cancel`, `on_timeout` в `BlockingToastOptions` — и два исхода, которые Vue сливает в один, остаются раздельными, поскольку при таймауте обычно нужен другой текст. Передайте один и тот же обработчик в `on_cancel` и `on_timeout`, чтобы получить обратно форму Vue. `resolveBlockingToast(id, true)` завершает запрос программно; `clearBlockingToasts()` завершает каждый ожидающий запрос как отменённый.

Гейт рендерит из очереди, поэтому монтируйте хост **один раз** на уровне оболочки, рядом с хостом тостов. Каждая карточка несёт `role="alertdialog"` и `aria-label` = `title ?? message`; кнопка Confirm — `danger` на карточке danger и `primary` на двух других, всегда маленькая; Cancel — штатный ghost ✕ размером 24, доступное имя которого — разрешённая подпись отмены, а порядок кнопок — **primary первым (слева), закрытие вторым (справа)** — тот же порядок, что у других поверхностей подтверждения.

```hikari tsx
import { ref } from "vue";
import { HBlockingToast, showBlockingToast } from "@celestia-island/hikari";

const answer = ref<string | null>(null);

async function removeDevice() {
  const confirmed = await showBlockingToast("Disconnect `laptop-14` from your account?", {
    title: "Remove device",
    confirmLabel: "Remove",
    cancelLabel: "Keep device",
    variant: "danger",
    timeoutMs: 30000,
  });
  answer.value = confirmed ? "removed" : "kept";
}

removeDevice();

export default () => (
  <div>
    <HBlockingToast />
    <p>{`Decision: ${answer.value ?? "pending"}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4002,
                title: Some("Remove device".to_string()),
                message: "Disconnect `laptop-14` from your account?".to_string(),
                confirm_label: Some("Remove".to_string()),
                cancel_label: Some("Keep device".to_string()),
                variant: BlockingToastVariant::Danger,
                timeout_ms: blocking_toast_timeout_ms(Some(30000)),
                ..Default::default()
            },
        }
    }
}
```

Обе карточки задают один и тот же вопрос. TSX-карточка живая: нажмите Remove или Keep device — и строка под ней переключится на `removed` или `kept`; оставьте её на 30 секунд, и она переключится на `kept` — таймаут разрешается в `false`, то же значение, что даёт отмена. Rust-карточка статичная: тон danger, глиф `Alert`, Remove в кнопке danger и Keep device как имя ✕; нажатие на неё в примере ничего не завершает, потому что страница документации не монтирует store.

## Тона, подписи и швы Rust

Три тона: `info` (по умолчанию, «Confirm»), `warning` (глиф `AlertTriangle`) и `danger` (деструктивный). Каждая подпись откатывается к i18n — `hikari::blockingToast.confirm` / `hikari::blockingToast.cancel` — так что карточка без `confirmLabel` / `cancelLabel` всё равно читается на языке пользователя; текст отмены живёт **только** в доступном имени ✕ (`aria-label` + `title`) и никогда не выводится как видимый текст.

> **Отличия Rust, объявленные в исходном коде.** Кнопка подтверждения в Rust эмитит контракт `hk-btn*` напрямую (`hk-btn hk-btn-primary hk-btn-sm`), а не собирает Rust-компонент `Button` — который теперь является зеркалом канонического `HButton` и эмитит те же классы `hk-btn*`, так что отличие — в форме кода, а не в разметке; контейнер рендерится на месте без инлайнового z-index на карточку (полосы таблицы стилей задают порядок карточек, новые — последними); переходы и фиксация геометрии ухода не воспроизводятся; а глиф danger — `MdiIcon::Alert`, потому что `XCircle` / `CheckCircle` из lucide — не тот глиф, который рисуют эти имена (в пакете лежат `circle-alert` и `check`).

> **Пробел в Rust.** `BlockingToast` принимает props как `items` (`Option<Vec<BlockingToastItem>>`, `None` рендерит общую очередь) — нет никакого prop, через который страница документации могла бы показать карточки, которые она не поставила в очередь, а `BlockingToast { items: … }` внутри фенса не собирается: `error[E0422]: cannot find struct, variant or union type 'BlockingToastProps' in this scope`. `BlockingToastOptions` также несёт `on_confirm` / `on_cancel` / `on_timeout`, тогда как опции Vue несут только данные, поэтому стройте карточки напрямую через `BlockingToastItem`; `timeout_ms: blocking_toast_timeout_ms(Some(n))` — та же нормализация, что применяет store (`Some(0)` означает «без таймаута»).

```hikari rust
rsx! {
    div {
        BlockingToastCard {
            item: BlockingToastItem {
                id: 4001,
                title: Some("Attack blocked".to_string()),
                message: "snowfox tried to take 14 damage; 6 absorbed by the ward.".to_string(),
                confirm_label: Some("Retaliate".to_string()),
                variant: BlockingToastVariant::Warning,
                ..Default::default()
            },
        }
    }
}
```

Карточка warning на той же поверхности: глиф треугольника, строка заголовка, сообщение и Retaliate как подпись подтверждения. `cancel_label` оставлен пустым, поэтому ✕ назван значением по умолчанию из i18n «Cancel» — это путь отката, а не отсутствующее имя.

<!-- api:start -->
## API

### Vue

### Rust

**Свойства** — `BlockingToast`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `items` | `Option<Vec<BlockingToastItem>>` | `None` | Render exactly these cards instead of the shared queue (keeps the card layer usable standalone / in tests). |
| `class` | `String` | `""` | — |


**Свойства** — `BlockingToastCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `item` | `BlockingToastItem` | `Default::default()` | — |
| `on_resolve` | `Option<Callback<bool>>` | `None` | Fired with `true` on confirm and `false` on cancel (Vue: the `confirm` / `cancel` emits). |

<!-- api:end -->

## Доступность

- Карточка — `role="alertdialog"` с `aria-label` = `title ?? message`, поэтому объявление называет сам вопрос, а не зачитывает сырое тело.
- Отличается от модального окна: нет ловушки фокуса, нет блокировки прокрутки и нет начального фокуса — пока запрос ждёт, пользователь продолжает работать в другом месте. До карточки доходят в обычном порядке Tab, и она **не** является живым регионом, поэтому запрос, поставленный в очередь, не объявляется заново при каждом постороннем обновлении.
- Видимый текст кнопки Confirm — это её имя. Cancel — кнопка-значок, у которой `aria-label` и `title` — разрешённая подпись отмены, поэтому «Keep device» слышно, хотя на кнопке только ✕.
- Порядок дважды кодирует смысл: глиф называет тон, а порядок primary/закрытие (confirm слева, cancel справа) — общее соглашение всех поверхностей подтверждения.
- Таймаут молчит для вспомогательных технологий: ничто не объявляет, что запрос скоро истечёт. Если срок важен, скажите об этом в сообщении.

## Связанные компоненты

- [Toast](./toast.md) — стек временных тостов, рядом с которым стоят эти карточки.
- [IconButton](./icon-button.md) — место ghost ✕, на котором едет отмена.
- [Button](./button.md) — семейство кнопок, у которого подтверждение копирует отступы и разметку подписи.
- [PersistentToast](./persistent-toast.md) — чип, который остаётся на месте, пока сохраняется условие, вместо однократного вопроса.
