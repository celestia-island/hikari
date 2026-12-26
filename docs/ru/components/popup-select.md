---
title: Всплывающий выбор
icon: square-chevron-down
component:
  layer: layer2
  group: popovers
  order: 170
  vue: HkPopupSelect
  rust: PopupSelect
---

# PopupSelect Всплывающий выбор

`HkPopupSelect` — управляемый селектор: триггер в форме поля плюс привязанный выпадающий список и нижний лист на телефонах. Он существует для плотных строк, которые выглядели бы слишком крупными как стандартный `<select>` — значение условия фильтра, единица на панели инструментов, владелец ячейки таблицы — и это самый маленький компонент в этой группе, который является *полным элементом управления*, а не поверхностью.

- Прибегай к нему там, где нативный `<select>` не может нести анатомию строки (вторая строка описания, отметка выбора, ограничение прокрутки) и где окружающая строка уже называет поле (`hideLabel`). Для простого поля формы используй [Select](./select.md); для панели, чьё содержимое не является списком значений, — [Popover](./popover.md).
- **Он потребляет остальную часть этой группы.** В Vue он отрисовывает `HkPopover` для слоя (`placement="bottom"`, `offset: 4`, `backdrop: false`, `sheetOnMobile`, подпись поля как заголовок листа) и `HkScrollContainer` для прокручиваемого вьюпорта. В Rust он монтирует зеркальный `Popover` ровно с теми же свойствами — геометрия привязки приходит из `feedback::popover::popover_position_style` через это зеркало, — поэтому поведение поверхности этой страницы — это [Popover](./popover.md), а поведение поля — её собственное.
- Строки списка несут ту же грамматику `data-highlighted` / `data-select-index` / `data-checked`, что и [SelectPanel](./select-panel.md); эти два компонента — соседи, а не слои друг друга.

## Импорт

```tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PopupSelect, PopupSelectOption, PopupSelectSize, PopupSelectRow,
                                   // popup_select_display_label, popup_select_trigger_value,
                                   // popup_select_rows, popup_select_open_highlight,
                                   // popup_select_key_action, popup_select_viewport_style,
                                   // popup_select_trigger_classes
use hikari_components::prelude::*; // PopupSelectProps, PopoverAnchorRect, rsx!, VNode, EventHandler
```

Форма Rust — это `PopupSelect(PopupSelectProps { … })`. Vue принимает слот по умолчанию из `HkPopupSelectOption` наряду со свойством `options`; зеркало Rust отрисовывает только `options`. Пользовательская строка в этом слоте получает область `HkPopupSelectSlot` при каждом рендере — `select(value)` эмитит и закрывает, `close()` только закрывает, а `highlight(i)` вместе с `active(i)` двигает и подсвечивает курсор клавиатуры — те же связи, что у штатных строк. Привязка — это `PopoverAnchorRect` (Vue измеряет свой собственный `triggerRef`) и передаётся в переиспользуемый `Popover`. Стрелки вверх/вниз циклически двигают курсор по `options.length`, поэтому строка, добавленная слотом сверх `options`, доступна только указателем; прокрутка ориентируется на `data-select-index` строки.

## Триггер: что он говорит и как шагает

Текст триггера — заглушка, пока модель пуста, иначе подпись совпавшего варианта, иначе сырое значение — `popup_select_display_label` — экспортированное выражение этой цепочки откатов, а `popup_select_trigger_value` добавляет последнюю защиту (пустая разрешённая подпись снова откатывается к заглушке). Шеврон — 16px при `md` и 14px при `sm`, а `data-state` сообщает `open` / `closed`.

Клавиши, заново выраженные как чистый `popup_select_key_action(key, open)`:

