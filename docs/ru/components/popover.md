---
title: Поповер
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover Поповер

`HkPopover` — общая привязанная поверхность библиотеки: панель, прикреплённая к триггеру, телепортированная из потока DOM, на любом из двенадцати размещений, с затемнением страницы позади на десктопе и формой нижней шторки на телефонах. Он владеет поверхностью и ничем больше — содержимое это слот хоста, — поэтому из него построено каждое взаимодействие вида «открой что-нибудь рядом с этим элементом управления».

- Обращайтесь к нему, когда содержимое принадлежит триггеру и должно закрываться: панель фильтров от кнопки в шапке, карточка деталей от строки, компактная форма от глагола на панели инструментов. Для подсказки при наведении используйте [Tooltip](./tooltip.md) — пузырь, который не может держать элементы управления; для списка выборов — [SelectPanel](./select-panel.md) или [PopupSelect](./popup-select.md).
- **Это шарнир группы.** [PopupSelect](./popup-select.md) монтирует его для своего слоя списка (зеркало Rust буквально рендерит вложенный `Popover`); [Tooltip](./tooltip.md) — его облегчённый родственник на тех же полосах менеджера всплывающих элементов; [ContextMenuProvider](./context-menu-provider.md) и [SelectPanel](./select-panel.md) заимствуют *грамматику поверхности* семейства (холст `.hk-select-popout*` и встроенную геометрию `position: fixed`), а не этот компонент. [FloatingLayer](./floating-layer.md) и [AmbientLayer](./ambient-layer.md) — две постоянно включённые полосы, а не привязанные поверхности.
- Триггер — забота хоста: этот компонент никогда не рендерит кнопку, никогда не переключает себя и никогда не решает, когда открываться. `modelValue` / `open` контролируются с обеих сторон.

## Импорт

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```
Rust-форма — `Popover(PopoverProps { … })`; содержимое — поле `children: Element`. Внутри `rsx!` содержимое панели можно писать **напрямую** дочерними элементами компонента (это зеркало слота по умолчанию), и любое свойство можно опустить — кроме `open`, который по умолчанию `false`, поэтому закрытый поповер не рендерит ничего вовсе. В Rust по умолчанию `backdrop` равно `true`, а `placement` — `bottom`.

> **Значение по умолчанию `open` в Rust — `false`; во Vue это обязательное свойство.** Vue делает `modelValue` `required: true`, поэтому спорить о «состоянии по умолчанию» там не о чем — расхождение кусает только Rust-хоста, забывшего `open: true`. Это ещё и значит, что **каждый пример Rust на этой странице явно передаёт `open: true`**: привязанная панель иначе невидима для снимка, а даже открытая панель рисуется из встроенной геометрии, а не из интерактивного рантайма.

## Размещение, геометрия и ветвь шторки

Экземпляр также предоставляет `reposition()`: на следующем кадре анимации он заново измеряет якорь и панель. Вызывайте его после перемещения раскладки, не видимого наблюдателям, — смена transform у предка (например, масштаб просмотрщика) сдвигает якорь, не меняя его размер.

Двенадцать размещений — это `side` × `start | center | end`; голые стороны (`top`, `bottom`, `left`, `right`) означают *центр*. Vue измеряет элемент привязки всякий раз, когда панель открывается или вьюпорт сдвигается, а затем переворачивает и зажимает в отступе вьюпорта. Форма Rust принимает **прямоугольник** — `PopoverAnchorRect { x, y, width, height }`, измеряемый хостом через `platform::get_bounding_client_rect` или `anchor_rect_from_element_id("<id>")`, — а чистая `popover_position_style(placement, anchor, offset)` пишет `left` / `top` (или `bottom` / `right` для сторон `Top*` / `Left*`) плюс `transform` выравнивания. Боковой отступ по умолчанию 4px с обеих сторон.

Ветвь шторки включается по `sheet_on_mobile` + живой ширине вьюпорта (`< 768px`) в Rust и по `useBreakpoint().isMobile` во Vue. На ветви шторки панель несёт `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, ручку, полосу заголовка и кнопку закрытия; у привязанной ветви есть `role="dialog"` и больше ничего модального.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```
`padding` берёт общее перечисление внутреннего отступа крейта — ту же шкалу `HkPad`, которую читает каждый контейнер. Оно живёт в `hikari_components::utils`, **не** в prelude и не в корне крейта, поэтому второй блок Rust выше несёт собственную строку `use hikari_components::utils::HkPad;`: обёртка блоков в движке импортирует только глоб корня и prelude. Опустите `padding`, и эта строка вам никогда не понадобится.

Обе карточки рисуют одну и ту же открытую панель с одними и теми же модификаторами: `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content` с `role="dialog"` и `aria-label="Details"`. Карточка TSX ведёт себя как настоящий поповер — нажмите триггер, щёлкните в любом другом месте, нажмите Escape; карточка Rust — статическое изложение открытой рамки, с `backdrop: false`, потому что она сидит в сцене с рамкой и иначе затемнила бы всю карточку.

> **Замечание о снимке.** Поповер Vue монтируется только после своего ребра открытия (`machine.mounted`), поэтому в статическом снимке он появляется только потому, что `open` там стартует с `true`. Зеркало Rust рендерит с первой отрисовки всякий раз при `open: true` — ждать анимационную машину нечего, поэтому же карточка Rust не может показать переход ухода.

`[D]` **Ни автоматического переворота, ни зажима в Rust.** Зеркало использует размещённую сторону/выравнивание дословно — это путь Vue с `autoFlip: false`, — потому что переворот и зажим нужны *измеренный* блок панели, а в крейте нет пары «ref + измерение». На практике: панель Rust у края вьюпорта может выйти за край; хост выбирает размещение, которое вписывается.

## Закрытие: щит, хост и то, чего нет

Vue ставит слушатель щелчка на `document` в фазе захвата, пока панель открыта; `closeOnBackdrop` его запирает, и он действует независимо от того, затемняет ли подложка страницу. Он также щадит привязку (`anchorRef.contains(target)`) и — что важно — щадит *более высокий* слой поповеров, чтобы выбор опции во вложенном всплывающем блоке не хлопал панелью родителя.

Зеркало Rust хранит то же правило и переиспользует щит кликов вне на всю страницу из крейта (`overlay::outside_click`): пока привязанная ветвь открыта, щелчок вне хоста слоя и вне `anchor_selector` просит хост закрыться через `on_open_change(false)`. **Передавайте селектор триггера в `anchor_selector`** — иначе щелчок по триггеру закроет панель раньше, чем пройдёт собственный переключатель триггера, и переключатель её снова откроет.

`popover_shields(close_on_backdrop, sheet_branch)` — чистое изложение шлюза: только привязанная ветвь и только когда `closeOnBackdrop` позволяет. Ветвь шторки закрывается через своё затемнение.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```
Обе карточки показывают форму «закрытием владеет хост»: на стороне TSX через `backdrop={false}` (без затемнения страницы) — затем щёлкните вне открытой панели и смотрите, как она закроется, потому что поповер без подложки всё равно закрывается по клику вне, если `closeOnBackdrop` не говорит иного. Карточка Rust отключает этот путь вовсе и дополнительно передаёт `anchor_selector`, *единственный* способ сообщить ей, какой элемент триггер. Карточка Rust никогда не рендерит `#details-trigger`: у снимка нет триггера для отрисовки, а селектор инертен без страницы, где слушать (см. следующую заметку).

