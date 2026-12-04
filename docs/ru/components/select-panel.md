---
title: SelectPanel Панель выбора
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel Панель выбора

`HkSelectPanel` — **поверхность** выпадающего списка, которую открывает select, отделённая от триггера select: дай ей привязку и содержимое строк, и она ведёт себя в точности как панель, которую открыл бы `HkSelect` — выпадающий список на одной стороне триггера на десктопе, нижний лист на телефонах, затемнение, ручка, заголовок и строки.

- Прибегай к нему, когда нужны *вид и поведение* выпадающего списка без того, чтобы быть `<select>`: поповеры фильтров, привязанные к кнопкам со значком, поповеры со списком флажков, средство выбора с пользовательской разметкой строк. Для элемента в форме поля, который уже владеет своим триггером, используй [PopupSelect](./popup-select.md); для меню глаголов [ContextMenuProvider](./context-menu-provider.md) заимствует этот холст; для свободного содержимого панели без модели вариантов — [Popover](./popover.md).
- Это **структурный** конец цепочки: [PopupSelect](./popup-select.md) — компонент, который ставит триггер перед select-подобным списком, и на стороне Vue именно он компонует `HkPopover`, а не эта панель. Их общее — взаимозаменяемая грамматика DOM (`hk-select-popout*`, `hk-select-sheet*`, `.hk-select-option`) и помощник геометрии — поэтому контекстное меню, выпадающий список select и поповер-панель приземляются относительно привязки одинаково.
- Две полосы содержимого, и они важны: слот по умолчанию **прокручивается**, закреплённый заголовок — нет. Помести поле поиска с живым фильтром в `pinnedHeader`, и оно останется на месте, пока каталог прокручивается под ним.

## Импорт

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

Форма Rust — это `SelectPanel(SelectPanelProps { … })`. Два имени свойств отличаются от Vue: привязка — это **прямоугольник** (`SelectAnchorRect`, та же форма, что `PopoverAnchorRect`), а *слот* `pinnedHeader` из Vue — это `pinned_header: Option<Element>`. Строки — типизированная модель (`Vec<SelectOption>`), а не произвольная разметка.

## Размещение, паритет ширины и ограничение

