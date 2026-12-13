---
title: Всплывающая подсказка
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip Всплывающая подсказка

`HkTooltip` — облегчённая подсказка: текстовый пузырь, привязанный к триггеру, показываемый после короткой задержки при наведении или фокусе и исчезающий, когда указатель или фокус уходят. На стороне Vue тот же компонент несёт и второй режим — `trigger="click"` — который превращает пузырь в небольшую поверхность подтверждения с собственными действиями.

- Обращайтесь к нему ради аннотации, которая *описывает* элемент управления: смысл глифа, усечённое значение, сочетание клавиш. Это текст плюс, в режиме клика, решение — никогда меню выборов; для списка используйте [PopupSelect](./popup-select.md), для панели с содержимым — [Popover](./popover.md).
- Пузырь не может держать ничего, по чему пользователь должен щёлкать в режиме наведения, и он никогда не блокирует указатель: таблица стилей ставит `pointer-events: none`, чтобы подсказка не могла съесть щелчок, который её вызвал. Режим клика возвращает события указателя, только пока пузырь видим.
- Он сидит рядом с [Popover](./popover.md), а не поверх него: обе — поверхности менеджера всплывающих элементов (полоса подсказок), и ни одна не построена из [FloatingLayer](./floating-layer.md). [SelectPanel](./select-panel.md) и [PopupSelect](./popup-select.md) его не рендерят; подсказка на строке селекта — собственное решение хоста.

## Импорт

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```
Rust-форма — `Tooltip(TooltipProps { … })`; триггер — поле `children: Element`, и его можно писать напрямую дочерними элементами компонента внутри `rsx!`. Любое свойство можно опустить — `text` по умолчанию `""` (Vue делает его необязательным тоже, `String` с `default: ""`), `placement` — верх, `delay` — 300 ms.

## Наведение, фокус, задержка и четыре стороны

Подсказка включается по `mouseenter` и по `focusin` (события фокуса всплывают, поэтому обёртка использует пару `in`/`out`, а не `focus`/`blur`). Через `delay` пузырь появляется; уход его прячет и отменяет ожидающее показывание. Фокусная половина — **только для клавиатуры**: фокус, который платформа не помечает как `:focus-visible` — окно, усаживающее курсор скриптом при открытии, скрипт хоста, перемещающий фокус, — никогда не открывает подсказку, а подсказка, всплывшая из-за фокуса, гаснет при следующем движении указателя вне триггера. Пустой `text` не показывает ничего вовсе — пустой пузырь хуже отсутствующего, и обе среды выполнения его отсекают.

Размещение — одна из четырёх сторон — `top` (по умолчанию), `bottom`, `left`, `right` — с промежутком 8px (`TOOLTIP_GAP_PX` на стороне Rust, тот же `TOOLTIP_GAP_PX` в `runtime/tooltipPosition.ts` во Vue). Геометрия — **чистая функция** с обеих сторон: `tooltip_position_declarations(rect, placement, max_width)` возвращает пять объявлений в порядке Vue — `width: max-content`, необязательный `max-width`, `top`, `left`, `transform` — а `tooltip_position_style` склеивает их в одну встроенную строку.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```
Обе карточки рендерят один и тот же контракт DOM: `span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger` (кнопка) и `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`. Различие — *как* пузырь становится видимым, — и в карточках этой страницы ни один пузырь не виден: статический предпросмотр не может навести указатель на триггер (см. заметку ниже).

> **Снимок показывает скрытое состояние (Rust, намеренно).** Vue монтирует поповер лениво при первом включении и переключает `.hk-tooltip-visible`; зеркало Rust рендерит поповер с первой отрисовки, и собственное `opacity: 0` таблицы стилей держит его невидимым — так говорит комментарий документации к правилу `HkTooltip.scss`. Ни один пример не открывает пузырь, а статический предпросмотр не может навести указатель на триггер. Поэтому видимый пузырь **не** входит в примеры этой страницы; в карточке TSX те же две кнопки показывают его по-настоящему при наведении или фокусе после задержки.

`[D]` **Носитель видимости различается намеренно.** Vue переключает класс; зеркало Rust пишет встроенный `opacity` поповера (0 ↔ 1) — то самое объявление, которое несёт правило `.hk-tooltip-visible`, — потому что хуки тела компонента в tairitsu 0.5.22 ограничены областью рендера, и флаг `visible`, живущий один рендер, сбрасывался бы любым перерендером родителя. Класс остаётся в таблице стилей для формы Vue и для хостов, ставящих его сами.

`[D]` **Ленивое монтирование не воспроизведено.** Поповер Vue существует только после первого включения (плотный список тегов ни разу не наведённых подсказок не стоит ни телепортированного узла, ни регистрации в полосе, ни проводки указателя). Зеркало Rust рендерит поповер с первой отрисовки и никогда не регистрируется в менеджере всплывающих элементов.

## Чего зеркало Rust не делает

Геометрия Rust — **минимальный** вариант прохода размещения Vue. Математика привязки — из Vue, но три вещи отсутствуют, и отсутствуют намеренно, а не случайно:

- деление на `ancestorZoom(document.body)` (`runtime/cssZoom.ts`) — множитель равен 1.0 в каждом корне без CSS-зума;
- проход измерения и зажима у `applyTooltipPosition` (переворот, потолок, сжатие, прижатие к отступу вьюпорта) — пузырь, который вылез бы за отступ, **не** переворачивается и не сжимается, он сохраняет размещение привязки;
- ребро `afterLeave` и любой драйвер перехода ухода, поэтому нет события «уход завершён», о котором сообщать.

