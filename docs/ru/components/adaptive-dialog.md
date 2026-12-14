---
title: Адаптивный диалог
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog Адаптивный диалог

`HkAdaptiveDialog` — это один контракт диалога с двумя оболочками: выше 768px он отдаёт [HkModal](./modal.md) — центрированную рамку, — а ниже пристёгивает к нижнему краю [HkDrawer](./drawer.md), телефонный лист. Вызывающая сторона передаёт один `modelValue`, один заголовок, один подвал и одно тело, а поверхность адаптируется сама; оверлей, z-полоса, блокировка прокрутки тела, работа с фокусом и Escape приходят от того внутреннего компонента, который смонтирован, и никогда не реализуются заново в обёртке.

- Берите его, когда одну и ту же форму или сводку нужно использовать и на ноутбуке, и на телефоне, и телефонным ответом действительно является лист, а не целая страница.
- Обёртка — это **выбор оболочки плюс четыре стыка**, а не третий диалог: цепочка пресетов ширины модального окна, ручка перетаскивания, автоматически прокручивающееся тело и стек окон — всё это по-прежнему забота внутренних компонентов.
- Если по дизайну нужна боковая панель, используйте [Drawer](./drawer.md) напрямую; если поверхность всегда центрированная рамка, используйте [HkModal](./modal.md) — за лишнюю точку перелома стоит платить только тогда, когда телефонный макет отличается.

## Импорт

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

Rust-форма — обычная функция, `AdaptiveDialog(AdaptiveDialogProps { … })`. Внутри `rsx!` любое свойство можно опустить, и закрытый диалог ничего не отдаёт. Единственное свойство, которого нет в Vue, — `viewport_width`: в зеркале оно заменяет живое чтение точки перелома в Vue (см. третий раздел).

## Один контракт, две оболочки

Разделение — это `useBreakpoint().isMobile`, то есть `width < 768`: ровно 768px — уже десктопное модальное окно. Четыре вещи, которые нормализует обёртка:

- **тело** — слот по умолчанию питает тело модального окна или тело панели;
- **заголовок** — в модальном окне это подполоса заголовка под строкой заголовка; в панели оболочка сама собирает `title + slot`, потому что слот заголовка HkDrawer *заменяет* его span с заголовком;
- **подвал** — слот `footer` побеждает `footerActions` в обеих оболочках, с тем же приоритетом, который HkModal применяет сам по себе; у HkDrawer нет свойства `footerActions`, так что обёртка отдаёт эквивалентный ряд мелких кнопок внутри подвала панели;
- **закрытие** — `update:modelValue` и `afterLeave` пробрасываются из той оболочки, которая смонтирована.

`mobileSize` — длина панели вдоль оси привязки, по умолчанию `70vh`, что также является пределом HkDrawer для нижней панели, так что для более высокого листа нужен `panelClass` со своим `max-height`. `panelClass` применяется только к мобильной панели; у десктопного модального окна эквивалентного хука нет (атрибуты тоже не доходят до телепортированной панели).

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

Превью TSX показывает оболочку, соответствующую вьюпорту чтения, выбранную вживую. Rust-фенс не передаёт `viewport_width`, поэтому берётся значение свойства по умолчанию `1280.0`, и карточка выше рисует оболочку **модального окна** — `div.hk-modal-root` с рядом действий подвала, который отдаёт внутренний `Modal`, — каким бы ни было окно терминала на самом деле. В этом и смысл раздела ниже; следующий пример запрашивает лист явно.

`footerActions` отдаются в обеих оболочках. В Vue это `HButton` внутри той полосы подвала, которая смонтирована. В Rust это собственные `Button` crate, и нажатие инертно (см. «Мелкие отличия» ниже).

## Точка перелома в Rust-стороне — это свойство

**[D]** Vue читает вьюпорт вживую: компонент подписывается на `useBreakpoint()` и в момент пересечения окном 768px перерисовывается в другую оболочку. Rust-форма вместо этого принимает `viewport_width: f64` и разрешает его через чистую `adaptive_dialog_mode` — `>= 768.0` это модальное окно, всё ниже (включая отрицательные значения и `NaN`) — лист. Слушателя resize нет: окно, пересекающее точку перелома при открытом диалоге, **не** меняет ему оболочку — хост измеряет, перерисовывает с новой шириной, и следующая отрисовка выбирает другую оболочку. Значение по умолчанию — `1280.0`, намеренно десктопная ширина, чтобы хост, забывший свойство, получил рамку, а не неожиданный лист.

`adaptive_dialog_shell_class(mode)` возвращает полосу, которую рисует каждая ветка (`hk-modal-content` / `hk-drawer-panel`), а `AdaptiveDialogMode::token()` — написание `"modal"` / `"sheet"`; обе — чистые вспомогательные функции, которыми хост может ветвить свой собственный код, не выводя правило заново.