`placement` — это `bottom-start` (значение по умолчанию на обеих сторонах), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`. `offset` — зазор до привязки (4px на обеих сторонах), а `matchAnchorWidth` привязывает минимальную ширину выпадающего списка к триггеру — это паритет select, нужный каждому выпадающему списку.

`maxHeight` ограничивает **десктопный выпадающий список** и ничего больше: он публикуется как `--hk-select-panel-max-height` на `.hk-select-popout`, а мобильный лист намеренно его игнорирует (лист прижимается к своему содержимому вплоть до семейного потолка в 80% вьюпорта). Некорректное значение не санируется — оно становится невалидным во время вычисления значения и разрешается в `max-height: none`, то есть без ограничения.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

Обе карточки показывают открытый выпадающий список под триггером: `div.hk-select-popout-host[data-side="bottom"][data-align="start"]`, оборачивающий `div.hk-select-popout[aria-label="Mailbox"]`, с ограничением на внутренней панели. Строки Vue — то, что отрисует слот; строки Rust генерируются из `options` с четырьмя маркерами `data-*`. Карточка TSX — работающая панель: нажми триггер, щёлкни по области строки, нажми Escape или щёлкни снаружи; карточка Rust рисует заданный кадр с `active_branch`, закреплённым на `Popout`, чтобы серверный рендер (который сообщает десктопную ширину) никогда не дрейфовал в ветвь листа.

> **Чего снимок показать не может (Rust).** Выпадающий список отрисовывается со встроенной геометрией `position: fixed` из `SelectAnchorRect`, а зеркало его не телепортирует; поэтому он рисуется внутри любой коробки, которую написал его хост. Именно поэтому каждый пример на этой странице передаёт явный `anchor` и держит панель внутри ограниченной обёртки. Защитный атрибут `data-hk-outside` в статичном рендере **отсутствует** — `outside_click::arm` сообщает "no page to listen on" вне браузера, — и его отсутствие здесь не является пробелом в поведении.

## Два форм-фактора и закреплённая полоса

`sheetOnMobile` (по умолчанию `true` на обеих сторонах) пристёгивает панель как нижний лист ниже 768px: затемнение (щелчок закрывает), панель `role="dialog"` + `aria-modal="true"`, ручка, строка заголовка с ✕, затем список. Выше точки перелома это привязанный выпадающий список. Vue решает один раз, на границе открытия, и запоминает форм-фактор рождения (`activeBranch`), поэтому пересечение вьюпорта в полёте закрывается в той форме, в которой родилось; зеркало Rust принимает это как управляемое свойство `active_branch` или решает заново по живому вьюпорту при каждом рендере.

`pinned_header` / слот `pinnedHeader` — структурное решение, а не стилевое: с ним выпадающий список отращивает модификатор `is-pinned-header`, голову `.hk-select-popout-pinned` и область прокрутки `.hk-select-popout-body-host` → `.hk-select-popout-body` (лист получает `.hk-select-sheet-pinned` между строкой заголовка и телом). Без него выпадающий список сохраняет DOM до появления слота байт в байт и прокручивается как одна коробка.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

Обе карточки несут полосу: карточка TSX через слот `pinnedHeader` (*присутствие* слота — это то, что `hasPinnedHeader()` читает при каждом рендере), карточка Rust через `pinned_header: Some(...)`. Получающаяся колонка одна и та же — закреплённая голова, хост тела, тело, строки — и строки несут те же маркеры `.hk-select-option`. `max_height` всё равно попадает на панель, потому что с закреплённым заголовком панель — закрытая флекс-колонка, ограничивающая тело.

> **Пробел Rust — нет перехода, нет морфинга размера, нет накладной полосы прокрутки.** Крейт не поставляет переходов входа/выхода (имена `hk-select-popout-*` / `hk-select-sheet-*` — это `<Transition>` из Vue), ни машины поверхности, ни защиты от кнопки «назад», ни `scrollIntoView`, ни накладной полосы прокрутки. Он отрисовывает те же коробки и оставляет нативную полосу таблице стилей, которая прячет её на теле точно так же, как на панели. Закреплённая полоса меняет, *куда* пошла бы полоса прокрутки, а не то, что она есть.

## Клавиши, щелчок снаружи и разделение состояния

Vue держит писателя `open` в родителе, а `highlightedIndex` / `activeBranch` — в локальных ref; панель пересылает `keydown` со своей поверхности, чтобы владелец с моделью вариантов (как `HkSelect`) мог вести свою навигацию стрелками/Enter. Зеркало Rust ничего не хранит: `open`, `highlighted_index` и `active_branch` — все свойства с писателями `on_open_change` / `on_highlight_change` / `on_value_change`, а грамматика клавиш — чистый `select_panel_key_action(key)`: стрелки шагают курсором с переносом, Enter фиксирует подсвеченную строку, если она не отключена, Escape закрывает **и поглощает клавишу ровно один раз**, чтобы диалог, в котором живёт панель, не закрылся на то же нажатие.

Щелчок снаружи — это общий для страницы щит крейта, только на ветви выпадающего списка (лист закрывается через своё затемнение). Ему нужен селектор триггера в `anchor_selector` — иначе щелчок по триггеру закроет панель до того, как запустится собственный переключатель триггера. `select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` — экспортированный предикат, который хост может спросить напрямую.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

Размещение вверх — и есть суть: элемент управления у нижнего края страницы открывает панель **над** триггером, и обе карточки говорят это через `top-start` (геометрия Rust пишет `bottom` вместо `top`, так что высота панели не нужна). Карточка Rust добавляет `anchor_selector`, потому что прямоугольник не может ответить на вопрос «нажатие пришлось на триггер?», — а `sheet_on_mobile: false` закрепляет выпадающий список на стороне Rust, что карточка TSX получает бесплатно, никогда не выходя из десктопной точки перелома в предпросмотре.

`[D]` **Нет авто-переворота, нет ограничения.** Обе возможности нужны *измеренной* коробке панели (`offsetWidth` / `offsetHeight`, вьюпорт попапа, ограничение по жёлобу), а в крейте нет пары ref + измерение. Зеркало Rust использует заданную сторону/выравнивание дословно — ровно путь Vue `autoFlip: false`, — поэтому `data-side` / `data-align` несут **заданную** ориентацию там, где Vue пишет **разрешённую**.

`[D]` **Нет автозакрытия по точке перелома.** Vue закрывает открытую панель, когда вьюпорт пересекает 768px. Ветвь Rust решается заново при каждом рендере (или закрепляется `active_branch`); хост пересчитывает её при изменении размера через экспортированный `select_panel_branch(sheet_on_mobile, viewport_width)`.

> **Дефект исходного кода (Rust).** `SelectPanelProps::open` задокументирован как "Vue: `open`, required — CONTROLLED (the parent owns the flag)", но **не несёт `#[default]`** — сгенерированная таблица API выше показывает `false` в столбце Default только потому, что инструмент откатывается к собственному значению по умолчанию типа. Поэтому место вызова в Rust *должно* писать `open:`, а `..Default::default()` тихо даёт `open: false`. Ничего не ломается; риск — хост, который строит свойства через `..Default::default()` и молча отрисовывает ничего, потому что закрытая панель по замыслу производит пустой vnode («a closed panel mounts no surface»). Передавай `open: true` (или реальный флаг хоста) явно.

