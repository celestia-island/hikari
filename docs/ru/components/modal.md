---
title: Модальное окно
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal Модальное окно

`HkModal` — рамка окна библиотеки: центрированный диалог над затемнённой, размытой подложкой, с полосой заголовка, прокручиваемым телом, необязательной полосой подвала и всем стеком слоя окон за ним — ловушкой фокуса, закрытием по Escape и клику по оверлею, записью истории, которую поглощает жест «назад», z-полосами относительно других поверхностей и морфингом высоты по содержимому. Каждый диалог библиотеки, который не тост, построен на этой рамке.

- Обращайтесь к ней всякий раз, когда задача обязана завершиться, прежде чем страница снова обретёт смысл: форма, панель настроек, разрушительный выбор. Всё, что можно читать, пока страница остаётся годной, принадлежит поповеру, а не этому окну.
- На телефонах та же рамка причаливает как нижняя шторка (ниже 768px), поэтому один компонент покрывает оба фактора формы; [Drawer](./drawer.md) — намеренная боковая панель, а [AdaptiveDialog](./adaptive-dialog.md) — обёртка, выбирающая между этой рамкой и выдвижной панелью по ширине вьюпорта.
- `Modal` в Rust — контракт из двух слоёв, маска плюс рамка, — рендеримый **на месте**, а не телепортируемый, и без машинерии стека, фокуса и движения. Третий раздел перечисляет ровно то, что он оставляет хосту.

## Импорт

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```
Rust-форма — обычная функция, `Modal(ModalProps { … })`. Внутри `rsx!` любое свойство можно опустить, а закрытое состояние по умолчанию не рендерит ничего вовсе. `HkPad` — единственный тип свойства, живущий вне глоба крейта: он сидит в `hikari_components::utils`, а не в prelude, поэтому хосту, задающему `padding: Some(HkPad::Lg)`, нужна эта третья строка импорта.

## Контролируемое открытие и что значит закрытие

`modelValue` — единственное состояние. Компонент никогда не закрывается сам: ✕ (скрытая, когда `closable` равно false), нажатие на оверлей и клавиша Escape порождают `update:modelValue` со значением `false`, и диалог остаётся на экране, пока вызывающий не запишет свойство обратно. Какая бы поверхность ни попросила, канал один — `update:modelValue`: отдельного события `close` нет.

Нажатие внутри рамки никогда не доходит до оверлея (рамка останавливает всплытие), поэтому щелчок по полю формы не является закрытием. Escape читается на корне, и вложенный элемент управления, уже поглотивший клавишу (`event.defaultPrevented`), её сохраняет: выборщик внутри диалога может владеть Escape, не давая окну закрыться под ним.

`surfaceTitle` — доступное имя диалога (`aria-label`), и оно побеждает `title`; окно без шапки — лайтбокс, диаграмма — передаёт его, чтобы у поверхности всё равно было имя. `title` ещё и заполняет видимый `h2`. `[D]` Два имени не идентичны по эффекту: во Vue `surfaceTitle` метит ещё и слой менеджера всплывающих элементов, который перечисляет хлебная крошка стека модальных окон; у формы Rust стека нет, поэтому там он доходит только до `aria-label`.

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```
Обе карточки показывают открытую рамку статически — снимок никогда не запускает пути закрытия, поэтому ✕ там только рисуется. В карточке TSX ничто не отвечает на нажатие, пока снимок отрисован; подключите `onUpdate:modelValue` к `ref` (см. пример взаимодействия ниже), и ✕, маска и Escape закроют её.

## Ширины, отступы и полоса подвала

`width` принимает именованный пресет — `xs` 20rem, `sm` 32rem (по умолчанию), `md` 40rem, `lg` 56rem, `xl` 72rem — или любое CSS-значение `max-width` (`"560px"`, `"50%"`). Обе формы сначала разрешают пресет, а затем ограничивают результат через `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`, поэтому рамка никогда не идёт от края до края; правило таблицы стилей для ≤767px переопределяет ограничение на полную ширину, что и есть намеренная телефонная вёрстка. Значение, которое не является ни пресетом, ни длиной (случайное `"wide"`), передаётся дословно — браузер его отбрасывает, и рамка занимает вьюпорт; Vue предупреждает об этом один раз в сборках разработки, форма Rust молчит.