`[D]` В ветке листа Rust-ряд напрямую отображает все пять вариантов действий Vue на `ButtonVariant`, включая `outline`. Внутреннее зеркало `Modal` в своём собственном ряду подвала сворачивает `outline` в `secondary`; обёртка этого не делает, так что один и тот же `ModalAction` может выглядеть по-разному в зависимости от того, какая оболочка его нарисовала.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

Карточка Rust печатает оба разрешения рядом с диалогом, открытым с телефонной шириной, поэтому она рисует лист — `div.hk-drawer-panel.hk-drawer-bottom` — а карточка TSX рисует ту оболочку, в которую разрешается её вьюпорт.

## Мелкие отличия, о которых стоит знать

`closable`, `footerActions` и тело проходят без изменений. То, что **не** проходит, стоит перечислить, потому что обёртка, молча отбрасывающая свойство, — классический баг диалогов:

- `draggable` доходит до десктопного модального окна и игнорируется на телефоне (у HkDrawer нет перетаскивания); Rust-форма его вовсе не зеркалит — у зеркала `Modal` нет ручки перетаскивания.
- `width` в Vue касается только модального окна: панель всегда берёт `mobileSize` вдоль оси привязки, с `max-width: 85vw` для боковой панели и `max-height: 70vh` для нижней.
- **У `afterLeave` есть оговорка Vue, которую обёртка документирует сама**: если вьюпорт пересекает точку перелома, пока идёт переход ухода, внутренний переход размонтируется, не вызвав свой хук after-leave, так что это одно закрытие не пробрасывает ни `afterLeave`, ни восстановление фокуса модального окна. С точки зрения ресурсов это чисто (дескриптор поповера и блокировка прокрутки освобождаются при размонтировании), но вызывающему коду, который передаёт фокус по `afterLeave`, нельзя полагаться на это во время живого переключения оболочки. В Rust-форме `afterLeave` нет вовсе — ни у одного зеркала оболочки нет ребра ухода.
- `footerActions` в Rust-стороне приходят как данные (`label` / `variant` / `loading` / `disabled`); нажатие инертно. Rust-диалог, чей подвал должен действовать, передаёт слот `footer`, который побеждает `footer_actions` в обеих оболочках ровно так же, как в Vue.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Свойства** — `AdaptiveDialog`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## Доступность

- Доступный контракт — это контракт смонтированной оболочки. Десктопная ветка — это `role="dialog"` + `aria-modal="true"` + `aria-label` из заголовка у модального окна; мобильная ветка — панель drawer, `role="dialog"` с `aria-modal`, следующим за `overlay`, и `aria-label` из заголовка. Поскольку обёртка никогда не задаёт свойство `overlay`, панель всегда создаётся с `overlay: true`, так что телефонный диалог всегда анонсируется как модальный. У диалога без `title` поверхность в обеих оболочках **безымянная** — передайте заголовок.
- Escape, ✕, маска и цикл Tab — то, что делает внутренний компонент: модальное окно запирает Tab и восстанавливает фокус при закрытии, панель запирает Tab внутри своей панели. Обёртка не добавляет своей обработки клавиш.
- **[D]** Обёртка не передаёт ни в одну из оболочек внутренний отступ тела, не зависящий от `panelClass`, хук `padding` или `surfaceTitle`: единственный канал именования — `title`, и поэтому `aria-label` модального окна и маркировка стека всегда равны видимому заголовку.
- Переключение оболочки посреди взаимодействия переносит всё поддерево; поскольку обёртка передаёт работу с фокусом оболочкам, упомянутая выше оговорка про уход — единственное место, где фокус может быть пропущен. Не строите поток доступности (передачу фокуса полю, анонс) на `afterLeave`, пока вьюпорт под ним может меняться.
- На Rust-стороне ни одна оболочка не поставляет ловушку фокуса, так что хост должен сам расставлять и восстанавливать фокус — обёртка наследует ровно этот пробел.

## Связанные компоненты

- [Modal](./modal.md) — десктопная оболочка и компонент, который стоит использовать, когда поверхности не нужна адаптация.
- [Drawer](./drawer.md) — мобильная оболочка и компонент, который стоит использовать, когда панель намеренно должна пристёгиваться к боковой стороне.
- [ConfirmDialog](./confirm-dialog.md) — короткое подтверждение, которое остаётся компактной рамкой при любой ширине.
- [ProgressDialog](./progress-dialog.md) — незакрываемое окно прогресса в той же рамке.
- [Popover](./popover.md) — привязанный слой, который уже сам переключается на телефонный лист.