> **Дефект исходного кода (Rust).** Глиф ✕ ветви листа нарисован в `IconButtonSize::glyph_px` (20px при размере 32), а не в буквальном 16 из Vue, — расхождение уровня строки, которое зеркало `IconButton` документирует для каждого вызывающего. Это косметика, но она значит, что кнопка закрытия листа на стороне Rust видимо крупнее, чем на стороне Vue.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**Свойства** — `SelectPanel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Доступность

- Назови поверхность через `title`: оно становится `aria-label` выпадающего списка, а на листе это и заголовок, и доступное имя. Панель без заголовка — безымянный слой.
- Ветвь листа — настоящий диалог: `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, ручка и ✕ с локализованной подписью "Close". У ветви выпадающего списка нет собственного `role` — ожидается, что семантику несут строки. Vue пересылает `keydown` владельцу, чтобы его модель вариантов поставляла `aria-selected` / роли listbox; зеркало Rust отрисовывает маркеры `div.hk-select-option` и оставляет роли собственной обёртке хоста.
- Escape закрывает один слой и поглощает клавишу (`select_panel_key_action` → `CloseAndConsume`), поэтому диалог, в котором живёт панель, сохраняет свой собственный Escape. Стрелки переносятся; Enter фиксирует только фиксируемую строку; каждая другая клавиша пересылается.
- Панель должна держать фокус, чтобы её клавиши доходили, а лист Vue фокусирует себя при открытии. Зеркало Rust — нет; хост перемещает фокус внутрь и возвращает его при закрытии.
- Строки помечают состояние атрибутами **только по присутствию**: `data-highlighted`, `data-checked`, `data-disabled` либо присутствуют (`="true"`), либо отсутствуют, никогда `="false"`, потому что сериализованное `"false"` всё равно совпало бы с селектором `[data-*]`. Читай их как булевы значения, а не как строки.
- Помести поле поиска в `pinnedHeader`, а не в прокручиваемое содержимое: иначе первое же проведение пальцем прокрутит фильтр (и его кольцо фокуса) с листа.
- `[D]` Vue запускает фильтр дублирующихся заголовков на мобильном листе (`.hk-sheet-dup-title` скрывает содержимое, которое повторяет заголовок панели). Зеркало Rust отрисовывает только строки и никогда не сканирует; класс остаётся крючком для хостов, которые вкладывают собственную разметку.

## Связанные компоненты

- [PopupSelect](./popup-select.md) — элемент управления «триггер плюс список», построенный рядом с этой панелью.
- [Popover](./popover.md) — универсальная привязанная поверхность, когда у содержимого нет модели вариантов.
- [ContextMenuProvider](./context-menu-provider.md) — меню, привязанное к указателю, на этом холсте.
- [Select](./select.md) — каноническое поле, из которого была извлечена эта поверхность.