`padding` перенастраивает **только тело**: он пишет общий токен `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`), который важнее отступа тела в 1.5rem из таблицы стилей. На стороне Rust свойство — это `Some(HkPad::Sm)`, а тип импортируется отдельно (см. выше); пример ниже его опускает, чтобы блок оставался внутри prelude. Полоса заголовка и подвал сохраняют собственные токены темы, поэтому хост не может случайно схлопнуть шапку, подтянув тело.

`bodyFill` меняет смысл высоты тела. Выключен (по умолчанию) — тело размеряется по содержимому и прокручивается, превысив `max-height: 70vh`. Включён — высота тела становится **бюджетом, который содержимое делит между собой**: контейнер прокрутки и внутренний элемент превращаются в flex-колонки, поэтому ребёнок с `flex: 1 1 auto; min-height: <floor>` забирает всё место, что есть у тела, и отдаёт его, когда окно укорачивается — тело прокручивается, только когда каждый ребёнок сел на свой минимум. Это для окна, чьё содержимое — поверхность размером с вьюпорт (просмотрщик изображений, редактор), которая не должна прокручиваться, пока поверхность ещё может сжаться; всякое другое окно сохраняет тело по размеру содержимого. `windowed` сочетается с ним — обёртки строк сохраняют собственную высоту, а тело прокручивается. Заполняющее тело — это flex-колонка, где поля никогда не схлопываются: ритм простой стопки (правило полей `> * + *`) по-прежнему действует, а потребитель, задающий собственные поля между соседями, видит, как они прибавляются к нему (обычное заполняющее тело — одна поверхность).

Подвал — одно из четырёх, в порядке приоритета: слот `footer` рендерится дословно; иначе `footerActions` рендерится маленькими кнопками в заданном порядке; слот `footerLead` сидит во встроенном начале того же ряда, а действия прижаты к встроенному концу; без всего этого полосы подвала нет вовсе (а не пустой полосы в рамке). `variant` действия подвала по умолчанию равен `secondary` и принимает `primary` / `danger` / `ghost` / `outline`, плюс собственные `loading` и `disabled`.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## Шапка: сжимающийся заголовок, его метаданные и действия

Заголовок никогда не выталкивает ничего из шапки: это flex-элемент с `min-width: 0`, поэтому длинное имя сжимается и обрывается многоточием, а действия и ✕ остаются прижатыми к встроенному концу. `headerMeta` ставит прямо после заголовка чипы, которые его уточняют, — тип и размер файла, — как встроенный край группы заголовка, так что группа читается как одна единица (`title [image/png] [4.7 MiB] …… [actions] [✕]`). `headerActions` (кнопки-значки, пилюли статуса) остаётся у встроенного конца непосредственно перед кнопкой закрытия, а `headerLead` сидит перед заголовком. Шапка рендерится, только когда её что-то заполняет: `title`, `closable` или любой из слотов шапки, кроме `headerActions` (он украшает шапку, которая уже показана).

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## Среда выполнения, которую несёт рамка, и подмножество Rust

Помимо разметки рамка Vue прогоняет машинерию слоя окон: z-полосу менеджера всплывающих элементов (оверлей ниже, рамка выше, обе перенумеровываются по мере укладки поверхностей), ловушку фокуса на Tab с фокусировкой первого фокусируемого элемента при открытии и возвратом фокуса к открывшему при закрытии, запись истории `backGuard`, чтобы жест браузера «назад» закрывал окно, а не покидал страницу, удержание содержимого поверх перехода ухода, морфинг размера, который растит и сжимает рамку вместе с содержимым вместо рывка, и `afterLeave` по окончании анимации ухода. `backGuard` по умолчанию равно true и осмысленно только вместе с `closable`: окно, отказывающееся от Escape, отказывается и проглатывать жест «назад».

Две опции содержимого есть только во Vue. `draggable` превращает шапку в ручку перетаскивания, двигающую десктопную рамку (телефонная шторка никогда не перетаскивается); `windowed` + `overscanScreens` рендерят внутри прокручиваемого тела только дочерние элементы рядом с вьюпортом, а `autoFollow` держит потоковое тело прижатым к низу — показывая локализованный тег «Auto», пока следит, и FAB «назад к низу», как только пользователь прокручивает прочь.