`max_width` всё равно переопределяет собственный потолок таблицы стилей в 280px, и пишется в той же позиции, в какой пишет Vue (`width` первым, затем `max-width`).

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```
Потолок и есть суть этих двух карточек: один и тот же длинный текст, перенесённый при `max-width: 120px` вместо 280px таблицы стилей. На стороне Rust встроенный стиль поповера — `width:max-content;max-width:120px` с первой отрисовки; на стороне TSX он пишется, когда пузырь включается. Ни одна карточка не может показать перенесённый блок статически — наведите на триггер TSX или запустите пример Rust в сборке wasm.

Клавиатурная модель для хоста, которому её надо зеркалировать: `ArrowDown` / `ArrowUp` и `Enter` принадлежат триггеру при обычном использовании; сама подсказка не владеет клавишами, а Escape в режиме наведения ничего не делает. В режиме клика форма Vue закрывается по Escape и по нажатию указателем вне триггера и пузыря и возвращает фокус триггеру.

> **Чего зеркало Rust запустить не может: касание.** Vue отдаёт нажатие касанием или пером в `runtime/touchHint.ts` (`armTouchHint(wrapper, text, { pointerId, origin })`): долгое нажатие показывает закреплённую сверху полосу подсказки, быстрое касание не показывает ничего, а синтетические мышиные события нажатия подавляются на 600 ms (`TOOLTIP_TOUCH_SUPPRESS_MS`). Зеркало не может запустить этот распознаватель — ему нужны слушатели захвата на уровне документа, а `tairitsu_vdom::DomOps` ограничен элементом. Вместо этого нажатие уходит через `on_touch_hint` как `TooltipTouchHintRequest { text, pointer_id, client_x, client_y }`, и **хост** взводит собственное долгое нажатие и монтирует `TouchHintBar`. Хост, который ничего не подключил, не получает подсказки при касании: касание не откатывается к привязанному пузырю, что и есть vue-шное «быстрое касание ничего не показывает».

> **Дефект в исходниках (Rust).** Id поповера выделяется на **рендер** (`next_tooltip_id()` внутри тела компонента), а не один раз на экземпляр, как делает Vue (`popupSeq` в setup). Комментарий документации это признаёт («перевыделяется на рендер, а не один раз на экземпляр») и держит хук измерения (`data-hk-tooltip-anchor`) в синхроне, чтобы обработчик никогда не указывал на устаревший элемент, — но каждый перерендер Rust-подсказки переписывает id на обёртке, на `aria-describedby` и на поповере. Всё вне компонента, что захватило id (тест, собственная проводка `describedby` хоста), устаревает на следующем перерендере родителя.

> **Дефект в исходниках (Rust).** `aria-describedby` рендерится **статически** на обёртке, поэтому каждая подсказка на странице — включая тысячи в плотном списке, которые никогда не показываются, — постоянная связь описания. Vue связывает его, только пока существует его лениво смонтированный поповер (`visible`), поэтому скринридер во Vue объявляет подсказку только когда она действительно на месте. На стороне Rust описание приклеено всегда; это намеренный компромисс (узел поповера существует всегда, поэтому связь всегда валидна), но он меняет то, что вспомогательные технологии читают при фокусе.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**Свойства** — `Tooltip`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->
## Доступность

- Пузырь — `role="tooltip"`; обёртка — привязка, которая его описывает. Во Vue обёртка несёт `aria-describedby`, **пока пузырь видим**; зеркало Rust несёт его постоянно — см. дефект в исходниках выше, прежде чем полагаться на то, когда объявляется описание.
- Подсказка — дополнение, никогда единственное имя. Положите настоящий смысл в собственный текст триггера или его `aria-label`; если подсказка исчезает при потере фокуса, пользователь клавиатуры, который никогда не наводит, не получает ничего.
- Режим наведения не берёт событий указателя, поэтому пузырь никогда не может закрыть свой триггер и сам не может быть наведён. Не кладите ссылки в подсказки наведения — они недостижимы по конструкции.
- `trigger="click"` (Vue) — другой контракт: пузырь становится `role="dialog"` с `aria-haspopup="dialog"` и живым `aria-expanded` на обёртке, берёт фокус при открытии (`tabindex="-1"`), закрывается по Escape (возвращая фокус триггеру) и по внешнему нажатию указателем, и метит закрытый поповер `inert`, чтобы его действия не были ни остановками Tab, ни объявлялись. Используйте его для форм «вы уверены?» и передавайте вопрос в `text` — он становится заголовком `aria-labelledby` диалога.
- Касание: привязанный пузырь под пальцем прячет самый элемент, который осматривают, поэтому шар передаётся в закреплённую сверху полосу подсказки с обеих сторон. При быстром касании не показывается ничего.
- `[D]` У зеркала Rust нет режима клика, нет `inert`, нет проводки закрытия и нет возврата фокуса. Поверхность подтверждения на стороне Rust — это [Popover](./popover.md) с собственным `on_open_change`, а не `Tooltip`.

## Связанные компоненты

- [Popover](./popover.md) — интерактивный родственник: та же привязка, настоящая панель, закрытие и фокус.
- [IconButton](./icon-button.md) — обычный триггер для подсказки к глифу.
- [PopupSelect](./popup-select.md) — когда то, что рядом с элементом управления, выбор, а не описание.
- [FloatingLayer](./floating-layer.md) — другая сторона той же полосы: хром, который должен переживать окна.