- `Enter` / Space — переключить.
- `ArrowDown` / `ArrowUp` при **закрытом** — открыть (затем Vue заново взводит курсор из модели через watcher; `popup_select_open_highlight` — это взвод).
- `ArrowDown` / `ArrowUp` при **открытом** — шаг курсора с переносом.
- `Escape` при открытом — закрыть **и поглотить**, чтобы поверхность, в которой живёт этот селектор, сохранила свой собственный Escape; при закрытом — тихий no-op, который продолжает всплывать.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
    <p>{`Selected: ${value.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
            ],
            model_value: "inbox".to_string(),
        }
    }
}
```

Обе карточки показывают **закрытый** элемент управления: `div.hk-popup-select-wrapper` → `label.hk-popup-select-label` → `button.hk-popup-select-trigger[data-state="closed"]` с `span.hk-popup-select-value`, читающим "Inbox", и шевроном. Это не ограничение примера Rust — это честное значение по умолчанию, потому что `open` равен `false` на обеих сторонах, пока кто-то его не откроет. Карточка TSX живая: нажми её, шагай стрелками, выбери строку; карточка Rust отрисовывает кадр, который описывают её свойства, и сообщает выбранное значение через `on_value_change`.

> **Пробел происхождения (Rust).** У переиспользуемого `Popover` нет Teleport, поэтому слой рисуется на месте со встроенной геометрией `position: fixed`, выведенной из `anchor`. Дай `PopupSelect` в Rust явный `anchor` (как делает второй пример ниже), иначе поповер откатится к коробке по умолчанию из таблицы стилей — а в статичном рендере защитный атрибут `data-hk-outside` отсутствует (нет страницы, на которой слушать), что ожидаемо, а не сломано.

## Открытый кадр и анатомия строки

Вариант с `description` отращивает двухстрочное тело (`span.hk-popup-select-item-body` → `-label` + `-desc`); вариант без него сохраняет **точную** стандартную строку — голый span подписи, без обёртки, без оптического сдвига. Эта асимметрия намеренна в апстриме (контракт R2): описанная анатомия не должна протекать в строки, которым нечего описывать.

`open`, `highlighted_index` и `anchor` управляемые на стороне Rust (писатели `on_open_change` / `on_highlight_change`), потому что крейт ничего не хранит; Vue держит все три в локальных переменных и координирует экземпляры через синглтон уровня модуля `activePopupId`, чтобы одновременно был открыт только один поповер.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px", height: "260px", paddingTop: "8px" };
const options: HkPopupSelectOption[] = [
  { value: "inbox", label: "Inbox" },
  { value: "archive", label: "Archive", description: "Read later, no notifications" },
  { value: "trash", label: "Trash" },
];
const value = ref("inbox");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Mailbox"
      placeholder="Pick a mailbox"
      size="sm"
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px;height:260px;padding-top:8px",
        PopupSelect {
            label: Some("Mailbox".to_string()),
            placeholder: "Pick a mailbox".to_string(),
            size: PopupSelectSize::Sm,
            options: vec![
                PopupSelectOption {
                    value: "inbox".to_string(),
                    label: "Inbox".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "archive".to_string(),
                    label: "Archive".to_string(),
                    description: Some("Read later, no notifications".to_string()),
                },
                PopupSelectOption {
                    value: "trash".to_string(),
                    label: "Trash".to_string(),
                    description: None,
                },
            ],
            model_value: "inbox".to_string(),
            open: true,
            highlighted_index: 1,
            anchor: Some(PopoverAnchorRect { x: 0.0, y: 8.0, width: 320.0, height: 32.0 }),
            on_open_change: Some(event_handler(move |_open: bool| {})),
            on_value_change: Some(event_handler(move |_value: String| {})),
        }
    }
}
```

Карточка Rust — это **открытый** кадр, записанный как свойства: `open: true`, курсор на строке 1 и прямоугольник привязки — потому что снимок не может нажать триггер. Она рисует слой переиспользуемого поповера (`div[data-hk-popout-layer]` → `div.hk-popover-panel.hk-popover-bottom.hii-dropdown-content.hk-popup-select-content`) с `div.hk-popup-select-viewport` внутри и одним `div.hk-popup-select-item` на вариант, `data-highlighted` на втором и `data-checked` на первом. Карточка TSX начинается закрытой — нажми её, чтобы увидеть тот же слой по-настоящему, с двухстрочной строкой и стандартными строками рядом.

`[D]` **Нет синглтона между экземплярами.** `activePopupId` в Vue закрывает каждый другой открытый поповер, когда открывается один. Зеркало Rust ничего не хранит, поэтому хост, которому нужно «один открыт за раз», держит общий открытый id в собственном состоянии и отрисовывает остальные закрытыми.

`[D]` **Нет `scrollIntoView`.** Vue запрашивает `[data-select-index="…"]` и прокручивает курсор в вид; зеркало выдаёт тот же хук `data-select-index`, чтобы хост мог это сделать, но сам курсор только перемещается.

`[D]` **Нет `HkScrollContainer`.** У этого компонента нет зеркала Rust, поэтому `.hk-popup-select-viewport` отрисовывается напрямую с двумя обязанностями контейнера, записанными встроенно (`popup_select_viewport_style()`: флекс-колонка, зазор `--space-2` и вставка, и `overflow-y: auto`, чтобы собственное ограничение панели в 240px прокручивалось, а не обрезало). Оформление накладной полосы прокрутки отсутствует по тому же правилу.

## Размер, подпись, ошибка и вариант без подписи

`size` — шаг плотности: `md` — стандарт поля формы (триггер 2.5rem), а `sm` — компактный (2rem) для плотных строк — то же разделение, что несут `DatePicker` и `Input`. `error` окрашивает триггер (`data-error` сохраняет строку сообщения дословно) и отрисовывает строку `p.hk-popup-select-error` под элементом управления. `required` добавляет маркер `*` внутрь подписи.

`hideLabel` подавляет подпись, оставляя `label` **семантической**: триггер берёт её как `aria-label`, а лист держит её как свой заголовок. Это та форма, которая нужна сетке `[field | operator | value]` из [FilterPanel](./filter-panel.md) — поле уже названо в строке, поэтому вторая подпись над элементом управления читается как дублирование.

```hikari tsx
import { HkPopupSelect } from "@celestia-island/hikari";
import type { HkPopupSelectOption } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "320px" };
const options: HkPopupSelectOption[] = [
  { value: "owner", label: "Owner" },
  { value: "team", label: "Team" },
];
const value = ref("");