**[D]** `Modal` в Rust зеркалирует контракт рамки (те же классы `.hk-modal-*`, та же таблица стилей, скомпилированная из `HkModal.scss`) и не имеет ничего из этой машинерии. Он рендерится на месте с `position: fixed` и без `<Teleport>`, поэтому хост обязан держать его вне трансформированных предков и предков с `contain`; он не несёт z-полосы, поэтому порядок DOM и контекст наложения хоста решают, что рисуется сверху. Escape привязан на `.hk-modal-root` точно как во Vue — но без ловушки фокуса диалог получает клавишу, только пока что-то внутри него держит фокус, поэтому Rust-хост либо фокусирует рамку (`tabindex="-1"`), либо подключает Escape сам. Здесь нет ни `afterLeave` (нет драйвера ухода), ни защиты «назад», ни перетаскивания, ни оконного рендеринга, ни автоматического следования.

`footerActions` на стороне Rust — это данные с необязательным `on_click`: обработчик подключён к зеркалированному `Button`, но снимок его не выполняет. `on_close` общий для ✕, нажатия на оверлей и Escape.

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```
Нажатие ставит сигнал в `false`; вновь открытая рамка рендерит пустой vnode, пока хост не запишет `true` обратно, что и есть тот же контракт, принадлежащий вызывающему, что и свойство Vue. В статическом снимке ничто не запускается, поэтому карточка рисует открытую рамку вокруг своей кнопки «Reopen».

## Взаимодействие

Интерактивный пример держит `modelValue` в `ref`: ✕, маска и Escape порождают `false`, хост записывает его обратно, и рамка размонтируется после своего ухода. Сторона Rust этой карточки — декларативная форма выше; у снимка нет обработчика, который можно запустить.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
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
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Свойства** — `Modal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->
## Доступность

- Рамка — `role="dialog"` с `aria-modal="true"` и берёт свой `aria-label` сначала из `surfaceTitle`, затем из `title`. У диалога без обоих **нет доступного имени** — передавайте одно из двух, даже для окон из одного хрома.
- Vue ловит Tab внутри рамки, переносит фокус внутрь при открытии и возвращает фокус тому, что было в фокусе раньше, при закрытии; это возвращение происходит на ребре завершения, то есть после анимации ухода. Рамка Rust поставляет атрибуты `role` / `aria-modal` / `aria-label` и `tabindex="-1"`, но без ловушки и без управления фокусом: хост должен разместить фокус и вернуть его.
- Escape закрывает, только пока `closable`. Vue читает клавишу на корне, проглатывает её, когда обрабатывает (поэтому слушатели Escape уровня страницы не видят второго действия), и уступает вложенному элементу управления, который уже вызвал `preventDefault`; рамка Rust зеркалирует обработку нажатия на корне, но без ловушки видит Escape, только пока фокус внутри диалога.
- ✕ — настоящая кнопка, названная ключом i18n `hikari::modal.close` («Close»); Vue дополнительно принимает `closeLabel` для более конкретной формулировки («Dismiss message»). Форма Rust всегда использует локализованное значение по умолчанию.
- Оверлей — простой `div`, а не фокусируемый элемент: он только закрывает указателем, а клавиатурный путь к тому же результату — Escape. Нажатия на оверлей проходят только при `closable`, поэтому окно без закрытия не может быть случайно закрыто касанием.
- Пока окно открыто, Vue кладёт запись истории (`backGuard`), чтобы системный жест «назад» закрывал верхнее окно; она освобождается при закрытии и пропускается для окон без закрытия, которые не должны проглатывать жест, который не могут почтить.

## Связанные компоненты

- [AdaptiveDialog](./adaptive-dialog.md) — тот же контракт, но на телефонах он рендерит выдвижную панель вместо этой рамки.
- [ConfirmDialog](./confirm-dialog.md) — подтверждение в 24rem, построенное на этой рамке, с путём закрытия, подключённым к отмене.
- [Drawer](./drawer.md) — окно, причаленное к краю, когда поверхность должна приходить сбоку, а не из центра.
- [ProgressDialog](./progress-dialog.md) — окно прогресса без закрытия, управляемое службой-одиночкой.
- [MessageBox](./message-box.md) — императивный API подтверждения для мест вызова, которые не рендерят компонент.
- [Popover](./popover.md) — привязанный слой для поверхностей, за которыми страница остаётся годной.