> **Чего снимок показать не может (Rust).** `outside_click::arm` возвращает `false` на серверной/нативной платформе — слушать нечего, — поэтому хост слоя просто **не** несёт атрибута `data-hk-outside` в отрендеренном снимке. Поведение существует в браузерной сборке; разметка здесь — честный статический кадр. Не читайте отсутствующий атрибут как «щит не работает».

> **Дефект в исходниках (Rust).** Обработка Escape в `Popover` не имеет защиты `defaultPrevented`, в отличие от `onPanelKeydown` во Vue — Vue намеренно уступает клавишу элементу управления внутри слота, который уже её поглотил (правило приоритета `HkModal` / `HkDrawer`), а зеркало Rust закрывает безусловно. Панель, размещающая собственную обработку Escape (вложенный select, поиск по первым буквам), закроет поповер **и** выполнит внутренний обработчик на том же нажатии. Пока это не исправлено, не вкладывайте элементы управления, владеющие Escape, на уровень внутрь Rust-`Popover`.

> **Дефект в исходниках (Rust).** `aria-modal="true"` в режиме шторки выдаётся зеркалом точно так, как его выдаёт Vue, но ничто в зеркале Rust не ловит фокус и не переносит его в шторку (`tabindex="-1"` печатается, фокус никогда не размещается). Поверхность, помеченная как диалог, чей фокус остаётся на триггере, — противоречие, которое пользователь вспомогательных технологий заметит. Форма Vue фокусирует панель при открытии; Rust-хост должен сделать это сам.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**Свойства** — `Popover`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->
## Доступность

- Привязанная панель — `role="dialog"` с `title` как `aria-label` (Vue передаёт `title || undefined`, Rust отбрасывает пустой заголовок). Она **не модальна**: `aria-modal` и `tabindex` добавляются только на ветви шторки. Дайте ей заголовок — поповер без заголовка вообще не имеет доступного имени.
- Ветвь шторки добавляет `aria-modal="true"` и берёт фокус (`tabindex="-1"`), ручку, которая её закрывает, и строку заголовка с кнопкой ✕, подписанной локализованным «Close». На мобильном поповер *и есть* слой окна; не кладите внутрь второй диалог. В Rust половина с фокусом не происходит — см. дефект в исходниках выше.
- `closeOnBackdrop` управляет случайным *жестом закрытия*, а не закрываемостью: Vue никогда не спрашивает его, когда хлебная крошка стека модальных окон закрывает шторку, и шторка всегда рендерит свой ✕. Не превращайте его в переключатель «модальности».
- Escape закрывает панель, **если только элемент управления внутри неё не поглотил клавишу первым** (Vue проверяет `defaultPrevented`). Именно этот приоритет позволяет вложенному select закрыться в одиночку.
- Пока поповер открыт, он подавляет нативные подсказки `title` на привязке и её потомках (Vue), поэтому подсказка при наведении не может сработать поверх открытой поверхности. Заголовки, добавленные в поддерево *после* открытия, не подавляются — они задуманное содержимое.
- Rust: управления фокусом нет. Хост должен перевести фокус в панель при открытии, вернуть его на триггер при закрытии и закрыть панель по Escape, когда размещает поверхность внутри большего окна.
- `[D]` События `mouseenter` / `mouseleave` во Vue срабатывают на всей панели, поэтому хост может реализовать переход hover-intent между триггером и панелью без петли «открыть → уйти → закрыть → войти». У зеркала Rust такой пары нет.

## Связанные компоненты

- [PopupSelect](./popup-select.md) — выборщик, построенный на этом слое.
- [Tooltip](./tooltip.md) — родственник только для наведения, для текстовых подсказок.
- [SelectPanel](./select-panel.md) — поверхность выпадающего списка, заимствующая тот же холст и геометрию.
- [FilterTrigger](./filter-trigger.md) — аффорданс в шапке, размещающий панель в поповере.
- [FloatingLayer](./floating-layer.md) — хром страницы, переживающий стек окон, вместо панели триггера.