export default () => (
  <div style={frame}>
    <HkPopupSelect
      label="Scope"
      placeholder="Pick a scope"
      required
      hideLabel
      error="Pick a scope before saving."
      options={options}
      modelValue={value.value}
      onUpdate:modelValue={(next: string) => { value.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:320px",
        PopupSelect {
            label: Some("Scope".to_string()),
            placeholder: "Pick a scope".to_string(),
            required: true,
            hide_label: true,
            error: Some("Pick a scope before saving.".to_string()),
            options: vec![
                PopupSelectOption {
                    value: "owner".to_string(),
                    label: "Owner".to_string(),
                    description: None,
                },
                PopupSelectOption {
                    value: "team".to_string(),
                    label: "Team".to_string(),
                    description: None,
                },
            ],
            model_value: String::new(),
        }
    }
}
```

Обе карточки отрисовывают элемент управления без подписи, с ошибкой: нет `label.hk-popup-select-label`, вместо неё `aria-label="Scope"` на триггере, на нём же `data-error="Pick a scope before saving."`, и строка сообщения под ним. Заметь, что делает `required` при включённом `hideLabel`: `*` живёт внутри подписи, поэтому помечать нечего — флаг `required` в этой форме **не имеет видимого эффекта** ни на одной стороне. Если форма должна говорить «обязательно», скажи это в заглушке или в тексте ошибки.

`[D]` **Разметка триггера отличается ниже шага sm.** Vue отрисовывает `class={["hk-popup-select-trigger", ""]}` для `md` (пустой элемент массива); зеркало Rust отбрасывает пустой шаг, чтобы список классов никогда не сериализовал удвоенный пробел. Косметика, но это значит, что строгое сравнение строк `class="…"` между двумя деревьями будет различаться для каждого селектора `md`.

`[D]` **Атрибут disabled сериализуется по-разному.** Vue отрисовывает голый булев `disabled`; зеркало Rust пишет `disabled=""`. Оба — валидный HTML, и оба совпадают с `[disabled]`, но хост, который запрашивает или проверяет точную строку атрибута, увидит расхождение. Тестируй через `[disabled]`, никогда через `[disabled="true"]`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkPopupSelectOption[]>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `PopupSelect`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | The caption above the control (Vue: `label`). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `size` | `PopupSelectSize` | `PopupSelectSize::Md` | Control density (Vue default `"md"`). |
| `hide_label` | `bool` | `false` | Suppress the caption while keeping `label` semantic: the trigger takes it as `aria-label` and the sheet keeps it as its heading (Vue: `hideLabel`). |
| `options` | `Vec<PopupSelectOption>` | `[]` | The choice model. |
| `open` | `bool` | `false` | Popup visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the popout anchors against — Vue's `triggerRef` (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `class` | `String` | `""` | Host class on the wrapper (Vue: attrs fallthrough on the root). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local ref's writer). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Доступность

- Триггер — настоящий `button type="button"`; когда подпись скрыта, он назван `aria-label={label}`, поэтому `hideLabel` никогда не лишает элемент управления имени. Держи `label` заданной, даже когда скрываешь её.
- Поповер принадлежит [Popover](./popover.md): панель `role="dialog"`, названная подписью поля, пристёгнутая на телефонах как блокирующий лист с ручкой и ✕. Сами строки — простые div с маркерами `data-*` — этот элемент управления является listbox только по внешнему виду, и ни `role="listbox"`, ни `aria-activedescendant` не испускаются ни на одной стороне. Если странице нужна семантика listbox, её поставляет хост вокруг этого элемента управления.
- Клавиши-стрелки двигают подсветку, которая является визуальным курсором, а не выделением: значение меняется только когда строку нажали или использовали `Enter`, а `Escape` закрывает только один слой.
- `error` отрисовывается и как текст, и как `data-error` на триггере; сообщение не подключено к `aria-describedby` или `aria-invalid` ни на одной стороне. Если о провале валидации нужно объявлять, его должно нести окружающее поле формы.
- `required` визуален: на триггере нет `aria-required`, а в форме `hideLabel` маркер не отрисовывается вовсе.
- Триггер с `disabled` не открывается ни по щелчку, ни по какой клавише (`popup_select_key_action` спрашивается только когда не отключён) — но подпись всё равно отрисовывается, поэтому отключённое поле сохраняет своё имя.

## Связанные компоненты

- [Popover](./popover.md) — слой, который монтирует этот элемент управления.
- [SelectPanel](./select-panel.md) — другая выпадающая поверхность, для пользовательского содержимого вместо списка значений.
- [Select](./select.md) — стандартное поле, когда достаточно нативно выглядящего элемента управления.
- [FilterPanel](./filter-panel.md) — сетка строк, для которой был задуман `hideLabel`.
